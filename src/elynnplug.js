//---------------------[ SRC: ELYNNPLUG ] -----------------------\\

import { readdirSync, statSync, existsSync, watchFile, unwatchFile, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join, resolve, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import chalk from 'chalk'
import { isRpgEnabled } from '../database/rpgSettings.js'
import { isFeatureBanned } from '../database/featureBan.js'
import { isPremium } from '../database/premium.js'
import { isGroupSecurityEnabled } from '../database/groupSecurity.js'
import { reportCommandError } from '../lib/errorReporter.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGINS_DIR = resolve(__dirname, '../plugins')
// v3: cache path di-bump lagi (v2 punya bug — import .js/.json relatif yang di-mark
// external gak di-resolve ke absolute path dulu, jadi salah folder pas cache-nya ada
// di kedalaman beda dari source, contoh: "Cannot find module .../database/owner.js").
// Ganti nama folder = cache lama otomatis diabaikan total, gak perlu hapus manual.
const CACHE_DIR = resolve(__dirname, '../.plugin-cache-v3')
const watchedPluginFiles = new Set()

export const pluginRegistry = new Map()
export const categoryRegistry = new Map()
export const allMessageRegistry = []

const EXISTING_CATEGORIES = new Set([
  'main', 'rpg', 'store', 'dungeon', 'group', 'ai',
  'downloader', 'maker', 'ephoto', 'sticker', 'canvas',
  'anime', 'tools', 'utilitas', 'game', 'fun', 'owner',
  'search', 'nsfw', 'stalk', 'panel', 'premium', 'vps', 'menfess', 'primbon', 'bizstore', 'deploy', 'bot'
])

const CATEGORY_META = Object.freeze({
  bizstore: { label: '𝗧𝗢𝗞𝗢 𝗗𝗜𝗚𝗜𝗧𝗔𝗟', emoji: '🛒' },
  premium: { label: '𝗣𝗥𝗘𝗠𝗜𝗨𝗠', emoji: '💎' },
  vps: { label: '𝗩𝗣𝗦', emoji: '🖥️' },
  deploy: { label: '𝗗𝗘𝗣𝗟𝗢𝗬', emoji: '🚀' },
  bot: { label: '𝗕𝗢𝗧 𝗠𝗔𝗡𝗔𝗚𝗘𝗥', emoji: '🤖' }
})

if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true })

let _esbuildApi = null
async function getEsbuild() {
  if (_esbuildApi) return _esbuildApi
  _esbuildApi = await import('esbuild')
  return _esbuildApi
}

// Setiap plugin .ts dipetakan ke 1 file cache .mjs di .plugin-cache/, dengan struktur
// folder yang SAMA PERSIS kayak di plugins/ (bukan diratakan!). Ini penting karena
// plugin sering pakai relative import kayak '../../lib/rich.js' — kalau file cache-nya
// ditaro di kedalaman folder yang beda dari aslinya, relative import itu bakal salah
// resolve (ini yang bikin "Cannot find module ... rich.js" kemarin).
function cachePathFor(filePath) {
  const rel = resolve(filePath).slice(PLUGINS_DIR.length + 1)
  return join(CACHE_DIR, rel.replace(/\.ts$/, '.mjs'))
}

