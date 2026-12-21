internal import NitroModulesCxx
internal import NitroModules
internal import NitroUIErrorReporting
internal import NitroUIRenderer
internal import UIKit

final class HybridPressDetector: HybridPressDetectorSpec {
  private let recognizer = PressGestureRecognizer()

  var onPressIn: (any Callback<(), Void>)?
  var onPressOut: (any Callback<Bool, Void>)?
  var onPress: (any Callback<(), Void>)?
  var onLongPress: (any Callback<(), Void>)? {
    didSet {
      guard onLongPress != nil else {
        recognizer.onLongPress = nil
        return
      }
      recognizer.onLongPress = { [weak self] in
        self?.report { try $0.onLongPress?.callSync() }
      }
    }
  }

  var delayLongPress: Double {
    get { recognizer.longPressDelay * 1000 }
    set { recognizer.longPressDelay = newValue / 1000 }
  }

  var disabled: Bool {
    get { !recognizer.isEnabled }
    set {
      if newValue { recognizer.cancelPress(later: true) }
      recognizer.isEnabled = !newValue
    }
  }

  override init() throws {
    try super.init()
    recognizer.onPressIn = { [weak self] in
      self?.report { try $0.onPressIn?.callSync() }
    }
    recognizer.onPressOut = { [weak self] cancelled in
      self?.report { try $0.onPressOut?.callSync(cancelled) }
    }
    recognizer.onPress = { [weak self] in
      self?.report { try $0.onPress?.callSync() }
    }
  }

  func attach(view: any HybridViewSpec) throws {
    try detach()
    // The recognizer is not one of the `gestureRecognizers` of the view, so the renderer leaves it in place when
    // that prop changes.
    view.view.addGestureRecognizer(recognizer)
  }

  func detach() throws {
    recognizer.cancelPress(later: true)
    recognizer.view?.removeGestureRecognizer(recognizer)
  }

  /// Calls JavaScript from a touch event, which has no caller to throw to.
  private func report(_ call: (HybridPressDetector) throws -> Void) {
    do {
      try call(self)
    } catch {
      UncaughtErrorReporter.report(.uiCallback, error)
    }
  }
}
