internal import UIKit
internal import UIKit.UIGestureRecognizerSubclass

/// Detects a press on the view it is attached to, or on a view inside it, and reports it: in, then out. A press that is
/// held is a long press, when `onLongPress` is set: it then ends as a cancelled press.
///
/// While the finger is down the recognizer stays possible, so it takes the touch from no one: the scroll view around
/// the view still scrolls, even after the finger was held or after a long press. It recognizes when the finger lifts.
final class PressGestureRecognizer: UIGestureRecognizer {
  /// Points the finger can move before the press is cancelled.
  private static let allowableMovement: CGFloat = 10
  /// Seconds a touch inside a scroll view must stay down before the press starts. A touch that starts a scroll
  /// moves before this delay, so the press does not start at each scroll. UIKit delays the touches of the content
  /// of a scroll view by the same time.
  private static let scrollDelay: TimeInterval = 0.15

  var onPressIn: (() -> Void)?
  /// Gets `true` when the press was cancelled.
  var onPressOut: ((Bool) -> Void)?
  var onPress: (() -> Void)?
  /// Without it, a press that is held stays a press.
  var onLongPress: (() -> Void)?
  /// Seconds from `onPressIn` to `onLongPress`. Read when the press starts.
  var longPressDelay: TimeInterval = 0.5

  /// The touch of the current press.
  private weak var pressTouch: UITouch?
  /// Where the touch went down, in the window: the press look can scale the view, which moves its own coordinates.
  private var pressStart = CGPoint.zero
  /// `onPressIn` was called, and `onPressOut` was not yet.
  private var isPressed = false
  /// The press that starts after `scrollDelay`.
  private var pendingPressIn: DispatchWorkItem?
  /// The long press that comes after `longPressDelay`.
  private var pendingLongPress: DispatchWorkItem?
  /// `onLongPress` was called for the current press, so it does not end as a press.
  private var isLongPressed = false

  init() {
    super.init(target: nil, action: nil)
    // The views keep their touches: a text field or a control inside still works.
    cancelsTouchesInView = false
    delaysTouchesBegan = false
    delaysTouchesEnded = false
  }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
    super.touchesBegan(touches, with: event)
    guard pressTouch == nil, let touch = touches.first, touches.count == 1 else {
      // A second finger: the press keeps its first touch.
      for touch in touches where touch !== pressTouch { ignore(touch, for: event) }
      return
    }
    if isTakenInside(touch.view) {
      state = .failed
      return
    }
    pressTouch = touch
    pressStart = touch.location(in: nil)
    if isInsideScrollView {
      let pending = DispatchWorkItem { [weak self] in
        self?.pendingPressIn = nil
        self?.pressIn()
      }
      pendingPressIn = pending
      DispatchQueue.main.asyncAfter(deadline: .now() + PressGestureRecognizer.scrollDelay, execute: pending)
    } else {
      pressIn()
    }
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
    super.touchesMoved(touches, with: event)
    guard let touch = pressTouch, touches.contains(touch) else { return }
    let location = touch.location(in: nil)
    let movement = hypot(location.x - pressStart.x, location.y - pressStart.y)
    if movement > PressGestureRecognizer.allowableMovement {
      cancelPress(later: false)
      state = .failed
    }
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
    super.touchesEnded(touches, with: event)
    guard let touch = pressTouch, touches.contains(touch) else { return }
    // The finger lifted before the delay ended: the press still goes in, then out.
    if let pending = pendingPressIn {
      pending.cancel()
      pendingPressIn = nil
      pressIn()
    }
    if isLongPressed {
      cancelPress(later: false)
    } else {
      stopLongPress()
      pressTouch = nil
      isPressed = false
      onPressOut?(false)
      onPress?()
    }
    state = .ended
  }

  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
    super.touchesCancelled(touches, with: event)
    guard let touch = pressTouch, touches.contains(touch) else { return }
    cancelPress(later: false)
    state = .failed
  }

  /// UIKit calls it when the gesture is over, also when another recognizer took the touch: a scroll, for example.
  override func reset() {
    super.reset()
    cancelPress(later: false)
  }

  /// Ends the press in progress, when there is one, as a cancelled press.
  ///
  /// `later`: a prop or the removal of the view cancels the press, in the middle of a React update, so JavaScript
  /// is called after it.
  func cancelPress(later: Bool) {
    pendingPressIn?.cancel()
    pendingPressIn = nil
    stopLongPress()
    pressTouch = nil
    guard isPressed else { return }
    isPressed = false
    if later {
      DispatchQueue.main.async { [weak self] in
        self?.onPressOut?(true)
      }
    } else {
      onPressOut?(true)
    }
  }

  private func pressIn() {
    isPressed = true
    isLongPressed = false
    // Before `onPressIn`: JavaScript can disable or remove the view there, which stops the long press.
    if onLongPress != nil {
      let pending = DispatchWorkItem { [weak self] in
        self?.longPress()
      }
      pendingLongPress = pending
      DispatchQueue.main.asyncAfter(deadline: .now() + longPressDelay, execute: pending)
    }
    onPressIn?()
  }

  private func longPress() {
    pendingLongPress = nil
    // The handler was removed during the press: it stays a press.
    guard isPressed, let onLongPress else { return }
    isLongPressed = true
    onLongPress()
  }

  private func stopLongPress() {
    pendingLongPress?.cancel()
    pendingLongPress = nil
  }

  /// Whether a view inside takes the touch: one between the touched view and the view of this recognizer is a
  /// control, such as a text field, or has a press recognizer that is enabled. A disabled press recognizer takes
  /// nothing, so the press stays with this one.
  private func isTakenInside(_ touched: UIView?) -> Bool {
    var current = touched
    while let candidate = current, candidate !== view {
      if candidate is UIControl { return true }
      let recognizers = candidate.gestureRecognizers ?? []
      if recognizers.contains(where: { $0 is PressGestureRecognizer && $0.isEnabled }) { return true }
      current = candidate.superview
    }
    return false
  }

  private var isInsideScrollView: Bool {
    var current = view?.superview
    while let candidate = current {
      if let scrollView = candidate as? UIScrollView, scrollView.isScrollEnabled { return true }
      current = candidate.superview
    }
    return false
  }
}
