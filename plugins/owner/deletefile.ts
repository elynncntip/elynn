//---------------------[ PLUGIN: OWNER / DELETEFILE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { existsSync, statSync, unlinkSync } from 'fs'
import { resolve, relative, dirname } from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'
import { unloadPluginFile } from '../../src/elynnplug.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const BLOCKED = new Set(['node_modules', '.git', 'session', 'sessions', 'auth', 'database', 'temp', 'tmp', 'backups', 'package.json', 'elynn.js', 'index.js', 'settings'])
type Pending = { path: string; rel: string; owner: string; expires: number }
const pending: Map<string, Pending> = globalThis.__deleteFilePending || new Map()
globalThis.__deleteFilePending = pending

function safe(input: string) {
  const clean = String(input || '').trim().replace(/\\/g, '/').replace(/^\.\//, '')
  const abs = resolve(ROOT, clean), rel = relative(ROOT, abs).replace(/\\/g, '/')
  if (!clean || abs === ROOT || !abs.startsWith(`${ROOT}/`) || rel.split('/').some(x => BLOCKED.has(x)) || BLOCKED.has(rel)) return null
  return { abs, rel }
}
function isPluginFile(rel: string) { return /^plugins\/[^/]+\/[^/]+\.ts$/i.test(rel) }

const plugin: PluginDef = {
  command: 'deletefile',
  aliases: ['delfile'],
  description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗳𝗶𝗹𝗲 𝗽𝗿𝗼𝗷𝗲𝗰𝘁 𝗱𝗲𝗻𝗴𝗮𝗻 𝗸𝗼𝗻𝗳𝗶𝗿𝗺𝗮𝘀𝗶',
  emoji: '🗑️',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const owner = await ctx.normalizeLid(ctx.sender)
    const action = String(ctx.args[0] || '').toLowerCase()
    const token = String(ctx.args[1] || '')
    if (action === 'confirm') {
      const item = pending.get(token)
      if (!item || item.expires < Date.now() || item.owner !== owner) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ ᴀᴛᴀᴜ ʙᴜᴋᴀɴ ᴍɪʟɪᴋᴍᴜ.', ctx.msg)
      pending.delete(token)
      if (!existsSync(item.path)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ꜱᴜᴅᴀʜ ᴛɪᴅᴀᴋ ᴀᴅᴀ.', ctx.msg)
      if (isPluginFile(item.rel)) unloadPluginFile(item.path)
      unlinkSync(item.path)
      return ctx.reply(ctx.sock, ctx.jid, `> ✅ ꜰɪʟᴇ ᴅɪʜᴀᴘᴜꜱ: \`${item.rel}\`${isPluginFile(item.rel) ? ' ᴅᴀɴ ʀᴇɢɪꜱᴛʀʏ ᴅɪʙᴇʀꜱɪʜᴋᴀɴ' : ''}.`, ctx.msg)
    }
    if (action === 'cancel') {
      const item = pending.get(token)
      if (item?.owner === owner) pending.delete(token)
      return ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴘᴇɴɢʜᴀᴘᴜꜱᴀɴ ᴅɪʙᴀᴛᴀʟᴋᴀɴ.', ctx.msg)
    }

    const target = safe(ctx.text)
    if (!target || !existsSync(target.abs) || !statSync(target.abs).isFile()) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴅɪʟɪɴᴅᴜɴɢɪ.', ctx.msg)
    const id = randomUUID().slice(0, 8)
    pending.set(id, { path: target.abs, rel: target.rel, owner, expires: Date.now() + 5 * 60_000 })
    const btn = new Button(ctx.sock)
    btn.setTitle('⚠️ 𝗛𝗔𝗣𝗨𝗦 𝗙𝗜𝗟𝗘')
      .setBody(`ꜰɪʟᴇ: \`${target.rel}\`\nᴀᴋꜱɪ ɪɴɪ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴅɪʙᴀᴛᴀʟᴋᴀɴ ꜱᴇᴛᴇʟᴀʜ ᴅɪᴋᴏɴꜰɪʀᴍᴀꜱɪ.`)
      .setFooter('ᴋᴏɴꜰɪʀᴍᴀꜱɪ ʙᴇʀʟᴀᴋᴜ 5 ᴍᴇɴɪᴛ')
      .addReply('🗑️ 𝗛𝗮𝗽𝘂𝘀', `${ctx.prefix}deletefile confirm ${id}`)
      .addReply('❌ 𝗕𝗮𝘁𝗮𝗹', `${ctx.prefix}deletefile cancel ${id}`)
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

export default plugin
