package com.margelo.nitro.pressable

import android.os.Handler
import android.os.Looper
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import kotlin.math.hypot

/**
 * Detects a press on the view it is attached to, or on a view inside it, and reports it: in, then out. A press that is
 * held is a long press, when [onLongPress] is set: it then ends as a cancelled press.
 *
 * It is the touch listener of the view, so Android does the rest:
 * - A touch goes to the deepest view first, and a view that handles the touch down gets the rest of the touch. A
 *   pressable inside another one handles it, so the outer one is not pressed. A disabled one does not handle it, so
 *   the outer one gets it.
 * - A scroll view takes the touch when the finger moves, and the listener gets `ACTION_CANCEL`.
 */
internal class PressTouchListener : View.OnTouchListener, View.OnAttachStateChangeListener {
  var onPressIn: (() -> Unit)? = null

  /** Gets `true` when the press was cancelled. */
  var onPressOut: ((Boolean) -> Unit)? = null
  var onPress: (() -> Unit)? = null

  /** Without it, a press that is held stays a press. */
  var onLongPress: (() -> Unit)? = null

  /** Milliseconds from `onPressIn` to `onLongPress`. Read when the press starts. */
  var longPressDelay = 500L

  var isDisabled = false
    set(value) {
      field = value
      if (value) cancelPress(later = true)
    }

  private val mainHandler = Handler(Looper.getMainLooper())

  /** A touch is down, and it can still end as a press. */
  private var isTracking = false

  /** `onPressIn` was called, and `onPressOut` was not yet. */
  private var isPressed = false

  /** `onPressIn` waits, inside a view that scrolls, until the touch is known not to start a scroll. */
  private var isWaiting = false

  /** `onLongPress` was called for the current press, so it does not end as a press. */
  private var isLongPressed = false

  // Where the touch went down, on the screen: the press look can scale the view, which moves its own coordinates.
  private var startX = 0f
  private var startY = 0f
  private var pointerId = MotionEvent.INVALID_POINTER_ID

  private val pressInLater = Runnable {
    isWaiting = false
    pressIn()
  }

  private val longPressLater = Runnable {
    // The handler can be removed during the press: it then stays a press.
    val longPress = onLongPress
    if (isPressed && longPress != null) {
      isLongPressed = true
      longPress()
    }
  }

  override fun onTouch(view: View, event: MotionEvent): Boolean {
    // Not handled: the touch goes to the view around this one.
    if (isDisabled) return false
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        cancelPress(later = false)
        isTracking = true
        pointerId = event.getPointerId(0)
        startX = event.rawX
        startY = event.rawY
        if (isInsideScrollingView(view)) {
          isWaiting = true
          mainHandler.postDelayed(pressInLater, ViewConfiguration.getTapTimeout().toLong())
        } else {
          pressIn()
        }
      }
      MotionEvent.ACTION_MOVE -> {
        if (isTracking) {
          val movement = hypot(event.rawX - startX, event.rawY - startY)
          val allowed = ALLOWABLE_MOVEMENT * view.resources.displayMetrics.density
          if (movement > allowed) cancelPress(later = false)
        }
      }
      MotionEvent.ACTION_UP -> {
        if (isTracking) {
          // The finger lifted before the wait ended: the press still goes in, then out.
          if (isWaiting) {
            mainHandler.removeCallbacks(pressInLater)
            isWaiting = false
            pressIn()
          }
          if (isLongPressed) {
            cancelPress(later = false)
          } else {
            mainHandler.removeCallbacks(longPressLater)
            isTracking = false
            isPressed = false
            onPressOut?.invoke(false)
            onPress?.invoke()
          }
        }
      }
      MotionEvent.ACTION_POINTER_UP -> {
        // The first finger lifted while another one is still down: not a press.
        if (event.getPointerId(event.actionIndex) == pointerId) cancelPress(later = false)
      }
      MotionEvent.ACTION_CANCEL -> cancelPress(later = !view.isAttachedToWindow)
    }
    return true
  }

  private fun pressIn() {
    isPressed = true
    isLongPressed = false
    // Before `onPressIn`: JavaScript can disable or remove the view there, which stops the long press.
    if (onLongPress != null) mainHandler.postDelayed(longPressLater, longPressDelay)
    onPressIn?.invoke()
  }

  /**
   * Ends the press in progress, when there is one, as a cancelled press.
   *
   * `later`: a prop or the removal of the view cancels the press, in the middle of a React update, so JavaScript is
   * called after it.
   */
  fun cancelPress(later: Boolean) {
    isTracking = false
    mainHandler.removeCallbacks(longPressLater)
    if (isWaiting) {
      mainHandler.removeCallbacks(pressInLater)
      isWaiting = false
    }
    if (!isPressed) return
    isPressed = false
    if (later) mainHandler.post { onPressOut?.invoke(true) } else onPressOut?.invoke(true)
  }

  private fun isInsideScrollingView(view: View): Boolean {
    var ancestor = view.parent
    while (ancestor is ViewGroup) {
      val scrolls =
        ancestor.canScrollVertically(1) ||
          ancestor.canScrollVertically(-1) ||
          ancestor.canScrollHorizontally(1) ||
          ancestor.canScrollHorizontally(-1)
      if (scrolls) return true
      ancestor = ancestor.parent
    }
    return false
  }

  override fun onViewAttachedToWindow(view: View) {}

  override fun onViewDetachedFromWindow(view: View) {
    cancelPress(later = true)
  }

  private companion object {
    /** Density-independent pixels the finger can move before the press is cancelled. The same distance as on iOS. */
    const val ALLOWABLE_MOVEMENT = 10f
  }
}
