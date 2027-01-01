package com.jarvis.app
import android.content.Context
import android.graphics.*
import android.view.View
import kotlin.math.*
import kotlin.random.Random

// A shaded glass eye inside brushed-metal rings
class Orb(c: Context) : View(c) {
  var level = 0f
  var label = "Haan boliye"
  private val p = Paint(Paint.ANTI_ALIAS_FLAG)
  private val born = System.currentTimeMillis()
  private val steel = intArrayOf(Color.rgb(25, 22, 24), Color.rgb(190, 180, 180), Color.rgb(40, 20, 20), Color.rgb(255, 70, 40), Color.rgb(25, 22, 24))
  override fun onDraw(g: Canvas) {
    val d = resources.displayMetrics.density
    val t = (System.currentTimeMillis() - born) / 1000f
    val x = width / 2f; val y = 82 * d
    val power = level.coerceIn(0f, 10f) / 10f
    fun radial(cx: Float, cy: Float, r: Float, vararg c: Int) { p.style = Paint.Style.FILL; p.shader = RadialGradient(cx, cy, r, c, null, Shader.TileMode.CLAMP) }
    g.save(); val s = min(1f, .3f + t * 3); g.scale(s, s, x, y)
    radial(x, y, (76 + 6 * power) * d, Color.argb(220, 255, 40, 0), Color.argb(90, 150, 0, 0), 0); g.drawCircle(x, y, (76 + 6 * power) * d, p)
    p.style = Paint.Style.STROKE
    for (i in 0..1) {
      val r = (58 - i * 14) * d
      val sweep = SweepGradient(x, y, steel, null)
      sweep.setLocalMatrix(Matrix().apply { setRotate(t * (if (i == 0) 40f else -70f), x, y) })
      p.shader = sweep; p.strokeWidth = (8 - i * 2) * d; g.drawCircle(x, y, r, p)
      p.strokeWidth = 3 * d
      for (k in 0 until 18) { val a = k * .349f + t * (if (i == 0) .7f else -1.2f); g.drawLine(x + cos(a) * (r + 4 * d), y + sin(a) * (r + 4 * d), x + cos(a + .08f) * (r + (11 - 3 * i) * d), y + sin(a + .08f) * (r + (11 - 3 * i) * d), p) }
    }
    p.shader = null
    val e = (33 + 4 * power) * d
    radial(x - e * .25f, y - e * .3f, e * 1.5f, Color.rgb(255, 230, 150), Color.rgb(230, 60, 0), Color.rgb(35, 0, 0)); g.drawCircle(x, y, e, p)
    p.shader = null; p.style = Paint.Style.STROKE; p.strokeWidth = d * .7f
    for (k in 0 until 70) { val a = k * .0898f; val len = .55f + (k * 37 % 40) / 100f
      p.color = Color.argb(110, 255, 190, 80); g.drawLine(x + cos(a) * e * .3f, y + sin(a) * e * .3f, x + cos(a) * e * len, y + sin(a) * e * len, p) }
    p.style = Paint.Style.FILL; p.color = Color.BLACK
    val slit = (4 + 5 * power) * d; g.drawOval(x - slit, y - e * .78f, x + slit, y + e * .78f, p)
    radial(x - e * .4f, y - e * .45f, e * .35f, Color.argb(235, 255, 255, 255), 0); g.drawCircle(x - e * .4f, y - e * .45f, e * .35f, p)
    p.shader = null; p.style = Paint.Style.STROKE; p.strokeWidth = d; p.color = Color.argb(200, 180, 230, 255)
    if (power > .15f) for (i in 0 until 5) { var a = Random.nextFloat() * 6.28f; var r = e; val path = Path(); path.moveTo(x + cos(a) * r, y + sin(a) * r)
      repeat(4) { r += 10 * d; a += Random.nextFloat() * .4f - .2f; path.lineTo(x + cos(a) * r, y + sin(a) * r) }; g.drawPath(path, p) }
    g.restore()
    p.style = Paint.Style.FILL; p.color = Color.argb(235, 15, 0, 0); g.drawRoundRect(6 * d, 172 * d, width - 6 * d, 202 * d, 15 * d, 15 * d, p)
    p.color = Color.rgb(255, 200, 190); p.textSize = 12 * d; p.textAlign = Paint.Align.CENTER
    g.drawText(if (label.length > 30) label.take(29) + "…" else label, x, 191 * d, p)
    postInvalidateDelayed(33)
  }
}
