package com.margelo.nitro.layer

import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentManager
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

/**
 * The open layers, the last one opened on top, in one view above the content of the Activity. The view is created with
 * the first layer and removed with the last.
 */
internal object LayerStack : ActivityAttachment {
  private val layers = mutableListOf<LayerView>()
  private var host: FrameLayout? = null
  private var hostActivity: FragmentActivity? = null

  private val back =
    object : OnBackPressedCallback(false) {
      override fun handleOnBackPressed() {
        val layer = backTarget() ?: return
        if (layer.backBehavior == LayerBackBehavior.CLOSE) layer.onBack?.invoke()
      }
    }

  // A navigator takes the back action each time its fragment starts: in a new Activity, or when the app comes back to
  // the front. The layers are above it, so they take it back from it afterwards.
  private val fragmentStarts =
    object : FragmentManager.FragmentLifecycleCallbacks() {
      override fun onFragmentStarted(manager: FragmentManager, fragment: Fragment) = listenForBack()
    }

  fun add(layer: LayerView) {
    if (layer in layers) return
    layers.add(layer)
    attach(layer, host ?: createHost(AndroidHost.activity))
    listenForBack()
    update()
    if (!layer.passThrough) cancelTouchesBehind(layer)
  }

  fun remove(layer: LayerView) {
    if (!layers.remove(layer)) return
    host?.removeView(layer)
    update()
    if (layers.isEmpty()) removeHost()
  }

  /**
   * Ends the touches in progress behind a layer that has a backdrop, in the app and in the layers under it: a scroll
   * stops, and a press ends as a cancelled one. The finger does nothing more until it lifts.
   */
  fun cancelTouchesBehind(layer: LayerView) {
    val host = host ?: return
    // The layer got its backdrop in the middle of a React update, and a cancelled press calls JavaScript: after it.
    host.post {
      val content = host.parent as? ViewGroup ?: return@post
      if (layer !in layers || layer.passThrough) return@post
      val siblings = (0 until content.childCount).map { content.getChildAt(it) }.filter { it !== host }
      for (view in siblings + layers.takeWhile { it !== layer }) cancelTouches(view)
    }
  }

  private fun cancelTouches(view: View) {
    val now = SystemClock.uptimeMillis()
    val cancel = MotionEvent.obtain(now, now, MotionEvent.ACTION_CANCEL, 0f, 0f, 0)
    view.dispatchTouchEvent(cancel)
    cancel.recycle()
    // The parent still holds the view for this touch, and a scroll view would start again at the next move. With this
    // call, the parent drops the view at the next event. It stays attached.
    view.onStartTemporaryDetach()
  }

  /** The back action and the screen readers follow the props of the open layers. */
  fun update() {
    back.isEnabled = backTarget() != null
    val host = host ?: return
    // A screen reader reaches what is behind a layer only when the layer lets the touches through.
    val lowest = layers.indexOfLast { !it.passThrough }
    layers.forEachIndexed { index, layer -> setReachable(layer, index >= lowest) }
    val content = host.parent as? ViewGroup ?: return
    for (index in 0 until content.childCount) {
      val sibling = content.getChildAt(index)
      if (sibling !== host) setReachable(sibling, lowest == -1)
    }
  }

  private fun setReachable(view: View, reachable: Boolean) {
    view.importantForAccessibility =
      if (reachable) View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
      else View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
  }

  /** The back action goes to the last layer opened that does not ignore it, then to the screen. */
  private fun backTarget() = layers.lastOrNull { it.backBehavior != LayerBackBehavior.IGNORE }

  private fun listenForBack() {
    back.remove()
    hostActivity?.onBackPressedDispatcher?.addCallback(back)
  }

  private fun createHost(activity: FragmentActivity): FrameLayout {
    val created = FrameLayout(activity)
    // Above the views added to the content later, such as a presented controller.
    created.translationZ = 1f
    activity.findViewById<ViewGroup>(android.R.id.content).addView(created, matchParent())
    activity.supportFragmentManager.registerFragmentLifecycleCallbacks(fragmentStarts, true)
    AndroidHost.register(this)
    host = created
    hostActivity = activity
    return created
  }

  private fun removeHost() {
    val current = host ?: return
    current.removeAllViews()
    (current.parent as? ViewGroup)?.removeView(current)
    hostActivity?.supportFragmentManager?.unregisterFragmentLifecycleCallbacks(fragmentStarts)
    back.remove()
    host = null
    hostActivity = null
  }

  private fun attach(layer: LayerView, host: FrameLayout) {
    layer.attachContent()
    host.addView(layer, matchParent())
    ViewCompat.requestApplyInsets(layer)
    val content = host.parent as View
    layer.setContentSize(content.width, content.height)
  }

  private fun matchParent() =
    FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)

  // The React tree survives a new Activity, after a change of color scheme for example: so do the open layers.
  override fun onActivityAttached(activity: FragmentActivity) {
    if (layers.isEmpty() || hostActivity === activity) return
    val created = createHost(activity)
    for (layer in layers) attach(layer, created)
    listenForBack()
    update()
  }

  override fun onActivityDetached() = removeHost()
}
