import fs from 'node:fs'
import { FONT_FILES, setFont } from './draw.mjs'

const asset = (path) => fs.readFileSync(new URL(`../assets/${path}`, import.meta.url))

export function loadFonts() {
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const bytes = asset(`fonts/${file}.ttf`)
    setFont(key, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  }
}

const uri = (file, type) => `data:image/${type};base64,${asset(`plates/${file}`).toString('base64')}`

export const loadPlates = () => ({
  cockpit: uri('cockpit.jpg', 'jpeg'),
  glass: uri('glass.png', 'png'),
  campus: uri('campus.jpg', 'jpeg')
})