// Compile-once-reuse: kalau source belum berubah (mtime source <= mtime cache),
// LANGSUNG import file .mjs hasil compile lama — gak transform ulang sama sekali.
// Ini yang bikin boot ke-2 dst jadi detik, bukan menit, buat 350+ plugin.
// Kalau source berubah (atau belum pernah di-cache), baru transform pakai esbuild
// (JS API langsung, bukan subprocess) dan simpan ke cache.
async function loadPluginFile(filePath) {
  try {
    const srcStat = statSync(filePath)
    const cachePath = cachePathFor(filePath)
    let useCache = false
    if (existsSync(cachePath)) {
      try {
        const cacheStat = statSync(cachePath)
        if (cacheStat.mtimeMs >= srcStat.mtimeMs) useCache = true
      } catch {}
    }

    if (!useCache) {
      const esbuild = await getEsbuild()
      // build (bukan transform) supaya import .ts LOKAL (mis. '../../lib/_panelHelper.ts',
      // './_shared.ts') ikut di-resolve & di-bundle ke output-nya. transform() cuma
      // compile 1 file doang dan ninggalin path import apa adanya — makanya sebelumnya
      // Node kebentur "Unknown file extension .ts" pas nemu import literal ke .ts.
      //
      // Import ke .js/.json (dan package luar) tetap di-external-in biar gak ke-bundle
      // berulang di tiap plugin. TAPI file cache hasil build ini ditaro di folder yang
      // BEDA dari source aslinya (.plugin-cache-v2/panel/5gb.mjs, padahal aslinya di
      // plugins/panel/5gb.ts yang importnya '../../lib/panel.js' relatif dari situ).
      // Kalau path relatif itu dibiarin APA ADANYA pas di-mark external, Node bakal
      // resolve-nya relatif dari lokasi CACHE, bukan lokasi SOURCE asli — salah folder,
      // makanya kemarin "Cannot find module .../database/owner.js". Makanya di sini
      // args.path (relatif) di-resolve ke absolute path dulu (pakai args.resolveDir
      // yang esbuild kasih otomatis = folder file yang lagi ngimport), baru itu yang
      // ditulis sebagai import path final — jadi bener2 fixed, gak peduli cache-nya
      // ditaro di kedalaman folder berapa pun.
      const result = await esbuild.build({
        entryPoints: [filePath],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'node',
        target: 'node18',
        packages: 'external',
        plugins: [{
          name: 'external-non-ts',
          setup(build) {
            build.onResolve({ filter: /\.(js|mjs|cjs|json)$/ }, args => ({
              path: pathToFileURL(resolve(args.resolveDir, args.path)).href,
              external: true
            }))
            build.onResolve({ filter: /^[^./]/ }, args => ({ path: args.path, external: true }))
          }
        }]
      })
      const code = result.outputFiles[0].text
      const cacheSubDir = dirname(cachePath)
      if (!existsSync(cacheSubDir)) mkdirSync(cacheSubDir, { recursive: true })
      writeFileSync(cachePath, code, 'utf8')
    }

    // Query param pakai mtime source, bukan Date.now(): file yang gak berubah bakal
    // hit cache import bawaan Node kalau di-reload berkali-kali dalam 1 proses yang
    // sama; file yang beneran berubah otomatis dapet URL baru (bypass cache).
    const mod = await import(`${pathToFileURL(cachePath).href}?v=${srcStat.mtimeMs}`)
    return mod
  } catch (e) {
    console.error(chalk.red(`[ ✦ PLUG ]`) + chalk.gray(` gagal load `) + chalk.yellow(filePath.split('/plugins/')[1] || filePath) + chalk.red(`: ${e.message}`))
    return null
  }
}

