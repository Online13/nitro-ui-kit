internal import UIKit

/// The window above the app that holds all the open layers of a scene, the last one opened on top. It is created with
/// the first layer and removed with the last. The keyboard stays above it.
final class LayerWindow: UIWindow {
  private static var windows: [LayerWindow] = []

  private let root = LayerRootController()
  private var layers: [LayerView] = []
  /// The window that had the keyboard focus before the layers.
  private weak var previousKeyWindow: UIWindow?

  /// The scene in front, for a layer whose place in the app is in no window yet.
  static var activeScene: UIWindowScene? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    return scenes.first { $0.activationState == .foregroundActive } ?? scenes.first
  }

  static func window(in scene: UIWindowScene) -> LayerWindow {
    if let window = windows.first(where: { $0.windowScene === scene }) { return window }
    let window = LayerWindow(windowScene: scene)
    windows.append(window)
    return window
  }

  private override init(windowScene: UIWindowScene) {
    super.init(windowScene: windowScene)
    let appWindow = windowScene.windows.first { !($0 is LayerWindow) }
    previousKeyWindow = windowScene.windows.first { $0.isKeyWindow } ?? appWindow
    windowLevel = .normal + 1
    backgroundColor = .clear
    // The style set by `Appearance.setColorScheme`.
    overrideUserInterfaceStyle = appWindow?.overrideUserInterfaceStyle ?? .unspecified
    root.appWindow = appWindow
    root.onEscape = { [weak self] in self?.performBack() ?? false }
    rootViewController = root
  }

  required init?(coder: NSCoder) {
    fatalError("LayerWindow is created in code.")
  }

  func add(_ layer: LayerView, controller: UIViewController) {
    // Visible, without taking the keyboard focus from the app.
    isHidden = false
    layers.append(layer)
    layer.frame = root.view.bounds
    controller.view.frame = layer.bounds
    controller.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    root.addChild(controller)
    layer.addSubview(controller.view)
    root.view.addSubview(layer)
    controller.didMove(toParent: root)
    // The size and the safe areas are known when this returns.
    layoutIfNeeded()
    updateAccessibility()
    if !layer.passThrough {
      cancelTouches(behind: layer)
      UIAccessibility.post(notification: .screenChanged, argument: layer)
    }
  }

  func remove(_ layer: LayerView, controller: UIViewController) {
    layers.removeAll { $0 === layer }
    controller.willMove(toParent: nil)
    layer.removeFromSuperview()
    controller.view.removeFromSuperview()
    controller.removeFromParent()
    updateAccessibility()
    if layers.isEmpty { close() }
    if !layer.passThrough { UIAccessibility.post(notification: .screenChanged, argument: nil) }
  }

  private func close() {
    if isKeyWindow { previousKeyWindow?.makeKey() }
    isHidden = true
    LayerWindow.windows.removeAll { $0 === self }
    windowScene = nil
  }

  /// VoiceOver reaches what is behind the window only when every layer lets the touches through.
  func updateAccessibility() {
    accessibilityViewIsModal = layers.contains { !$0.passThrough }
  }

  /// Ends the touches in progress behind a layer that has a backdrop, in the app and in the layers under it: a scroll
  /// stops, and a press ends as a cancelled one. The finger does nothing more until it lifts.
  func cancelTouches(behind layer: LayerView) {
    // The layer got its backdrop in the middle of a React update, and a cancelled press calls JavaScript: after it.
    DispatchQueue.main.async { [weak self, weak layer] in
      guard let self, let layer, !layer.passThrough else { return }
      guard let index = layers.firstIndex(where: { $0 === layer }) else { return }
      // The windows have recognizers of their own. UIKit puts one at the top of the screen: when the finger lifts
      // there, it scrolls the lists to their top, as a tap on the status bar does.
      for window in [root.appWindow, self] { if let window { cancelRecognizers(of: window) } }
      for view in root.appWindow?.subviews ?? [] { cancelTouches(in: view) }
      for under in layers[..<index] { cancelTouches(in: under) }
    }
  }

  private func cancelTouches(in view: UIView) {
    cancelRecognizers(of: view)
    // A control follows its touch without a recognizer.
    if let control = view as? UIControl, control.isTracking { control.cancelTracking(with: nil) }
    for subview in view.subviews { cancelTouches(in: subview) }
  }

  /// The recognizers of the view, not those of its subviews.
  private func cancelRecognizers(of view: UIView) {
    // Disabled, a recognizer drops its touches. Enabled again, it waits for new ones.
    for recognizer in view.gestureRecognizers ?? [] where recognizer.isEnabled && recognizer.numberOfTouches > 0 {
      recognizer.isEnabled = false
      recognizer.isEnabled = true
    }
  }

  /// The back action goes to the last layer opened that does not ignore it, then to the app.
  private func performBack() -> Bool {
    if let layer = layers.last(where: { $0.backBehavior != .ignore }) {
      if layer.backBehavior == .close { layer.onBack?() }
      return true
    }
    var responder: UIResponder? = layers.last?.source
    while let current = responder {
      // A layer written inside another one is in this window: its own root would ask here again.
      if !(current is LayerRootView), current.accessibilityPerformEscape() { return true }
      responder = current.next
    }
    return false
  }

  /// Touches that no layer takes go to the app.
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard let hit = super.hitTest(point, with: event) else { return nil }
    // UIKit can add views of its own around the root view.
    let isInLayer = layers.contains { hit.isDescendant(of: $0) }
    return isInLayer || root.presentedViewController != nil ? hit : nil
  }
}

/// Holds the layers, and leaves the status bar and the rotation to the app.
private final class LayerRootController: UIViewController {
  weak var appWindow: UIWindow?
  var onEscape: (() -> Bool)?

  override func loadView() {
    let root = LayerRootView()
    root.onEscape = { [weak self] in self?.onEscape?() ?? false }
    view = root
  }

  /// The controller of the app that sets the status bar.
  private func statusBarController(_ child: (UIViewController) -> UIViewController?) -> UIViewController? {
    var current = appWindow?.rootViewController
    while let controller = current {
      guard let next = controller.presentedViewController ?? child(controller) else { return controller }
      current = next
    }
    return nil
  }

  override var preferredStatusBarStyle: UIStatusBarStyle {
    statusBarController { $0.childForStatusBarStyle }?.preferredStatusBarStyle ?? .default
  }

  override var prefersStatusBarHidden: Bool {
    statusBarController { $0.childForStatusBarHidden }?.prefersStatusBarHidden ?? false
  }

  override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
    appWindow?.rootViewController?.supportedInterfaceOrientations ?? super.supportedInterfaceOrientations
  }
}

private final class LayerRootView: UIView {
  var onEscape: (() -> Bool)?

  /// The VoiceOver escape gesture: a two-finger Z. VoiceOver asks the focused view, then the views around it.
  override func accessibilityPerformEscape() -> Bool {
    onEscape?() ?? false
  }
}
