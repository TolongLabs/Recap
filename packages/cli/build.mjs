import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { chmod, copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = dirname(fileURLToPath(import.meta.url))
const destination = process.argv[2] ? resolve(process.argv[2]) : resolve(root, '../../frontend/public/cli.tgz')
const outfile = join(root, 'dist/bin/main.mjs')
const assets = join(root, 'dist/assets')
const require = createRequire(import.meta.url)
const wasm = require.resolve('@resvg/resvg-wasm/index_bg.wasm')

await build({
  entryPoints: [join(root, 'src/main.ts')],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  external: ['ccusage'],
  banner: {
    js: `#!/usr/bin/env node
import { createRequire as nodeRequire } from 'node:module'
const require = nodeRequire(import.meta.url);`
  }
})
await chmod(outfile, 0o755)
await cp(join(root, '../posters/assets'), assets, { recursive: true })
await copyFile(join(root, '../../LICENSE'), join(root, 'dist/LICENSE'))
await copyFile(join(root, '../../THIRD-PARTY-NOTICES.md'), join(root, 'dist/THIRD-PARTY-NOTICES.md'))
await copyFile(wasm, join(assets, 'index_bg.wasm'))
await mkdir(dirname(destination), { recursive: true })
execFileSync('bun', ['pm', 'pack', '--ignore-scripts', '--filename', destination], { cwd: root, stdio: 'inherit' })

// The command URL uses the archive digest to invalidate the npx cache.
const version = createHash('sha256')
  .update(await readFile(destination))
  .digest('hex')
  .slice(0, 16)
await writeFile(join(root, 'dist/version.txt'), version)
