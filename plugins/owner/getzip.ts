//---------------------[ PLUGIN: OWNER / GETZIP ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createWriteStream, readFileSync, statSync, unlinkSync, existsSync, mkdirSync, readdirSync, rmSync, statfsSync } from 'fs'
import { resolve, dirname, join, relative, basename } from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = resolve(__dirname, '../..')
const ZIP_TMP_DIR = join(PROJECT_ROOT, 'database/data/.tmp-zip')
const MAX_INPUT_BYTES = 350 * 1024 * 1024
const MAX_OUTPUT_BYTES = 100 * 1024 * 1024
const MIN_FREE_BYTES = 64 * 1024 * 1024
const MAX_STATIC_DATA_BYTES = 256 * 1024
const STATIC_DATA_RE = /^database\/data\/cek[a-z0-9_-]+\.json$/i
const BLOCKED_NAMES = new Set(['node_modules', '.git', 'session', 'sessions', 'auth', 'temp', 'tmp', 'backups', '.tmp-zip'])

function isBlocked(relativePath: string, isDirectory = false) {
  const clean = relativePath.replace(/\\/g, '/').replace(/^\.\//, '')
  const parts = clean.split('/').filter(Boolean)
  if (parts.some(part => BLOCKED_NAMES.has(part))) return true
  if (clean === 'database/data') return !isDirectory
  if (clean.startsWith('database/data/')) return !(STATIC_DATA_RE.test(clean) || clean === 'database/data/.gitkeep')
  if (/\.zip$/i.test(clean) || /\.log$/i.test(clean)) return true
  if (isDirectory && clean.startsWith('.cache')) return true
  return false
}

function scanProject() {
  let totalBytes = 0
  let files = 0
  const oversized: string[] = []
  const stack = [PROJECT_ROOT]
  while (stack.length) {
    const dir = stack.pop()!
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const absolute = join(dir, entry.name)
      const rel = relative(PROJECT_ROOT, absolute).replace(/\\/g, '/')
      if (isBlocked(rel, entry.isDirectory())) continue
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) { stack.push(absolute); continue }
      if (!entry.isFile()) continue
      const size = statSync(absolute).size
      if (STATIC_DATA_RE.test(rel) && size > MAX_STATIC_DATA_BYTES) {
        oversized.push(`${rel} (${(size / 1024).toFixed(1)} KB; batas dataset statis 256 KB)`)
        continue
      }
      totalBytes += size
      files++
      if (size > 40 * 1024 * 1024) oversized.push(`${rel} (${(size / 1024 / 1024).toFixed(1)} MB)`)
      if (totalBytes > MAX_INPUT_BYTES) return { totalBytes, files, oversized, tooLarge: true }
    }
  }
  return { totalBytes, files, oversized, tooLarge: false }
}

function freeBytes(path: string) {
  try {
    const fs = statfsSync(path)
    return Number(fs.bavail) * Number(fs.bsize)
  } catch { return Number.POSITIVE_INFINITY }
}

async function createZip(destination: string) {
  const imported: any = await import('archiver')
  let factory: any = imported
  for (let depth = 0; depth < 4 && typeof factory !== 'function'; depth++) factory = factory?.default
  const ZipArchive = typeof imported?.ZipArchive === 'function' ? imported.ZipArchive : typeof imported?.default?.ZipArchive === 'function' ? imported.default.ZipArchive : null
  if (typeof factory !== 'function' && !ZipArchive) throw new TypeError('module archiver tidak menyediakan factory atau ZipArchive')

  await new Promise<void>((done, reject) => {
    const output = createWriteStream(destination, { flags: 'wx' })
    const archive = ZipArchive ? new ZipArchive({ zlib: { level: 7 } }) : factory('zip', { zlib: { level: 7 } })
    let settled = false
    const fail = (error: any) => { if (!settled) { settled = true; reject(error) } }
    output.once('close', () => { if (!settled) { settled = true; done() } })
    output.once('error', fail)
    archive.once('error', fail)
    archive.once('warning', (error: any) => { if (error?.code !== 'ENOENT') fail(error) })
    archive.pipe(output)
    archive.glob('**/*', {
      cwd: PROJECT_ROOT,
      dot: true,
      follow: false,
      ignore: [
        'node_modules/**', '**/node_modules/**', '.git/**', '**/.git/**',
        'database/data/**', 'session/**', 'sessions/**', 'auth/**',
        'temp/**', 'tmp/**', 'backups/**', '**/session/**', '**/sessions/**',
        '**/auth/**', '**/temp/**', '**/tmp/**', '**/backups/**',
        '*.zip', '**/*.zip', '*.log', '**/*.log'
      ]
    })
    const dataDir = join(PROJECT_ROOT, 'database/data')
    if (existsSync(dataDir)) {
      for (const name of readdirSync(dataDir)) {
        const rel = `database/data/${name}`
        const full = join(dataDir, name)
        if (name === '.gitkeep') { archive.file(full, { name: rel }); continue }
        if (!STATIC_DATA_RE.test(rel)) continue
        const size = statSync(full).size
        if (size <= MAX_STATIC_DATA_BYTES) archive.file(full, { name: rel })
      }
    }
    Promise.resolve(archive.finalize()).catch(fail)
  })
}

