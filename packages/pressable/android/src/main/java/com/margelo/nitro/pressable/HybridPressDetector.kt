package com.margelo.nitro.pressable

import android.view.View
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.ErrorSource
import com.margelo.nitro.core.GlobalErrorHandler
import com.margelo.nitro.core.callSync
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

class HybridPressDetector : HybridPressDetectorSpec() {
  private val listener = PressTouchListener()
  private var attachedView: View? = null

  override var onPressIn: Callback<() -> Unit>? = null
  override var onPressOut: Callback<(cancelled: Boolean) -> Unit>? = null
  override var onPress: Callback<() -> Unit>? = null
  override var onLongPress: Callback<() -> Unit>? = null
    set(value) {
      field = value
      listener.onLongPress = if (value == null) null else ({ report { onLongPress?.callSync() } })
    }

  override var delayLongPress: Double
    get() = listener.longPressDelay.toDouble()
    set(value) {
      listener.longPressDelay = value.toLong()
    }

  override var disabled: Boolean
    get() = listener.isDisabled
    set(value) {
      listener.isDisabled = value
    }

  init {
    listener.onPressIn = { report { onPressIn?.callSync() } }
    listener.onPressOut = { cancelled -> report { onPressOut?.callSync(cancelled) } }
    listener.onPress = { report { onPress?.callSync() } }
  }

  override fun attach(view: HybridViewSpec) {
    detach()
    require(view is NativeView) { "Unsupported view: it has no Android view." }
    // A container view of the renderer observes the touches for its gesture recognizers another way, so its touch
    // listener is free. The listener runs after the views inside had the touch.
    val target = view.nativeState.view
    target.setOnTouchListener(listener)
    target.addOnAttachStateChangeListener(listener)
    attachedView = target
  }

  override fun detach() {
    val target = attachedView ?: return
    attachedView = null
    listener.cancelPress(later = true)
    target.setOnTouchListener(null)
    target.removeOnAttachStateChangeListener(listener)
  }

  /** Calls JavaScript from a touch event, which has no caller to throw to. */
  private inline fun report(call: () -> Unit) {
    try {
      call()
    } catch (error: Throwable) {
      GlobalErrorHandler.reportError(ErrorSource.UI_CALLBACK, error)
    }
  }

  companion object : HybridPressDetectorSpec.Companion {
    override fun constructor() = HybridPressDetector()
  }
}
