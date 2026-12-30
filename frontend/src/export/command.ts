// Generated before the Vite build. A fresh checkout has no packed command in dev.
const versions = import.meta.glob<string>('../../../packages/cli/dist/version.txt', {
  eager: true,
  query: '?raw',
  import: 'default'
})
const version = Object.values(versions)[0]
export const commandUrl = 'https://recap.tolonglabs.workers.dev/cli.tgz' + (version ? `?v=${version}` : '')