function cleanupStaleTemp() {
  if (!existsSync(ZIP_TMP_DIR)) return
  const now = Date.now()
  for (const name of readdirSync(ZIP_TMP_DIR)) {
    const full = join(ZIP_TMP_DIR, name)
    try { if (now - statSync(full).mtimeMs > 30 * 60_000) rmSync(full, { force: true, recursive: true }) } catch {}
  }
}

const plugin: PluginDef = {
  command: 'getzip',
  aliases: ['sourcezip'],
  description: '𝗺𝗲𝗻𝗴𝗲𝗺𝗮𝘀 𝘀𝗼𝘂𝗿𝗰𝗲 𝗽𝗿𝗼𝗷𝗲𝗰𝘁 𝘁𝗮𝗻𝗽𝗮 𝗱𝗮𝘁𝗮 𝗿𝘂𝗻𝘁𝗶𝗺𝗲 𝘀𝗲𝗻𝘀𝗶𝘁𝗶𝗳',
  emoji: '📦',
  category: 'owner',
  isOwner: true,
  ignoreFeatureBan: true,

  async run(ctx: PluginCtx) {
    await ctx.reactLoading?.()
    mkdirSync(ZIP_TMP_DIR, { recursive: true })
    cleanupStaleTemp()
    const destination = join(ZIP_TMP_DIR, `bugbylyn-source-${randomUUID()}.zip`)
    const ownerPrivate = await ctx.normalizeLid(ctx.sender)
    try {
      const scan = scanProject()
      if (scan.tooLarge) throw new Error(`source yang akan diarsipkan melebihi ${(MAX_INPUT_BYTES / 1024 / 1024).toFixed(0)} MB. Bersihkan cache/file besar lebih dulu.`)
      if (scan.oversized.length) throw new Error(`ditemukan file source terlalu besar: ${scan.oversized.slice(0, 3).join(', ')}`)
      const free = freeBytes(ZIP_TMP_DIR)
      const required = Math.max(MIN_FREE_BYTES, scan.totalBytes * 2 + 40 * 1024 * 1024)
      if (free < required) throw new Error(`ruang disk tidak cukup. Tersedia ${(free / 1024 / 1024).toFixed(1)} MB, butuh sekitar ${(required / 1024 / 1024).toFixed(1)} MB.`)

      await createZip(destination)
      const size = statSync(destination).size
      if (size > MAX_OUTPUT_BYTES) throw new Error(`ZIP ${(size / 1024 / 1024).toFixed(1)} MB melebihi batas 100 MB.`)
      const buffer = readFileSync(destination)
      await ctx.sendDocument(ctx.sock, ownerPrivate, buffer, 'application/zip', `bugbylyn-source-${Date.now()}.zip`, `ꜱᴏᴜʀᴄᴇ ᴀᴍᴀɴ · ${scan.files} ꜰɪʟᴇ · ɪɴᴘᴜᴛ ${(scan.totalBytes / 1024 / 1024).toFixed(1)} ᴍʙ · ᴢɪᴘ ${(size / 1024 / 1024).toFixed(1)} ᴍʙ.`, null)
      if (ctx.jid !== ownerPrivate) await ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴢɪᴘ ꜱᴏᴜʀᴄᴇ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ᴏᴡɴᴇʀ.', ctx.msg)
    } catch (error: any) {
      const code = error?.code === 'ENOSPC' ? 'ruang disk habis saat menulis ZIP. Bersihkan file hosting lalu coba lagi.' : error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇᴍʙᴜᴀᴛ ᴢɪᴘ: \`${code}\``, ctx.msg)
    } finally {
      try { unlinkSync(destination) } catch {}
    }
    await ctx.reactDone?.()
  }
}
export default plugin
