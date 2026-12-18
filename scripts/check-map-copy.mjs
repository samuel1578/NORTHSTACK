// Fails if any capability or technology node on the system map has no explanation copy.
// Usage: pnpm check:copy
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (...path) => readFileSync(join(root, ...path), 'utf8')

/** The text between `start` and the first `end` after it. */
function block(text, start, end, file) {
  const from = text.indexOf(start)
  if (from === -1) throw new Error(`${file}: could not find "${start}"`)
  const to = text.indexOf(end, from + start.length)
  return text.slice(from + start.length, to === -1 ? undefined : to)
}

/** Object-literal keys at the start of a line: `key:` or `'quoted-key':`. */
const keysOf = (text) => [...text.matchAll(/^\s*(?:'([^']+)'|"([^"]+)"|([\w$]+))\s*:/gm)].map((m) => m[1] ?? m[2] ?? m[3])

const projects = read('lib', 'projects.ts')
const systemMap = read('lib', 'system-map.ts')
const copy = read('lib', 'system-map-copy.ts')

// Every capability id the type allows, and every one a project actually uses.
const capabilityType = block(projects, 'export type Capability =', '\n\n', 'lib/projects.ts')
const capabilityIds = new Set([...capabilityType.matchAll(/'([^']+)'/g)].map((m) => m[1]))
for (const m of projects.matchAll(/capabilities:\s*\[([^\]]*)\]/g)) {
  for (const id of m[1].matchAll(/["']([^"']+)["']/g)) capabilityIds.add(id[1])
}

// Technology node ids from the allowlist, and the id → copy key exceptions.
const techList = block(systemMap, 'export const technologies', ']\n', 'lib/system-map.ts')
const technologyIds = [...techList.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1])
const copyKeyBlock = block(systemMap, 'technologyCopyKeys', '}', 'lib/system-map.ts')
const copyKeyFor = Object.fromEntries([...copyKeyBlock.matchAll(/([\w-]+)\s*:\s*'([^']+)'/g)].map((m) => [m[1], m[2]]))

const capabilityCopy = new Set(keysOf(block(copy, 'export const capabilityCopy', '\n}', 'lib/system-map-copy.ts')))
const technologyCopy = new Set(keysOf(block(copy, 'export const technologyCopy', '\n}', 'lib/system-map-copy.ts')))

const missing = []
for (const id of capabilityIds) if (!capabilityCopy.has(id)) missing.push(`cap:${id}`)
for (const id of technologyIds) {
  const key = copyKeyFor[id] ?? id
  if (!technologyCopy.has(key)) missing.push(`tech:${id} (copy key "${key}")`)
}

if (capabilityIds.size === 0 || technologyIds.length === 0) {
  console.error('check:copy: found no capability or technology ids; the parser needs updating.')
  process.exit(1)
}
if (missing.length > 0) {
  console.error(`check:copy: ${missing.length} map node(s) have no explanation copy:`)
  for (const id of missing) console.error(`  - ${id}`)
  process.exit(1)
}
console.log(`check:copy: all ${capabilityIds.size} capabilities and ${technologyIds.length} technologies have copy.`)
