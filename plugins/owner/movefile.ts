//---------------------[ PLUGIN: OWNER / MOVEFILE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { existsSync, mkdirSync, renameSync, statSync } from 'fs'
import { resolve, relative, dirname } from 'path'
import { fileURLToPath } from 'url'
import { loadAndWatchPluginFile, unloadPluginFile } from '../../src/elynnplug.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const BLOCKED = new Set(['node_modules', '.git', 'session', 'sessions', 'auth', 'database', 'temp', 'tmp', 'backups'])

function safe(input: string) {
  const clean = String(input || '').trim().replace(/\\/g, '/').replace(/^\.\//, '')
  const abs = resolve(ROOT, clean)
  const rel = relative(ROOT, abs).replace(/\\/g, '/')
  if (!clean || abs === ROOT || !abs.startsWith(`${ROOT}/`) || rel.split('/').some(x => BLOCKED.has(x))) return null
  return { abs, rel }
}
function isPluginFile(rel: string) { return /^plugins\/[^/]+\/[^/]+\.ts$/i.test(rel) }

const plugin: PluginDef = {
  command: 'movefile',
  aliases: ['renamefile'],
  description: '𝗺𝗲𝗺𝗶𝗻𝗱𝗮𝗵 𝗮𝘁𝗮𝘂 𝗺𝗲𝗻𝗴𝗴𝗮𝗻𝘁𝗶 𝗻𝗮𝗺𝗮 𝗳𝗶𝗹𝗲 𝗽𝗿𝗼𝗷𝗲𝗰𝘁',
  emoji: '🚚',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const [fromRaw, toRaw] = ctx.text.split('|').map((x: string) => x.trim())
    const from = safe(fromRaw), to = safe(toRaw)
    if (!from || !to) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ꜰᴏʀᴍᴀᴛ: \`${ctx.prefix}movefile asal | tujuan\``, ctx.msg)
    if (!existsSync(from.abs) || !statSync(from.abs).isFile()) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴀꜱᴀʟ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', ctx.msg)
    if (existsSync(to.abs)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴀᴛʜ ᴛᴜᴊᴜᴀɴ ꜱᴜᴅᴀʜ ᴀᴅᴀ.', ctx.msg)
    if (isPluginFile(from.rel) !== isPluginFile(to.rel)) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴘʟᴜɢɪɴ ʜᴀɴʏᴀ ʙᴏʟᴇʜ ᴅɪᴘɪɴᴅᴀʜ ᴋᴇ ᴘᴀᴛʜ ᴘʟᴜɢɪɴ `.ts` ʟᴀɪɴ.', ctx.msg)
    }

    mkdirSync(dirname(to.abs), { recursive: true })
    const pluginMove = isPluginFile(from.rel)
    if (pluginMove) unloadPluginFile(from.abs)
    try {
      renameSync(from.abs, to.abs)
      if (pluginMove) {
        const loaded = await loadAndWatchPluginFile(to.abs)
        if (!loaded.ok) throw new Error(loaded.error || 'plugin gagal dimuat di lokasi baru')
      }
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ \`${from.rel}\` → \`${to.rel}\`${pluginMove ? ' ᴅᴀɴ ʀᴇɢɪꜱᴛʀʏ ʟᴀɴɢꜱᴜɴɢ ᴅɪᴘᴇʀʙᴀʀᴜɪ' : ''}.`, ctx.msg)
    } catch (error: any) {
      try { if (existsSync(to.abs) && !existsSync(from.abs)) renameSync(to.abs, from.abs) } catch {}
      if (pluginMove && existsSync(from.abs)) await loadAndWatchPluginFile(from.abs).catch(() => null)
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇᴍɪɴᴅᴀʜᴋᴀɴ ꜰɪʟᴇ: \`${error?.message || error}\``, ctx.msg)
    }
  }
}

export default plugin
