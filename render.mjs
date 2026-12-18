import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { unified } from 'unified'
import parse from 'remark-parse'
import gfm from 'remark-gfm'
import math from 'remark-math'
import rehype from 'remark-rehype'
import sanitize from 'rehype-sanitize'
import katex from 'rehype-katex'
import stringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'

async function compile(sources) {
  const cwd = await mkdtemp(tmpdir() + '/forma-')
  try {
    await new Promise((resolve, reject) => {
      const child = execFile(
        process.execPath,
        [fileURLToPath(new URL('typst.mjs', import.meta.url))],
        { cwd, timeout: 8000, maxBuffer: 8 * 1024 * 1024, env: { HOME: cwd, RAYON_NUM_THREADS: '2' } },
        (err) => (err ? reject(err) : resolve()),
      )
      child.stdin.on('error', reject)
      child.stdin.end(JSON.stringify(sources))
    })
    return JSON.parse(await readFile(cwd + '/out.json', 'utf8'))
  } catch (e) {
    console.error(e)
    return sources.map(() => ({ error: 'Compilation failed or exceeded the time or size limit.' }))
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

function typesetting() {
  return async (tree, file) => {
    const blocks = []
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'pre') return
      const code = node.children[0]
      const classes = code?.properties?.className
      if (classes?.includes('language-latex') || classes?.includes('language-tex'))
        code.properties.className = ['language-math']
      if (classes?.includes('language-typst') || classes?.includes('language-typ'))
        blocks.push({ node, source: code.children[0]?.value || '' })
    })
    if (!blocks.length) return
    const results = await compile(blocks.map((b) => b.source))
    blocks.forEach(({ node, source }, i) => {
      const { error, svg } = results[i]
      if (error) {
        file.message('Typst: ' + error, node)
        node.properties.className = ['render-error']
        node.children = [{ type: 'text', value: 'Typst: ' + error + '\n' + source }]
      } else {
        node.tagName = 'img'
        node.properties = {
          className: ['typst'],
          src: 'data:image/svg+xml;base64,' + svg,
          alt: source.trim(),
        }
        node.children = []
      }
    })
  }
}

// Sanitize author markup before generating trusted math markup and SVG images.
const pipeline = unified()
  .use(parse)
  .use(gfm)
  .use(math)
  .use(rehype)
  .use(sanitize)
  .use(typesetting)
  .use(katex, { trust: false, maxSize: 20 })
  .use(stringify)
export async function render(markdown) {
  const file = await pipeline.process(markdown)
  return { html: String(file), warnings: file.messages.map((m) => m.cause?.message || m.message) }
}
