//---------------------[ PLUGIN: OWNER / ADDPLUGINS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { writeFileSync, existsSync, mkdirSync, unlinkSync } from 'fs'
import { join, resolve, dirname, basename } from 'path'
import { fileURLToPath } from 'url'
import { loadAndWatchPluginFile } from '../../src/elynnplug.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGINS_DIR = resolve(__dirname, '../../plugins')

function resolveTarget(rawPath: string) {
  const normalized = String(rawPath || '').trim().replace(/\\/g, '/')
  const parts = normalized.split('/').filter(Boolean)
  if (parts.length !== 2) return null
  const category = parts[0].toLowerCase()
  let file = parts[1]
  if (!/^[a-z0-9_-]+$/i.test(category)) return null
  if (!file.endsWith('.ts')) file += '.ts'
  if (basename(file) !== file || !/^[a-z0-9._-]+\.ts$/i.test(file)) return null
  const fullPath = resolve(join(PLUGINS_DIR, category, file))
  if (!fullPath.startsWith(`${PLUGINS_DIR}/`)) return null
  return { category, file, fullPath }
}

function parseInput(text: string) {
  const input = String(text || '').replace(/\r\n/g, '\n').trim()
  const fenceIndex = input.indexOf('```')
  const beforeFence = (fenceIndex >= 0 ? input.slice(0, fenceIndex) : input).trim()
  const targetPath = beforeFence.split(/\s+/)[0] || ''
  const match = input.match(/```(?:ts|typescript|js|javascript)?[ \t]*\n?([\s\S]*?)```/i)
  return { targetPath, code: match?.[1]?.replace(/^\n/, '').replace(/\s+$/, '') || '' }
}

const plugin: PluginDef = {
  command: 'addplugins',
  aliases: ['addplugin'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗯𝗮𝗵 𝗱𝗮𝗻 𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴 𝗺𝗲𝗺𝘂𝗮𝘁 𝗽𝗹𝘂𝗴𝗶𝗻 𝗯𝗮𝗿𝘂',
  emoji: '➕',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    await ctx.reactLoading?.()
    const parsed = parseInput(ctx.text)
    if (!parsed.targetPath) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴘᴀᴛʜ ʙᴇʟᴜᴍ ᴛᴇʀʙᴀᴄᴀ. ᴛᴜʟɪꜱ \`${ctx.prefix}addplugins kategori/file.ts\` ꜱᴇʙᴇʟᴜᴍ ᴄᴏᴅᴇ ʙʟᴏᴄᴋ.`, ctx.msg)
    if (!parsed.code) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴄᴏᴅᴇ ʙʟᴏᴄᴋ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴋᴏꜱᴏɴɢ. ɢᴜɴᴀᴋᴀɴ ᴘᴀɢᴀʀ ᴛɪɢᴀ ʙᴀᴄᴋᴛɪᴄᴋ.', ctx.msg)
    const target = resolveTarget(parsed.targetPath)
    if (!target) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴀᴛʜ ᴛɪᴅᴀᴋ ᴀᴍᴀɴ. ꜰᴏʀᴍᴀᴛ ᴡᴀᴊɪʙ `kategori/namafile.ts` ᴛᴀɴᴘᴀ `..` ᴀᴛᴀᴜ ꜱᴜʙꜰᴏʟᴅᴇʀ ᴛᴀᴍʙᴀʜᴀɴ.', ctx.msg)
    if (existsSync(target.fullPath)) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ \`${target.category}/${target.file}\` ꜱᴜᴅᴀʜ ᴀᴅᴀ. ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}updateplugins\`.`, ctx.msg)

    mkdirSync(dirname(target.fullPath), { recursive: true })
    try {
      writeFileSync(target.fullPath, `${parsed.code}\n`, 'utf8')
      const loaded = await loadAndWatchPluginFile(target.fullPath)
      if (!loaded.ok) {
        try { unlinkSync(target.fullPath) } catch {}
        return ctx.reply(ctx.sock, ctx.jid, `> ❌ ꜰɪʟᴇ ᴅɪʙᴀᴛᴀʟᴋᴀɴ ᴋᴀʀᴇɴᴀ ɢᴀɢᴀʟ ᴀᴜᴛᴏ-ʟᴏᴀᴅ.\n\`${loaded.error || 'ꜱʏɴᴛᴀx/ɪᴍᴘᴏʀᴛ ᴘʟᴜɢɪɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ'}\``, ctx.msg)
      }
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴘʟᴜɢɪɴ \`${target.category}/${target.file}\` ᴅɪʙᴜᴀᴛ, ᴅɪʀᴇɢɪꜱᴛʀᴀꜱɪ, ᴅᴀɴ ᴡᴀᴛᴄʜᴇʀ ᴛᴇʀᴘᴀꜱᴀɴɢ.`, ctx.msg)
    } catch (error: any) {
      try { if (existsSync(target.fullPath)) unlinkSync(target.fullPath) } catch {}
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴᴀᴍʙᴀʜ ᴘʟᴜɢɪɴ: \`${error?.message || error}\``, ctx.msg)
    }
    await ctx.reactDone?.()
  }
}
export default plugin
