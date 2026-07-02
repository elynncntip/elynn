//---------------------[ PLUGIN: OWNER / UPDATESC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { existsSync, mkdirSync, writeFileSync, readdirSync, statSync, lstatSync, copyFileSync, rmSync } from 'fs'
import { resolve, dirname, join, relative } from 'path'
import { fileURLToPath } from 'url'
import { tmpdir } from 'os'
import { randomUUID } from 'crypto'
import { spawn, spawnSync } from 'child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = resolve(__dirname, '../..')
const BLOCKED_DIRS = new Set(['node_modules', '.git', 'session', 'sessions', 'auth', 'temp', 'tmp', 'backups'])
type PendingUpdate = { zipPath: string; owner: string; expiresAt: number }
const pendingUpdates: Map<string, PendingUpdate> = (globalThis as any).__bugbylynPendingUpdates || new Map()
;(globalThis as any).__bugbylynPendingUpdates = pendingUpdates
const OBSOLETE_SOURCE_PATHS = ['lib/canvas.js']

function removeObsoleteSourceFiles() {
  for (const rel of OBSOLETE_SOURCE_PATHS) {
    const target = resolve(PROJECT_ROOT, rel)
    if (target !== PROJECT_ROOT && target.startsWith(`${PROJECT_ROOT}/`)) {
      try { rmSync(target, { force: true }) } catch {}
    }
  }
}

function isBlocked(rel: string) {
  const normalized = rel.replace(/\\/g, '/')
  const parts = normalized.split('/').filter(Boolean)
  if (parts.some(part => BLOCKED_DIRS.has(part))) return true
  if (normalized.startsWith('database/data/')) {
    const nested = normalized.slice('database/data/'.length)
    return nested.includes('/') || (nested !== '.gitkeep' && !/^cek[a-z0-9_-]+\.json$/i.test(nested))
  }
  return false
}
function safeEntries(zipPath: string) {
  const result = spawnSync('unzip', ['-Z1', zipPath], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 })
  if (result.status !== 0) throw new Error('ZIP tidak dapat dibaca atau rusak.')
  const entries = result.stdout.split(/\r?\n/).filter(Boolean)
  if (!entries.length || entries.length > 3000) throw new Error('Isi ZIP kosong atau terlalu banyak file.')
  for (const raw of entries) {
    const name = raw.replace(/\\/g, '/')
    if (name.includes('\0') || name.startsWith('/') || /^[A-Za-z]:\//.test(name) || name.split('/').includes('..')) throw new Error(`Path berbahaya di ZIP: ${name}`)
  }

  const listing = spawnSync('unzip', ['-Z', '-l', zipPath], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
  if (listing.status !== 0) throw new Error('Metadata ukuran ZIP tidak dapat dibaca.')
  let totalUncompressed = 0
  for (const line of listing.stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!/^[-dl]/.test(trimmed)) continue
    const fields = trimmed.split(/\s+/)
    if (fields[0]?.startsWith('l')) throw new Error('ZIP mengandung symbolic link yang tidak diizinkan.')
    const size = Number(fields[3] || 0)
    if (Number.isFinite(size)) totalUncompressed += size
    if (size > 50 * 1024 * 1024 || totalUncompressed > 200 * 1024 * 1024) throw new Error('Isi ZIP terlalu besar setelah diekstrak.')
  }
  return entries
}
function walkValidate(root: string) {
  let total = 0
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      const st = lstatSync(full)
      if (st.isSymbolicLink()) throw new Error('ZIP mengandung symbolic link yang tidak diizinkan.')
      if (st.isDirectory()) walk(full)
      else { total += st.size; if (total > 200 * 1024 * 1024) throw new Error('Hasil ekstrak melebihi 200 MB.') }
    }
  }
  walk(root)
}
function detectSourceRoot(stage: string) {
  if (existsSync(join(stage, 'package.json'))) return stage
  const dirs = readdirSync(stage, { withFileTypes: true }).filter(x => x.isDirectory() && x.name !== '__MACOSX')
  if (dirs.length === 1 && existsSync(join(stage, dirs[0].name, 'package.json'))) return join(stage, dirs[0].name)
  throw new Error('ZIP harus berisi package.json di root project.')
}
function mergeSource(sourceRoot: string, destinationRoot: string) {
  const backupRoot = join(tmpdir(), `bugbylyn-rollback-${randomUUID()}`)
  const overwritten: string[] = []
  const created: string[] = []
  const walk = (source: string) => {
    for (const entry of readdirSync(source, { withFileTypes: true })) {
      const full = join(source, entry.name)
      const rel = relative(sourceRoot, full).replace(/\\/g, '/')
      if (!rel || isBlocked(rel)) continue
      const destination = join(destinationRoot, rel)
      if (entry.isDirectory()) {
        mkdirSync(destination, { recursive: true })
        walk(full)
      } else if (entry.isFile()) {
        mkdirSync(dirname(destination), { recursive: true })
        if (existsSync(destination) && statSync(destination).isFile()) {
          const backup = join(backupRoot, rel)
          mkdirSync(dirname(backup), { recursive: true })
          copyFileSync(destination, backup)
          overwritten.push(rel)
        } else {
          created.push(rel)
        }
        copyFileSync(full, destination)
      }
    }
  }
  try {
    walk(sourceRoot)
  } catch (error) {
    for (const rel of overwritten.reverse()) {
      const backup = join(backupRoot, rel)
      const destination = join(destinationRoot, rel)
      if (existsSync(backup)) copyFileSync(backup, destination)
    }
    for (const rel of created.reverse()) {
      try { rmSync(join(destinationRoot, rel), { force: true }) } catch {}
    }
    throw error
  } finally {
    try { rmSync(backupRoot, { recursive: true, force: true }) } catch {}
  }
}
function restartProcess() {
  const managed = !!(process.env.PM2_HOME || process.env.pm_id || process.env.NODEMON_EXEC || process.env.npm_lifecycle_event === 'dev')
  if (!managed) {
    const child = spawn(process.execPath, process.argv.slice(1), { cwd: PROJECT_ROOT, detached: true, stdio: 'ignore', env: process.env })
    child.unref()
  }
  process.exit(0)
}

