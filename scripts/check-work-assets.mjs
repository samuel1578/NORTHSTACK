// Fails if any path in an `assets` block of lib/projects.ts is missing under public/.
// Usage: pnpm check:assets
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'lib', 'projects.ts'), 'utf8')

/** The text of every `assets: { … }` object literal, matched by brace depth. */
function assetBlocks(text) {
  const blocks = []
  const marker = /assets\s*:\s*\{/g
  let match
  while ((match = marker.exec(text))) {
    let depth = 1
    let i = match.index + match[0].length
    const start = i
    while (i < text.length && depth > 0) {
      if (text[i] === '{') depth++
      else if (text[i] === '}') depth--
      i++
    }
    blocks.push(text.slice(start, i - 1))
  }
  return blocks
}

// The `Project` type also has an `assets: { … }` shape; keep only blocks that hold paths.
const blocks = assetBlocks(source).filter((block) => /["'`]\//.test(block))
if (blocks.length === 0) {
  console.error('check:assets: found no `assets` blocks in lib/projects.ts')
  process.exit(1)
}

const paths = blocks.flatMap((block) => [...block.matchAll(/["'`](\/[^"'`]+)["'`]/g)].map((m) => m[1]))
const missing = paths.filter((path) => {
  const file = join(root, 'public', ...path.split('/').filter(Boolean))
  return !existsSync(file) || !statSync(file).isFile()
})

if (missing.length > 0) {
  console.error(`check:assets: ${missing.length} of ${paths.length} asset paths are missing under public/:`)
  for (const path of missing) console.error(`  ✗ ${path}`)
  process.exit(1)
}

console.log(`check:assets: all ${paths.length} asset paths in ${blocks.length} projects exist under public/.`)
