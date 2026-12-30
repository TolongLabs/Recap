const word = (part: string) => (/^\d/.test(part) ? part : part.charAt(0).toUpperCase() + part.slice(1))

/** claude-opus-5-5 reads as Opus 5.5, gpt-6.2-sol as GPT-6.2 Sol. An unknown name keeps its words. */
export function modelName(id: string): string {
  const parts = id
    .toLowerCase()
    .replace(/[-@]\d{8}$/, '')
    .replace(/(\d)-(\d+)(?=-|$)/g, '$1.$2')
    .split(/[-_]/)
    .filter(Boolean)
  if (parts[0] === 'claude' && parts.length > 1) parts.shift()
  if (parts[0] === 'gpt' && parts[1]) return [`GPT-${parts[1]}`, ...parts.slice(2).map(word)].join(' ')
  return parts.map(word).join(' ')
}
