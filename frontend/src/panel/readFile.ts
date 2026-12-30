import { recapSchema, type Recap } from '@recap/core'

export async function readRecapFile(file: File): Promise<{ recap: Recap } | { message: string }> {
  if (file.size > 1_000_000) return { message: 'Choose a recap file no larger than 1 MB.' }
  try {
    const result = recapSchema.safeParse(JSON.parse(await file.text()))
    if (result.success) return { recap: result.data }
    const issue = result.error.issues[0]
    const field = issue?.path.join('.') || 'recap'
    const key = issue?.code === 'unrecognized_keys' ? issue.keys[0] : undefined
    // A name that could be anything else in the file is not repeated.
    const extra =
      key && /^\w{1,24}$/.test(key) ? `The file has an extra field, ${key}.` : 'The file has an extra field.'
    return {
      message:
        issue?.code === 'unrecognized_keys'
          ? `${extra} Choose the recap.json the command saved.`
          : `Check the ${field} field in your recap file.`
    }
  } catch {
    return { message: 'Choose a readable recap file in JSON format.' }
  }
}