export function registerPlugin(mod, kategori, filePath) {
  if (!mod) return

  const defs = Array.isArray(mod.default) ? mod.default : [mod.default]

  for (const def of defs) {
    if (!def) continue

    if (def.onAllMessages) {
      const listenerRun = typeof def.runAll === 'function'
        ? def.runAll
        : (!def.command && typeof def.run === 'function' ? def.run : null)

      if (listenerRun) {
        allMessageRegistry.push({
          category: def.category || kategori,
          description: def.description || '',
          messageTypes: def.messageTypes || null,
          needsQuoted: def.needsQuoted || false,
          isGroup: def.isGroup || false,
          isPrivate: def.isPrivate || false,
          isOwner: def.isOwner || false,
          isPremium: def.isPremium || false,
          isAdmin: def.isAdmin || false,
          isBotAdmin: def.isBotAdmin || false,
          groupSecurityKey: def.groupSecurityKey || null,
          run: listenerRun,
          filePath
        })
      }

      if (!def.command) continue
    }

    if (!def.command) continue

    const cmd = def.command.toLowerCase()
    const aliases = (def.aliases || []).map(a => a.toLowerCase())

    const entry = {
      command: cmd,
      aliases,
      menuCommand: typeof def.menuCommand === 'string' ? def.menuCommand.toLowerCase() : cmd,
      menuVariants: Array.isArray(def.menuVariants) ? def.menuVariants.map(value => String(value).toLowerCase()) : [],
      description: def.description || '',
      emoji: def.emoji || '⬡',
      category: def.category || kategori,
      isOwner: def.isOwner || false,
      isPremium: def.isPremium || false,
      isGroup: def.isGroup || false,
      isPrivate: def.isPrivate || false,
      isAdmin: def.isAdmin || false,
      isBotAdmin: def.isBotAdmin || false,
      needsQuoted: def.needsQuoted || false,
      cooldown: def.cooldown || 0,
      hidden: def.hidden || false,
      requiresRpgEnabled: def.requiresRpgEnabled === true || (def.category || kategori) === 'rpg',
      ignoreFeatureBan: def.ignoreFeatureBan === true,
      groupSecurityKey: def.groupSecurityKey || null,
      run: def.run,
      filePath
    }

    pluginRegistry.set(cmd, entry)
    for (const a of aliases) pluginRegistry.set(a, entry)

    if (!entry.hidden) {
      const cat = entry.category
      if (!categoryRegistry.has(cat)) {
        const categoryMeta = CATEGORY_META[cat] || {}
        categoryRegistry.set(cat, {
          label: def.categoryLabel || categoryMeta.label || cat.toUpperCase(),
          emoji: def.categoryEmoji || categoryMeta.emoji || '🔌',
          isNew: !EXISTING_CATEGORIES.has(cat),
          commands: []
        })
      }
      const catData = categoryRegistry.get(cat)
      if (!catData.commands.find(c => c.command === cmd)) catData.commands.push(entry)
    }
  }
}

function pluginFileInfo(filePath) {
  const absolute = resolve(filePath)
  const root = `${PLUGINS_DIR}/`
  if (!absolute.startsWith(root) || !absolute.endsWith('.ts')) return null
  const relative = absolute.slice(root.length).replace(/\\/g, '/')
  const parts = relative.split('/').filter(Boolean)
  if (parts.length !== 2) return null
  return { absolute, kategori: parts[0], file: parts[1] }
}

function inspectPluginModule(mod, filePath) {
  const defs = Array.isArray(mod?.default) ? mod.default : [mod?.default]
  const usable = defs.filter(Boolean)
  if (!usable.length) return { ok: false, error: 'Module tidak memiliki default export PluginDef.' }

  const keys = new Set()
  for (const def of usable) {
    if (typeof def !== 'object' || typeof def.run !== 'function') return { ok: false, error: 'Setiap PluginDef wajib memiliki function run().' }
    if (def.onAllMessages && !def.command) continue
    if (typeof def.command !== 'string' || !def.command.trim()) return { ok: false, error: 'Plugin command wajib berupa string yang tidak kosong.' }
    const command = def.command.trim().toLowerCase()
    if (/\s/.test(command)) return { ok: false, error: `Command tidak boleh mengandung spasi: ${command}` }
    const aliases = def.aliases || []
    if (!Array.isArray(aliases) || aliases.some(alias => typeof alias !== 'string' || !alias.trim() || /\s/.test(alias.trim()))) {
      return { ok: false, error: `Aliases untuk ${command} harus berupa array string tanpa spasi.` }
    }
    for (const key of [command, ...aliases.map(alias => alias.trim().toLowerCase())]) {
      if (keys.has(key)) continue
      keys.add(key)
      const current = pluginRegistry.get(key)
      if (current && resolve(current.filePath) !== resolve(filePath)) {
        return { ok: false, error: `Command/alias ${key} sudah dipakai oleh plugin lain.` }
      }
    }
  }
  return { ok: true }
}

