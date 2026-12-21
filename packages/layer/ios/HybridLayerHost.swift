internal import NitroModulesCxx
internal import NitroModules
internal import NitroUIErrorReporting
internal import NitroUIRenderer
internal import UIKit

final class HybridLayerHost: HybridLayerHostSpec {
  typealias AllowedChildrenType = any View

  /// The empty view where `<Layer>` is written. The children are in the view of `viewController`.
  let view = UIView()
  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  let viewController: any HybridViewControllerSpec
  private let layer: LayerView

  var onBack: (any Callback<(), Void>)?

  var backBehavior: LayerBackBehavior {
    get { layer.backBehavior }
    set { layer.backBehavior = newValue }
  }

  var passThrough: Bool {
    get { layer.passThrough }
    set { layer.passThrough = newValue }
  }

  override init() throws {
    viewController = try HybridViewController()
    layer = LayerView(controller: viewController.viewController)
    try super.init()
    view.isUserInteractionEnabled = false
    layer.source = view
    layer.onBack = { [weak self] in
      do {
        try self?.onBack?.callSync()
      } catch {
        UncaughtErrorReporter.report(.uiCallback, error)
      }
    }
  }

  deinit {
    // The JavaScript runtime can go away, on a reload, without unmounting the React tree.
    layer.hide()
  }

  func show() throws {
    guard let scene = view.window?.windowScene ?? LayerWindow.activeScene else {
      throw RuntimeError("A layer can open only once the app has a window.")
    }
    layer.show(in: scene)
  }

  func hide() throws {
    layer.hide()
  }

  func setFrame(frame: Frame) throws {
    // The layer fills its window. The layout engine places its children.
  }

  func setHidden(hidden: Bool) {
    layer.isHidden = hidden
  }

  func appendChild(child: any HybridViewSpec) throws {
    try viewController.view.appendChild(child: child)
  }

  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {
    try viewController.view.insertBefore(child: child, beforeChild: beforeChild)
  }

  func removeChild(child: any HybridViewSpec) throws {
    try viewController.view.removeChild(child: child)
  }
}
