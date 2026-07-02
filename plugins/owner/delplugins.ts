//---------------------[ PLUGIN: OWNER / DELPLUGINS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { unlinkSync, existsSync } from 'fs'
import { join, resolve, dirname, basename } from 'path'
import { fileURLToPath } from 'url'
import { unloadPluginFile } from '../../src/elynnplug.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGINS_DIR = resolve(__dirname, '../../plugins')
function resolveTarget(rawPath: string) {
  const normalized = String(rawPath || '').trim().replace(/\\/g, '/')
  const parts = normalized.split('/').filter(Boolean)
  if (parts.length !== 2) return null
  const category = parts[0].toLowerCase(); let file = parts[1]
  if (!/^[a-z0-9_-]+$/i.test(category)) return null
  if (!file.endsWith('.ts')) file += '.ts'
  if (basename(file) !== file || !/^[a-z0-9._-]+\.ts$/i.test(file)) return null
  const fullPath = resolve(join(PLUGINS_DIR, category, file))
  if (!fullPath.startsWith(`${PLUGINS_DIR}/`)) return null
  return { category, file, fullPath }
}

const plugin: PluginDef = {
  command: 'delplugins',
  aliases: ['delplugin', 'removeplugins'],
  description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗽𝗹𝘂𝗴𝗶𝗻 𝘀𝗲𝗸𝗮𝗹𝗶𝗴𝘂𝘀 𝗿𝗲𝗴𝗶𝘀𝘁𝗿𝘆 𝗱𝗮𝗻 𝘄𝗮𝘁𝗰𝗵𝗲𝗿',
  emoji: '🗑️',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const target = resolveTarget(ctx.text)
    if (!target || !existsSync(target.fullPath)) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ. ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}delplugins group/contoh.ts\``, ctx.msg)
    try {
      unlinkSync(target.fullPath)
      unloadPluginFile(target.fullPath)
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ \`${target.category}/${target.file}\` ᴅɪʜᴀᴘᴜꜱ ᴅᴀʀɪ ᴅɪꜱᴋ, ʀᴇɢɪꜱᴛʀʏ, ᴅᴀɴ ᴡᴀᴛᴄʜᴇʀ.`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ᴘʟᴜɢɪɴ: \`${error?.message || error}\``, ctx.msg)
    }
  }
}
export default plugin