const plugin: PluginDef = {
  command: 'updatesc',
  aliases: ['updatesource'],
  description: '𝗺𝗲𝗺𝗽𝗲𝗿𝗯𝗮𝗿𝘂𝗶 𝘀𝗼𝘂𝗿𝗰𝗲 𝗱𝗮𝗿𝗶 𝗭𝗜𝗣 𝗱𝗲𝗻𝗴𝗮𝗻 𝗸𝗼𝗻𝗳𝗶𝗿𝗺𝗮𝘀𝗶',
  emoji: '🚀',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const owner = await ctx.normalizeLid(ctx.sender)
    const action = String(ctx.args[0] || '').toLowerCase()
    const token = String(ctx.args[1] || '')

    if (action === 'cancel') {
      const pending = pendingUpdates.get(token)
      if (!pending || pending.owner !== owner) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴇʀᴍɪɴᴛᴀᴀɴ ᴜᴘᴅᴀᴛᴇ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', ctx.msg)
      pendingUpdates.delete(token); try { rmSync(pending.zipPath, { force: true }) } catch {}
      return ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴜᴘᴅᴀᴛᴇ ꜱᴏᴜʀᴄᴇ ᴅɪʙᴀᴛᴀʟᴋᴀɴ.', ctx.msg)
    }

    if (action === 'confirm') {
      const pending = pendingUpdates.get(token)
      if (!pending || pending.owner !== owner || pending.expiresAt < Date.now()) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ᴜᴘᴅᴀᴛᴇ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ᴀᴛᴀᴜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ.', ctx.msg)
      pendingUpdates.delete(token)
      const stage = join(tmpdir(), `bugbylyn-update-${randomUUID()}`)
      try {
        safeEntries(pending.zipPath)
        mkdirSync(stage, { recursive: true })
        const unzip = spawnSync('unzip', ['-qq', pending.zipPath, '-d', stage], { encoding: 'utf8' })
        if (unzip.status !== 0) throw new Error(unzip.stderr || 'Ekstraksi ZIP gagal.')
        walkValidate(stage)
        const sourceRoot = detectSourceRoot(stage)
        if (!existsSync(join(sourceRoot, 'elynn.js')) || !existsSync(join(sourceRoot, 'src/elynnplug.js'))) throw new Error('ZIP bukan source bugbylyn yang lengkap.')
        mergeSource(sourceRoot, PROJECT_ROOT)
        removeObsoleteSourceFiles()
        await ctx.reply(ctx.sock, ctx.jid, '> ✅ ꜱᴏᴜʀᴄᴇ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴘᴇʀʙᴀʀᴜɪ. ʙᴏᴛ ᴍᴇʟᴀᴋᴜᴋᴀɴ ʀᴇꜱᴛᴀʀᴛ ꜱᴇᴋᴀʀᴀɴɢ.', ctx.msg)
        setTimeout(restartProcess, 1200)
      } catch (error: any) {
        await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴜᴘᴅᴀᴛᴇ ᴅɪʙᴀᴛᴀʟᴋᴀɴ: \`${error?.message || error}\``, ctx.msg)
      } finally {
        try { rmSync(stage, { recursive: true, force: true }) } catch {}
        try { rmSync(pending.zipPath, { force: true }) } catch {}
      }
      return
    }

    const document = ctx.quoted?.documentMessage
    if (!document) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ʀᴇᴘʟʏ ꜰɪʟᴇ ᴢɪᴘ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`${ctx.prefix}updatesc\`.`, ctx.msg)
    const filename = String(document.fileName || '').toLowerCase()
    const mimetype = String(document.mimetype || '').toLowerCase()
    if (!filename.endsWith('.zip') && !mimetype.includes('zip')) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴅᴏᴋᴜᴍᴇɴ ʏᴀɴɢ ᴅɪʀᴇᴘʟʏ ʜᴀʀᴜꜱ ʙᴇʀꜰᴏʀᴍᴀᴛ ᴢɪᴘ.', ctx.msg)
    const declaredSize = Number(document.fileLength?.toString?.() || document.fileLength || 0)
    if (declaredSize > 50 * 1024 * 1024) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴜᴋᴜʀᴀɴ ᴢɪᴘ ᴍᴀᴋꜱɪᴍᴀʟ 50 ᴍʙ.', ctx.msg)

    const destination = join(tmpdir(), `bugbylyn-upload-${randomUUID()}.zip`)
    try {
      const baileys: any = await import('elynn-baileys')
      const stream = await baileys.downloadContentFromMessage(document, 'document')
      const chunks: Buffer[] = []; let size = 0
      for await (const chunk of stream) {
        const buffer = Buffer.from(chunk); size += buffer.length
        if (size > 50 * 1024 * 1024) throw new Error('ZIP melewati batas 50 MB saat diunduh.')
        chunks.push(buffer)
      }
      writeFileSync(destination, Buffer.concat(chunks))
      safeEntries(destination)
      const confirmToken = randomUUID().replace(/-/g, '')
      pendingUpdates.set(confirmToken, { zipPath: destination, owner, expiresAt: Date.now() + 5 * 60 * 1000 })
      setTimeout(() => {
        const pending = pendingUpdates.get(confirmToken)
        if (pending && pending.expiresAt <= Date.now()) { pendingUpdates.delete(confirmToken); try { rmSync(pending.zipPath, { force: true }) } catch {} }
      }, 5 * 60 * 1000 + 1000)

      const btn = new Button(ctx.sock)
      btn.setTitle('⚠️ 𝗞𝗢𝗡𝗙𝗜𝗥𝗠𝗔𝗦𝗜 𝗨𝗣𝗗𝗔𝗧𝗘')
        .setBody(`ꜰɪʟᴇ: *${document.fileName || 'ꜱᴏᴜʀᴄᴇ.ᴢɪᴘ'}*\nᴜᴋᴜʀᴀɴ: ${(size / 1024 / 1024).toFixed(2)} ᴍʙ\nꜱᴏᴜʀᴄᴇ ᴀᴋᴀɴ ᴅɪᴛɪᴍᴘᴀ ʟᴀʟᴜ ʙᴏᴛ ᴅɪʀᴇꜱᴛᴀʀᴛ. ᴅᴀᴛᴀ ᴜꜱᴇʀ/ꜱᴇꜱꜱɪᴏɴ ᴛɪᴅᴀᴋ ᴅɪꜱᴇɴᴛᴜʜ.`)
        .setFooter('ᴋᴏɴꜰɪʀᴍᴀꜱɪ ʙᴇʀʟᴀᴋᴜ 5 ᴍᴇɴɪᴛ')
        .addReply('✅ 𝗬𝗮, 𝗨𝗽𝗱𝗮𝘁𝗲', `${ctx.prefix}updatesc confirm ${confirmToken}`)
        .addReply('❌ 𝗕𝗮𝘁𝗮𝗹', `${ctx.prefix}updatesc cancel ${confirmToken}`)
      await btn.send(owner)
      if (ctx.jid !== owner) await ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ᴜᴘᴅᴀᴛᴇ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ᴏᴡɴᴇʀ.', ctx.msg)
    } catch (error: any) {
      try { rmSync(destination, { force: true }) } catch {}
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴʏɪᴀᴘᴋᴀɴ ᴜᴘᴅᴀᴛᴇ: \`${error?.message || error}\``, ctx.msg)
    }
  }
}
export default plugin
