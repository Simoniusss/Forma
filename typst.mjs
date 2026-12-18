// Run each document in a separate process with an empty Typst workspace.
import { NodeCompiler } from '@myriaddreamin/typst-ts-node-compiler'
import { readFileSync, writeFileSync } from 'node:fs'

const compiler = NodeCompiler.create({ workspace: process.cwd() })
const preamble =
  '#set page(width: 440pt, height: auto, margin: 8pt, fill: none)\n#set text(size: 14pt)\n'
const results = JSON.parse(readFileSync(0, 'utf8')).map((source) => {
  const result = compiler.compile({ mainFileContent: preamble + source })
  if (result.hasError()) {
    const [diagnostic] = compiler.fetchDiagnostics(result.takeError())
    return { error: diagnostic?.message || 'Invalid Typst document' }
  }
  return { svg: Buffer.from(compiler.plainSvg(result.result)).toString('base64') }
})
const output = JSON.stringify(results)
if (output.length > 8 * 1024 * 1024) process.exit(1)
writeFileSync('out.json', output)
