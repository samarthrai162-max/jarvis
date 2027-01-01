package com.jarvis.app
import android.content.Context
import android.graphics.*
import android.view.View
import kotlin.math.*
import kotlin.random.Random

// War-machine eye: saw blades, lightning and a slit pupil that react to your voice
class Orb(c: Context) : View(c) {
  var level = 0f
  var label = "Haan boliye"
  private val p = Paint(Paint.ANTI_ALIAS_FLAG)
  private val born = System.currentTimeMillis()
  override fun onDraw(g: Canvas) {
    val d = resources.displayMetrics.density
    val t = (System.currentTimeMillis() - born) / 1000f
    val x = width / 2f; val y = 112 * d
    val power = .25f + level.coerceIn(0f, 10f) / 10f
    g.save(); val s = min(1f, .2f + t * 3); g.scale(s, s, x, y)
    p.style = Paint.Style.FILL
    p.shader = RadialGradient(x, y, 112 * d, intArrayOf(Color.argb(240, 255, 60, 0), Color.argb(190, 60, 0, 0), 0), floatArrayOf(0f, .55f, 1f), Shader.TileMode.CLAMP)
    g.drawCircle(x, y, 112 * d, p); p.shader = null
    p.style = Paint.Style.STROKE; p.strokeJoin = Paint.Join.MITER
    for (ring in 0..2) {
      val teeth = 18 + ring * 6; val r = (48 + ring * 20 + 6 * power) * d
      val path = Path()
      for (i in 0..teeth * 2) {
        val a = (i * PI / teeth).toFloat() + t * (if (ring == 1) -1.6f else 1f + ring * .3f)
        val rr = if (i % 2 == 0) r else r + (9 + 8 * power) * d
        if (i == 0) path.moveTo(x + cos(a) * rr, y + sin(a) * rr) else path.lineTo(x + cos(a) * rr, y + sin(a) * rr)
      }
      p.strokeWidth = (3.5f - ring) * d; p.color = if (ring == 1) Color.rgb(255, 150, 40) else Color.rgb(255, 30, 10)
      g.drawPath(path, p)
    }
    p.strokeWidth = 1.5f * d
    for (i in 0 until 8) {
      var a = i * .785f + t; val path = Path(); var r = 22 * d
      path.moveTo(x + cos(a) * r, y + sin(a) * r)
      repeat(5) { r += (10 + 8 * power) * d; a += Random.nextFloat() * .5f - .25f; path.lineTo(x + cos(a) * r, y + sin(a) * r) }
      p.color = if (i % 3 == 0) Color.rgb(120, 220, 255) else Color.WHITE; g.drawPath(path, p)
    }
    p.style = Paint.Style.FILL; val e = (30 + 10 * power) * d
    p.shader = RadialGradient(x, y, e, intArrayOf(Color.WHITE, Color.YELLOW, Color.RED), floatArrayOf(0f, .4f, 1f), Shader.TileMode.CLAMP)
    g.drawCircle(x, y, e, p); p.shader = null
    p.color = Color.BLACK; g.drawOval(x - (4 + 4 * power) * d, y - e * .85f, x + (4 + 4 * power) * d, y + e * .85f, p)
    g.restore()
    p.color = Color.argb(235, 20, 0, 0); g.drawRoundRect(10 * d, 228 * d, width - 10 * d, 264 * d, 6 * d, 6 * d, p)
    p.color = Color.rgb(255, 190, 180); p.textSize = 14 * d; p.textAlign = Paint.Align.CENTER
    g.drawText(if (label.length > 38) label.take(37) + "…" else label, x, 251 * d, p)
    postInvalidateDelayed(33)
  }
}
