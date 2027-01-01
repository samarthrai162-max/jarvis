package com.jarvis.app
import android.content.Context
import android.graphics.*
import android.view.View
import kotlin.math.sin

// The listening animation shown over other apps
class Orb(c: Context) : View(c) {
  var level = 0f
  var label = "Haan, boliye"
  private val p = Paint(Paint.ANTI_ALIAS_FLAG)
  override fun onDraw(g: Canvas) {
    val d = resources.displayMetrics.density
    val t = (System.currentTimeMillis() % 100000) / 1000f
    val x = width / 2f; val y = 80 * d; val power = 0.25f + level.coerceIn(0f, 10f) / 10f
    p.style = Paint.Style.FILL
    p.shader = RadialGradient(x, y, 70 * d, intArrayOf(Color.WHITE, Color.rgb(255, 40, 20), Color.TRANSPARENT), floatArrayOf(0f, .35f, 1f), Shader.TileMode.CLAMP)
    g.drawCircle(x, y, (48 + 18 * power + 4 * sin(t * 6)) * d, p)
    p.shader = null; p.style = Paint.Style.STROKE; p.strokeWidth = 2.5f * d; p.color = Color.rgb(255, 90, 70)
    for (i in 0..2) {
      val r = (34 + i * 13 + 8 * power * sin(t * 5 + i)) * d
      g.drawArc(x - r, y - r, x + r, y + r, t * (90 + i * 50) * (if (i == 1) -1 else 1), 250f, false, p)
    }
    p.style = Paint.Style.FILL; p.color = Color.argb(220, 20, 0, 0)
    g.drawRoundRect(4 * d, 155 * d, width - 4 * d, 190 * d, 16 * d, 16 * d, p)
    p.color = Color.WHITE; p.textSize = 13 * d; p.textAlign = Paint.Align.CENTER
    g.drawText(if (label.length > 24) label.take(23) + "…" else label, x, 177 * d, p)
    postInvalidateDelayed(33)
  }
}
