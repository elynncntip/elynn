//---------------------[ PLUGIN: OWNER / UPDATEPLUGINS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join, resolve, dirname, basename } from 'path'
import { fileURLToPath } from 'url'
import { reloadPluginFile } from '../../src/elynnplug.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGINS_DIR = resolve(__dirname, '../../plugins')

function resolveTarget(rawPath: string) {
  const normalized = String(rawPath || '').trim().replace(/\\/g, '/')
  const parts = normalized.split('/').filter(Boolean)

  if (parts.length !== 2) {
    return null
  }

  const category = parts[0].toLowerCase()
  let file = parts[1]

  if (!/^[a-z0-9_-]+$/i.test(category)) {
    return null
  }

  if (!file.endsWith('.ts')) {
    file += '.ts'
  }

  if (basename(file) !== file || !/^[a-z0-9._-]+\.ts$/i.test(file)) {
    return null
  }

  const fullPath = resolve(join(PLUGINS_DIR, category, file))

  if (!fullPath.startsWith(`${PLUGINS_DIR}/`)) {
    return null
  }

  return { category, file, fullPath }
}

function parseInput(text: string, quotedText: string) {
  const textClean = String(text || '').replace(/\r\n/g, '\n').trim()
  const fenceIndex = textClean.indexOf('```')
  const beforeFence = (fenceIndex >= 0 ? textClean.slice(0, fenceIndex) : textClean).trim()
  const targetPath = beforeFence.split(/\s+/)[0] || ''

  let code = ''
  const matchText = textClean.match(/```(?:ts|typescript|js|javascript)?[ \t]*\n?([\s\S]*?)```/i)

  if (matchText) {
    code = matchText[1].trim()
  } else {
    const quotedClean = String(quotedText || '').replace(/\r\n/g, '\n').trim()
    if (quotedClean) {
      const matchQuoted = quotedClean.match(/```(?:ts|typescript|js|javascript)?[ \t]*\n?([\s\S]*?)```/i)
      if (matchQuoted) {
        code = matchQuoted[1].trim()
      } else {
        code = quotedClean
      }
    }
  }

  return { targetPath, code }
}

const plugin: PluginDef = {
  command: 'updateplugins',
  aliases: ['updateplugin', 'editplugins'],
  description: '𝗺𝗲𝗻𝗴𝗴𝗮𝗻𝘁𝗶 𝗶𝘀𝗶 𝗽𝗹𝘂𝗴𝗶𝗻 𝗱𝗲𝗻𝗴𝗮𝗻 𝗿𝗼𝗹𝗹𝗯𝗮𝗰𝗸 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀',
  emoji: '♻️',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    await ctx.reactLoading?.()

    const quotedMsg = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const quotedText = quotedMsg?.conversation || quotedMsg?.extendedTextMessage?.text || ''

    const parsed = parseInput(ctx.text, quotedText)

    if (!parsed.targetPath) {
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴘᴀᴛʜ ʙᴇʟᴜᴍ ᴛᴇʀʙᴀᴄᴀ. ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}updateplugins group/contoh.ts\`.`, ctx.msg)
    }

    if (!parsed.code) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴄᴏᴅᴇ ʙʟᴏᴄᴋ ʙᴀʀᴜ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴋᴏꜱᴏɴɢ.', ctx.msg)
    }

    const target = resolveTarget(parsed.targetPath)

    if (!target || !existsSync(target.fullPath)) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴘᴀᴛʜ ᴛɪᴅᴀᴋ ᴀᴍᴀɴ.', ctx.msg)
    }

    const previous = readFileSync(target.fullPath, 'utf8')

    try {
      writeFileSync(target.fullPath, `${parsed.code}\n`, 'utf8')
      const loaded = await reloadPluginFile(target.fullPath)

      if (!loaded.ok) {
        writeFileSync(target.fullPath, previous, 'utf8')
        await reloadPluginFile(target.fullPath)
        return ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴜᴘᴅᴀᴛᴇ ɢᴀɢᴀʟ ᴅɪᴍᴜᴀᴛ ᴅᴀɴ ᴏᴛᴏᴍᴀᴛɪꜱ ᴅɪ-ʀᴏʟʟʙᴀᴄᴋ.\n\`${loaded.error || 'ꜱʏɴᴛᴀx/ɪᴍᴘᴏʀᴛ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ'}\``, ctx.msg)
      }

      await ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴘʟᴜɢɪɴ \`${target.category}/${target.file}\` ᴅɪᴘᴇʀʙᴀʀᴜɪ ᴅᴀɴ ʀᴇɢɪꜱᴛʀʏ ᴀᴋᴛɪꜰ ᴅɪɢᴀɴᴛɪ ᴛᴀɴᴘᴀ ʀᴇꜱᴛᴀʀᴛ.`, ctx.msg)
    } catch (error: any) {
      try {
        writeFileSync(target.fullPath, previous, 'utf8')
        await reloadPluginFile(target.fullPath)
      } catch {}

      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴜᴘᴅᴀᴛᴇ ɢᴀɢᴀʟ ᴅᴀɴ ᴅɪᴄᴏʙᴀ ʀᴏʟʟʙᴀᴄᴋ: \`${error?.message || error}\``, ctx.msg)
    }

    await ctx.reactDone?.()
  }
}

export default plugin
