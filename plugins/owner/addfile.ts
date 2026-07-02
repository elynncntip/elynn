//---------------------[ PLUGIN: OWNER / ADDFILE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'fs'
import { resolve, relative, dirname } from 'path'
import { fileURLToPath } from 'url'
import { loadAndWatchPluginFile } from '../../src/elynnplug.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const BLOCKED = new Set(['node_modules', '.git', 'session', 'sessions', 'auth', 'database/data', 'temp', 'tmp', 'backups'])
function safe(input: string) {
  const clean = String(input || '').trim().replace(/\\/g, '/').replace(/^\.\//, '')
  if (!clean) return null
  const abs = resolve(ROOT, clean), rel = relative(ROOT, abs).replace(/\\/g, '/')
  if (abs !== ROOT && !abs.startsWith(`${ROOT}/`)) return null
  if (rel.split('/').some((x, i, a) => BLOCKED.has(x) || BLOCKED.has(a.slice(0, i + 1).join('/')))) return null
  return { abs, rel }
}
function parse(text: string) {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  const first = normalized.split('\n')[0]?.trim() || ''
  const block = normalized.match(/```(?:[\w+-]+)?\n?([\s\S]*?)```\s*$/)
  return { path: first, content: block ? block[1].replace(/^\n/, '') : normalized.slice(first.length).replace(/^\s*\n/, '') }
}
function isPluginFile(rel: string) { return /^plugins\/[^/]+\/[^/]+\.ts$/i.test(rel) }

const plugin: PluginDef = {
  command: 'addfile', aliases: ['createfile'], description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗳𝗶𝗹𝗲 𝗯𝗮𝗿𝘂 𝗱𝗶 𝗱𝗮𝗹𝗮𝗺 𝗽𝗿𝗼𝗷𝗲𝗰𝘁', emoji: '📄', category: 'owner', isOwner: true,
  async run(ctx: PluginCtx) {
    const parsed = parse(ctx.text), target = safe(parsed.path)
    if (!target) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ꜰᴏʀᴍᴀᴛ: \`${ctx.prefix}addfile path/file.ext\` ʟᴀʟᴜ ᴄᴏᴅᴇ ʙʟᴏᴄᴋ.`, ctx.msg)
    if (existsSync(target.abs)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ꜱᴜᴅᴀʜ ᴀᴅᴀ; ɢᴜɴᴀᴋᴀɴ ᴜᴘᴅᴀᴛᴇᴘʟᴜɢɪɴꜱ ᴀᴛᴀᴜ ꜰɪᴛᴜʀ ᴇᴅɪᴛ ʏᴀɴɢ ꜱᴇꜱᴜᴀɪ.', ctx.msg)
    if (!parsed.content) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɪꜱɪ ꜰɪʟᴇ ᴋᴏꜱᴏɴɢ.', ctx.msg)
    if (Buffer.byteLength(parsed.content) > 200 * 1024) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɪꜱɪ ꜰɪʟᴇ ᴍᴇʟᴇʙɪʜɪ 200 ᴋʙ.', ctx.msg)
    mkdirSync(dirname(target.abs), { recursive: true })
    try {
      writeFileSync(target.abs, parsed.content)
      if (isPluginFile(target.rel)) {
        const loaded = await loadAndWatchPluginFile(target.abs)
        if (!loaded.ok) throw new Error(loaded.error || 'plugin gagal dimuat')
      }
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ ꜰɪʟᴇ ᴅɪʙᴜᴀᴛ: \`${target.rel}\`${isPluginFile(target.rel) ? ' ᴅᴀɴ ᴘʟᴜɢɪɴ ʟᴀɴɢꜱᴜɴɢ ᴀᴋᴛɪꜰ' : ''}.`, ctx.msg)
    } catch (error: any) {
      try { unlinkSync(target.abs) } catch {}
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ꜰɪʟᴇ ᴅɪʙᴀᴛᴀʟᴋᴀɴ: \`${error?.message || error}\``, ctx.msg)
    }
  }
}
export default plugin
