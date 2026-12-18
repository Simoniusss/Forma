import test from 'node:test'
import assert from 'node:assert/strict'
import { render } from './render.mjs'

test('Markdown and math are rendered together, unsafe HTML and link protocols are stripped', async () => {
  const { html, warnings } = await render(
    '# Heading\n\n**bold** and $x^2$\n\n$$\nx+y\n$$\n\n~~~latex\n\\frac{1}{2}\n~~~\n\n<script>alert(1)</script>\n\n[x](javascript:alert)',
  )
  assert.deepEqual(warnings, [])
  assert.match(html, /<h1>Heading<\/h1>/)
  assert.match(html, /<strong>bold<\/strong>/)
  assert.equal(html.match(/class="katex"/g).length, 3)
  assert.equal(html.match(/class="katex-display"/g).length, 2)
  assert.doesNotMatch(html, /script/i)
})
test('real Typst markup renders as SVG and errors reach the editor', async () => {
  const { html, warnings } = await render(
    '~~~typst\n= Heading\n$ sum_(k=1)^n k $\n~~~\n\n~~~typst\n#badName()\n~~~',
  )
  const match = html.match(/data:image\/svg\+xml;base64,([^"]+)/)
  assert.match(Buffer.from(match[1], 'base64').toString(), /typst-doc/)
  assert.match(warnings[0], /unknown variable/)
})