function removePluginRegistrations(filePath) {
  const absolute = resolve(filePath)
  for (const [key, value] of pluginRegistry) {
    if (resolve(value.filePath) === absolute) pluginRegistry.delete(key)
  }
  for (const [key, value] of categoryRegistry) {
    value.commands = value.commands.filter(command => resolve(command.filePath) !== absolute)
    if (value.commands.length === 0) categoryRegistry.delete(key)
  }
  for (let index = allMessageRegistry.length - 1; index >= 0; index--) {
    if (resolve(allMessageRegistry[index].filePath) === absolute) allMessageRegistry.splice(index, 1)
  }
}

function watchPluginFile(filePath) {
  const info = pluginFileInfo(filePath)
  if (!info || watchedPluginFiles.has(info.absolute)) return
  watchedPluginFiles.add(info.absolute)
  watchFile(info.absolute, { interval: 1500 }, async (curr, prev) => {
    if (curr.mtimeMs === prev.mtimeMs) return
    if (!existsSync(info.absolute)) {
      unloadPluginFile(info.absolute)
      return
    }
    console.log(chalk.cyan('[ ✦ PLUG ]') + chalk.yellow(` reload: ${info.kategori}/${info.file}`))
    const result = await reloadPluginFile(info.absolute)
    if (!result.ok) console.error(chalk.red(`[ ✦ PLUG ] reload gagal: ${info.kategori}/${info.file}`))
  })
}

export async function reloadPluginFile(filePath) {
  const info = pluginFileInfo(filePath)
  if (!info || !existsSync(info.absolute)) return { ok: false, error: 'Path plugin tidak valid atau file tidak ada.' }
  const mod = await loadPluginFile(info.absolute)
  if (!mod) return { ok: false, error: 'Plugin gagal di-import. Periksa syntax dan import.' }
  const inspected = inspectPluginModule(mod, info.absolute)
  if (!inspected.ok) return inspected
  removePluginRegistrations(info.absolute)
  registerPlugin(mod, info.kategori, info.absolute)
  watchPluginFile(info.absolute)
  return { ok: true, category: info.kategori, file: info.file }
}

export async function loadAndWatchPluginFile(filePath) {
  return reloadPluginFile(filePath)
}

export function unloadPluginFile(filePath) {
  const info = pluginFileInfo(filePath)
  if (!info) return false
  removePluginRegistrations(info.absolute)
  if (watchedPluginFiles.has(info.absolute)) {
    unwatchFile(info.absolute)
    watchedPluginFiles.delete(info.absolute)
  }
  return true
}

