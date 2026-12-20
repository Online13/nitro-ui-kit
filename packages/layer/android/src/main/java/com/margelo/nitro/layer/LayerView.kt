package com.margelo.nitro.layer

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Matrix
import android.graphics.drawable.LayerDrawable
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.GestureHost
import com.margelo.nitro.renderer.HybridViewController
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewState

/** One layer in the [LayerStack]: the view of its controller, which holds the React children. */
@SuppressLint("ViewConstructor")
internal class LayerView(context: Context, private val controller: HybridViewController) : FrameLayout(context) {
  var onBack: (() -> Unit)? = null
  var backBehavior = LayerBackBehavior.CLOSE
  var passThrough = false
    set(value) {
      if (field == value) return
      field = value
      if (!value) LayerStack.cancelTouchesBehind(this)
    }

  /** Puts the view of the controller in this layer. It leaves it when the Activity is created again. */
  fun attachContent() {
    val content = controller.rootState.view
    if (content.parent === this) return
    (content.parent as? ViewGroup)?.removeView(content)
    addView(content, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  /** Gives the children their size before the next layout pass of Android, in pixels. */
  fun setContentSize(width: Int, height: Int) {
    val state = controller.rootState
    val density = state.density.toDouble()
    state.setFrame(Frame(0.0, 0.0, width / density, height / density))
  }

  /**
   * A touch on something [child] draws, which nothing inside it handles, stops there: it does not go to the backdrop
   * or behind the layer. A touch on an empty area does. A child that is not a [GestureHost] gets its gestures from a
   * listener of its own, which this one would replace.
   */
  @SuppressLint("ClickableViewAccessibility")
  fun keepTouches(child: View) {
    if (child !is GestureHost) return
    child.setOnTouchListener { view, event ->
      // The listener comes first: a scroll view still gets its drags.
      view.onTouchEvent(event) ||
        event.actionMasked != MotionEvent.ACTION_DOWN ||
        drawsAt(view, event.x, event.y)
    }
  }

  /** No child took the touch: it goes behind the layer with [passThrough], and stops here without it. */
  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(event: MotionEvent): Boolean = !passThrough

  private fun drawsAt(view: View, x: Float, y: Float): Boolean {
    if (view.visibility != VISIBLE || view.alpha < 0.01f || !view.isEnabled) return false
    if (x < 0 || y < 0 || x >= view.width || y >= view.height) return false
    if (view !is NitroViewGroup || drawsItself(view)) return true
    for (index in 0 until view.childCount) {
      val child = view.getChildAt(index)
      val point = floatArrayOf(x - child.left, y - child.top)
      val inverse = Matrix()
      if (!child.matrix.invert(inverse)) continue
      inverse.mapPoints(point)
      if (drawsAt(child, point[0], point[1])) return true
    }
    return false
  }

  private fun drawsItself(view: NitroViewGroup): Boolean {
    // A gradient background.
    if (view.background is LayerDrawable) return true
    val state = view.tag as? ViewState ?: return false
    val color = state.backgroundColor?.toLong() ?: 0L
    return color and 0xff != 0L || (state.borderWidth ?: 0.0) > 0
  }
}
