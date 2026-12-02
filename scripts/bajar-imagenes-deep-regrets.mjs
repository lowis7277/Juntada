// Baja las imágenes de un guardado de Tabletop Simulator de Deep Regrets a deep-regrets-imagenes/ (fuera de git).
// Uso: node scripts/bajar-imagenes-deep-regrets.mjs "<ruta al TS_Save_N.json>" [carpeta destino]
// Sin dependencias: solo Node 18+ (fetch).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const [, , savePath, outDir = 'deep-regrets-imagenes'] = process.argv
if (!savePath) {
  console.error('Falta la ruta al JSON del guardado.')
  process.exit(1)
}

const save = JSON.parse(readFileSync(savePath, 'utf8'))
const jobs = new Map() // url -> nombre de archivo

const clean = (s) => (s || 'sin-nombre').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-')

function walk(o) {
  if (!o || typeof o !== 'object') return
  if (o.CustomDeck) {
    for (const [id, d] of Object.entries(o.CustomDeck)) {
      if (d.FaceURL && !jobs.has(d.FaceURL)) jobs.set(d.FaceURL, `hoja-${id}-${clean(o.Nickname)}-${d.NumWidth}x${d.NumHeight}`)
      if (d.BackURL && !jobs.has(d.BackURL)) jobs.set(d.BackURL, `dorso-${id}-${clean(o.Nickname)}`)
    }
  }
  if (o.CustomImage?.ImageURL && !jobs.has(o.CustomImage.ImageURL)) {
    jobs.set(o.CustomImage.ImageURL, `tablero-${clean(o.Nickname || o.Name)}`)
  }
  for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v)
}
walk(save)

mkdirSync(outDir, { recursive: true })
const used = new Set()
let ok = 0
const errors = []
for (const [url, base] of jobs) {
  let name = base
  for (let i = 2; used.has(name); i++) name = `${base}-${i}`
  used.add(name)
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    const ext = buf[0] === 0x89 ? 'png' : buf[0] === 0xff ? 'jpg' : 'bin'
    const file = join(outDir, `${name}.${ext}`)
    if (!existsSync(file)) writeFileSync(file, buf)
    ok++
    console.log(`ok  ${name}.${ext}  (${Math.round(buf.length / 1024)} KB)`)
  } catch (e) {
    errors.push(`${name}: ${e.message} (${url})`)
    console.log(`ERR ${name}: ${e.message}`)
  }
}
console.log(`\n${ok} bajadas, ${errors.length} con error.`)
if (errors.length) {
  console.log(errors.join('\n'))
  process.exitCode = 1
}