export async function loadAllPlugins() {
  pluginRegistry.clear()
  categoryRegistry.clear()
  allMessageRegistry.length = 0

  for (const filePath of watchedPluginFiles) unwatchFile(filePath)
  watchedPluginFiles.clear()

  if (!existsSync(PLUGINS_DIR)) return

  const kategoriDirs = readdirSync(PLUGINS_DIR).filter(f =>
    statSync(join(PLUGINS_DIR, f)).isDirectory()
  )

  const allFiles = []
  for (const kategori of kategoriDirs) {
    const katDir = join(PLUGINS_DIR, kategori)
    const files = readdirSync(katDir).filter(f => f.endsWith('.ts'))
    for (const file of files) allFiles.push({ kategori, filePath: join(katDir, file), file })
  }

  const total = allFiles.length
  let done = 0

  // Dulu di sini ada progress bar animasi pakai \r (carriage return) buat
  // nge-overwrite 1 baris berkali-kali. Di console Pterodactyl (apalagi versi
  // mobile), \r itu SERING gak di-handle bener — malah numpuk jadi puluhan baris
  // setengah-jadi pas di-scroll. Sekarang: cuma 1 baris log di awal, terus tiap
  // plugin yang GAGAL langsung ke-print SAAT ITU JUGA (lihat loadPluginFile di
  // atas — errornya udah console.error dari sana, real-time, gak nunggu batch).
  console.log(chalk.cyan('[ ✦ PLUG ] ') + chalk.gray(`Loading ${total} plugins...`))

  // Timeout per-file (bukan lagi bikin proses freeze — loadPluginFile sekarang pakai
  // esbuild API + cache disk, non-blocking) supaya satu plugin yang nyangkut tidak
  // menahan startup selamanya.
  const PLUGIN_LOAD_TIMEOUT_MS = 20_000
  const TIMEOUT_MARK = Symbol('timeout')
  const loadWithProgress = (filePath) => Promise.race([
    loadPluginFile(filePath),
    new Promise(resolve => {
      // PENTING: timer ini TIDAK boleh di-unref(). Kalau di-unref dan plugin yang
      // sedang di-load nyangkut di top-level await, Node bisa mendeteksi "tidak ada
      // lagi yang menahan event loop" dan langsung exit paksa (code 13: Unsettled
      // Top-Level Await) SEBELUM timer 20 detik ini sempat jalan menyelamatkan proses.
      setTimeout(() => resolve(TIMEOUT_MARK), PLUGIN_LOAD_TIMEOUT_MS)
    })
  ]).then(result => {
    done++
    return result
  })

  const rawResults = await Promise.all(allFiles.map(({ filePath }) => loadWithProgress(filePath)))

  const failedPlugins = []
  const timedOutPlugins = []
  const results = rawResults.map((r, i) => {
    if (r === TIMEOUT_MARK) {
      timedOutPlugins.push(`${allFiles[i].kategori}/${allFiles[i].file}`)
      return null
    }
    return r
  })

  for (let i = 0; i < allFiles.length; i++) {
    const { kategori, filePath, file } = allFiles[i]
    const mod = results[i]
    if (!mod) failedPlugins.push(`${kategori}/${file}`)
    else registerPlugin(mod, kategori, filePath)
    watchPluginFile(filePath)
  }

  console.log(chalk.cyan('[ ✦ PLUG ] ') + chalk.green(`total: ${chalk.bold(pluginRegistry.size)} commands, ${chalk.bold(categoryRegistry.size)} kategori`))
  if (timedOutPlugins.length > 0) {
    console.log(chalk.cyan('[ ✦ PLUG ] ') + chalk.red(`TIMEOUT >${PLUGIN_LOAD_TIMEOUT_MS / 1000}s (${timedOutPlugins.length}):`))
    for (const file of timedOutPlugins) console.log(chalk.red(`  ⏱ ${file}`))
  }
  const realFailed = failedPlugins.filter(f => !timedOutPlugins.includes(f))
  if (realFailed.length > 0) {
    console.log(chalk.cyan('[ ✦ PLUG ] ') + chalk.red(`GAGAL LOAD (${realFailed.length}):`))
    for (const file of realFailed) console.log(chalk.red(`  ✗ ${file}`))
  }
}

