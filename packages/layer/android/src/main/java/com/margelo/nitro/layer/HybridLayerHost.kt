package com.margelo.nitro.layer

import android.view.View
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.core.callOnUI
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.HybridViewController
import com.margelo.nitro.renderer.HybridViewControllerSpec
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/** `nativeState` is the empty view where `<Layer>` is written. The children are in the view of `controller`. */
class HybridLayerHost
private constructor(private val controller: HybridViewController, override val nativeState: ViewState) :
  HybridLayerHostSpec(), NativeView, ViewOperations by nativeState, AutoCloseable {
  private val layer = LayerView(AndroidHost.context, controller)

  override val viewController: HybridViewControllerSpec
    get() = controller

  override var onBack: Callback<() -> Unit>? = null

  override var backBehavior: LayerBackBehavior
    get() = layer.backBehavior
    set(value) {
      layer.backBehavior = value
      LayerStack.update()
    }

  override var passThrough: Boolean
    get() = layer.passThrough
    set(value) {
      layer.passThrough = value
      LayerStack.update()
    }

  init {
    nativeState.bind(this)
    nativeState.view.visibility = View.GONE
    layer.onBack = { onBack?.callOnUI() }
    // The JavaScript runtime can close, on a reload, without unmounting the React tree.
    RuntimeResources.register(this)
  }

  override fun show() = LayerStack.add(layer)

  override fun hide() = LayerStack.remove(layer)

  override fun setFrame(frame: Frame) {
    // The layer fills its window. The layout engine places its children.
  }

  override fun setHidden(hidden: Boolean) {
    layer.visibility = if (hidden) View.GONE else View.VISIBLE
  }

  override fun appendChild(child: HybridViewSpec) {
    controller.rootState.appendChild(child)
    layer.keepTouches(ViewState.of(child).view)
  }

  override fun insertBefore(child: HybridViewSpec, beforeChild: HybridViewSpec) {
    controller.rootState.insertBefore(child, beforeChild)
    layer.keepTouches(ViewState.of(child).view)
  }

  override fun removeChild(child: HybridViewSpec) {
    controller.rootState.removeChild(child)
  }

  override fun close() = dispose()

  override fun dispose() {
    hide()
    RuntimeResources.unregister(this)
    super.dispose()
  }

  companion object : HybridLayerHostSpec.Companion {
    override fun constructor(): HybridLayerHost {
      val state = ViewState(View(AndroidHost.context))
      return HybridLayerHost(HybridViewController(), state)
    }
  }
}
