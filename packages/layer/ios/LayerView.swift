internal import UIKit

/// One layer in the `LayerWindow`: the view of its controller, which holds the React children.
final class LayerView: UIView {
  private let controller: UIViewController
  private weak var layerWindow: LayerWindow?

  /// The view where `<Layer>` is written, in the app or in another layer.
  weak var source: UIView?
  var onBack: (() -> Void)?
  var backBehavior: LayerBackBehavior = .close
  var passThrough = false {
    didSet {
      guard passThrough != oldValue else { return }
      accessibilityViewIsModal = !passThrough
      guard let layerWindow else { return }
      layerWindow.updateAccessibility()
      // The layer gets its backdrop once it is on screen: the touches and VoiceOver leave what is behind now.
      if !passThrough {
        layerWindow.cancelTouches(behind: self)
        UIAccessibility.post(notification: .screenChanged, argument: self)
      }
    }
  }

  init(controller: UIViewController) {
    self.controller = controller
    super.init(frame: .zero)
    autoresizingMask = [.flexibleWidth, .flexibleHeight]
    accessibilityViewIsModal = true
  }

  required init?(coder: NSCoder) {
    fatalError("LayerView is created in code.")
  }

  func show(in scene: UIWindowScene) {
    guard layerWindow == nil else { return }
    let window = LayerWindow.window(in: scene)
    layerWindow = window
    UIView.performWithoutAnimation {
      window.add(self, controller: controller)
    }
  }

  func hide() {
    layerWindow?.remove(self, controller: controller)
    layerWindow = nil
  }

  /// The topmost child that has something at this point takes the touch. On an empty area, the touch goes behind
  /// the layer with `passThrough`, and stops here without it.
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard !isHidden, self.point(inside: point, with: event) else { return nil }
    for child in controller.view.subviews.reversed() {
      let childPoint = convert(point, to: child)
      if let hit = child.hitTest(childPoint, with: event), !isEmptyArea(hit, in: child) { return hit }
    }
    return passThrough ? nil : self
  }

  /// Whether the touched view, and the views around it up to the child of the layer, only place other views.
  private func isEmptyArea(_ touched: UIView, in child: UIView) -> Bool {
    var current: UIView? = touched
    while let view = current {
      if !onlyPlacesViews(view) { return false }
      if view === child { return true }
      current = view.superview
    }
    return true
  }

  private func onlyPlacesViews(_ view: UIView) -> Bool {
    if view is UIControl || view is UIScrollView || view is UILabel || view is UIImageView { return false }
    if view is UIVisualEffectView { return false }
    if let recognizers = view.gestureRecognizers, !recognizers.isEmpty { return false }
    if let color = view.backgroundColor, color.cgColor.alpha > 0 { return false }
    if view.layer.borderWidth > 0 || view.layer.contents != nil { return false }
    // A gradient or a shadow is a layer that belongs to no subview.
    let layerCount = view.layer.sublayers?.count ?? 0
    return layerCount == view.subviews.count
  }
}