export async function runPlugin(cmd, ctx) {
  const def = pluginRegistry.get(cmd.toLowerCase())
  if (!def) return false

  const { sock, jid, sender, msg, isOwnerMsg, reply } = ctx

  if (!def.ignoreFeatureBan) {
    const featureName = def.command || cmd
    const globalBan = isFeatureBanned(featureName, '')
    const groupBan = !globalBan && ctx.isGroup?.(jid) ? isFeatureBanned(featureName, jid) : null
    const banned = globalBan || groupBan
    if (banned) {
      const scope = globalBan ? 'global' : 'grup ini'
      await reply(sock, jid, `> ⛔ fitur \`${ctx.prefix || '.'}${featureName}\` sedang diblokir (${scope}).`, msg)
      return true
    }
  }

  if (def.requiresRpgEnabled && !isRpgEnabled()) {
    await reply(sock, jid, '> 🎮 sistem RPG sedang dinonaktifkan oleh owner.', msg)
    return true
  }

  if (def.isPremium && !isOwnerMsg && !isPremium(sender)) {
    await reply(sock, jid, '> 💎 ᴛʜɪꜱ ꜰᴇᴀᴛᴜʀᴇ ɪꜱ ᴘʀᴇᴍɪᴜᴍ. ʜᴜʙᴜɴɢɪ ᴏᴡɴᴇʀ ᴜɴᴛᴜᴋ ᴀᴋꜱᴇꜱ.', msg)
    return true
  }

  if (def.isOwner && !isOwnerMsg) {
    await reply(sock, jid, ctx.msgText?.ownerOnly || '> ⬣ ʜᴀɴʏᴀ ᴏᴡɴᴇʀ.', msg)
    return true
  }
  if (def.isGroup && !ctx.isGroup?.(jid)) {
    await reply(sock, jid, ctx.msgText?.onlyGroup || '> ⬣ ʜᴀɴʏᴀ ᴅɪ ɢʀᴜᴘ.', msg)
    return true
  }
  if (def.isPrivate && ctx.isGroup?.(jid)) {
    await reply(sock, jid, '> ⬣ ʜᴀɴʏᴀ ᴅɪ ᴘᴄ.', msg)
    return true
  }
  if (def.needsQuoted && !ctx.quoted && !ctx.quotedMessageInfo) {
    await reply(sock, jid, '> ⬣ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴘʀᴏꜱᴇꜱ.', msg)
    return true
  }

  let runtimeCtx = ctx
  const needsGroupRole = (def.isAdmin || def.isBotAdmin) && ctx.isGroup?.(jid)

  if (needsGroupRole) {
    const groupInfo = typeof ctx.getGroupAdminInfo === 'function'
      ? await ctx.getGroupAdminInfo(jid, sender, msg)
      : null

    if (!groupInfo) {
      await reply(sock, jid, ctx.msgText?.failGroupData || '> ⬣ ɢᴀɢᴀʟ ᴍᴇᴍʙᴀᴄᴀ ᴅᴀᴛᴀ ɢʀᴜᴘ.', msg)
      return true
    }

    if (def.isAdmin && !groupInfo.isSenderAdmin && !isOwnerMsg) {
      await reply(sock, jid, ctx.msgText?.notAdmin || '> ⬣ ᴋʜᴜꜱᴜꜱ ᴀᴅᴍɪɴ ɢʀᴜᴘ.', msg)
      return true
    }

    if (def.isBotAdmin && !groupInfo.isBotAdmin) {
      await reply(sock, jid, ctx.msgText?.botNotAdmin || '> ⬣ ʙᴏᴛ ʜᴀʀᴜꜱ ᴍᴇɴᴊᴀᴅɪ ᴀᴅᴍɪɴ.', msg)
      return true
    }

    runtimeCtx = {
      ...ctx,
      groupMetadata: groupInfo.metadata,
      groupParticipants: groupInfo.participants,
      isSenderAdmin: groupInfo.isSenderAdmin,
      botIsAdmin: groupInfo.isBotAdmin,
      senderAliases: groupInfo.senderAliases,
      botAliases: groupInfo.botAliases
    }
  }

  try {
    await def.run(runtimeCtx)
  } catch (e) {
    reportCommandError(sock, { command: cmd, sender, jid, error: e })
    await reply(sock, jid, `> ⬣ *ERROR PLUGIN [${cmd}]*\n\`\`\`\n${String(e?.message || e).slice(0, 800)}\n\`\`\``, msg)
  }
  return true
}

export function detectMessageType(msg) {
  let realMsg = msg?.message
  if (!realMsg) return null
  if (realMsg.ephemeralMessage) realMsg = realMsg.ephemeralMessage.message
  if (realMsg.viewOnceMessage) realMsg = realMsg.viewOnceMessage.message
  if (realMsg.viewOnceMessageV2) realMsg = realMsg.viewOnceMessageV2.message
  if (realMsg.documentWithCaptionMessage) realMsg = realMsg.documentWithCaptionMessage.message
  if (!realMsg) return null
  const keys = Object.keys(realMsg).filter(k => k !== 'messageContextInfo')
  return keys[0] || null
}

export async function runAllMessagePlugins(ctx) {
  if (!allMessageRegistry.length) return

  const msgType = detectMessageType(ctx.msg)
  const hasQuoted = !!Object.values(ctx.msg?.message || {})
    .map(v => v?.contextInfo).find(c => c?.quotedMessage)

  for (const def of allMessageRegistry) {
    try {
      if (def.messageTypes && msgType && !def.messageTypes.includes(msgType)) continue
      if (def.messageTypes && !msgType) continue
      if (def.needsQuoted && !hasQuoted) continue
      if (def.isOwner && !ctx.isOwnerMsg) continue
      if (def.isPremium && !ctx.isOwnerMsg && !isPremium(ctx.sender)) continue
      if (def.isGroup && !ctx.isGroup?.(ctx.jid)) continue
      if (def.isPrivate && ctx.isGroup?.(ctx.jid)) continue
      if (def.groupSecurityKey && !isGroupSecurityEnabled(ctx.jid, def.groupSecurityKey)) continue

      let runtimeCtx = { ...ctx, messageType: msgType, hasQuoted }
      if ((def.isAdmin || def.isBotAdmin) && ctx.isGroup?.(ctx.jid)) {
        const groupInfo = typeof ctx.getGroupAdminInfo === 'function'
          ? await ctx.getGroupAdminInfo(ctx.jid, ctx.sender, ctx.msg)
          : null
        if (!groupInfo) continue
        if (def.isAdmin && !groupInfo.isSenderAdmin && !ctx.isOwnerMsg) continue
        if (def.isBotAdmin && !groupInfo.isBotAdmin) continue
        runtimeCtx = {
          ...runtimeCtx,
          groupMetadata: groupInfo.metadata,
          groupParticipants: groupInfo.participants,
          isSenderAdmin: groupInfo.isSenderAdmin,
          botIsAdmin: groupInfo.isBotAdmin,
          senderAliases: groupInfo.senderAliases,
          botAliases: groupInfo.botAliases
        }
      }

      await def.run(runtimeCtx)
    } catch (e) {
      console.error(chalk.red(`[ ✦ PLUG-ALL ] error di ${def.filePath}:`), e.message)
      reportCommandError(ctx.sock, { command: `listener:${def.command || def.filePath}`, sender: ctx.sender, jid: ctx.jid, error: e })
    }
  }
}

export function getRegisteredCommands() {
  const seen = new Set()
  const result = []
  for (const entry of pluginRegistry.values()) {
    if (seen.has(entry.command)) continue
    seen.add(entry.command)
    result.push({ command: entry.command, aliases: entry.aliases || [], category: entry.category, description: entry.description || '', emoji: entry.emoji || '⬡', hidden: !!entry.hidden, isPremium: !!entry.isPremium, isOwner: !!entry.isOwner })
  }
  return result.sort((a, b) => a.category.localeCompare(b.category) || a.command.localeCompare(b.command))
}

export function getPluginMenuText(prefix, kategori) {
  const cat = categoryRegistry.get(kategori)
  if (!cat || !cat.commands.length) return ''
  const lines = cat.commands.map(c => `│ ⬡ ${c.emoji} \`${prefix}${c.command}\``).join('\n')
  return `╭─[ ${cat.emoji} *${cat.label}-𝗠𝗘𝗡𝗨* ]\n${lines}\n╰─⬣\n\n`
}

export function getNewCategories() {
  const result = []
  for (const [key, val] of categoryRegistry) {
    if (val.isNew && val.commands.length > 0) {
      result.push({ key, ...val })
    }
  }
  return result
}

const HARDCODED_AI_CMDS = new Set([
  'ai', 'aimuslim', 'deepseek', 'scipaper', 'gita', 'naya', 'notegpt',
  'powerbrain', 'venice', 'wormgpt', 'jelaskan', 'p2c', 'convertlang',
  'magic', 'flux', 'cai', 'caistart', 'stopcai'
])

export function getExistingCategoryPlugins(kategori) {
  const cat = categoryRegistry.get(kategori)
  if (!cat || cat.isNew) return []
  if (kategori === 'ai') {
    return cat.commands.filter(c => !HARDCODED_AI_CMDS.has(c.command))
  }
  return cat.commands
}
