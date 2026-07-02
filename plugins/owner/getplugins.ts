//---------------------[ PLUGIN: OWNER / GETPLUGINS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { readFileSync, existsSync, readdirSync, statSync } from 'fs'
import { join, resolve, dirname, basename } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PLUGINS_DIR = resolve(__dirname, '../../plugins')
function categories() { return readdirSync(PLUGINS_DIR, { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name).sort() }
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
  command: 'getplugins',
  aliases: ['getplugin', 'catplugins'],
  description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗱𝗮𝗳𝘁𝗮𝗿 𝗮𝘁𝗮𝘂 𝗶𝘀𝗶 𝗳𝗶𝗹𝗲 𝗽𝗹𝘂𝗴𝗶𝗻',
  emoji: '📄',
  category: 'owner',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const arg = ctx.text.trim()
    if (!arg) {
      const lines = categories().map(category => {
        const count = readdirSync(join(PLUGINS_DIR, category)).filter(f => f.endsWith('.ts')).length
        return `│ ⬡ *${category.toUpperCase()}* · ${count} file`
      })
      return ctx.reply(ctx.sock, ctx.jid, `╭─[ 📄 *ᴘʟᴜɢɪɴ* ]\n${lines.join('\n')}\n╰─⬣\n> ᴅᴇᴛᴀɪʟ: \`${ctx.prefix}getplugins group\``, ctx.msg)
    }
    if (!arg.includes('/') && categories().includes(arg.toLowerCase())) {
      const files = readdirSync(join(PLUGINS_DIR, arg.toLowerCase())).filter(f => f.endsWith('.ts')).sort()
      return ctx.reply(ctx.sock, ctx.jid, `*📁 ${arg.toUpperCase()}*\n${files.map(f => `• \`${arg.toLowerCase()}/${f}\``).join('\n') || '> ᴋᴏꜱᴏɴɢ'}`, ctx.msg)
    }
    const target = resolveTarget(arg)
    if (!target || !existsSync(target.fullPath)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴘᴀᴛʜ ᴛɪᴅᴀᴋ ᴀᴍᴀɴ.', ctx.msg)
    const size = statSync(target.fullPath).size
    if (size > 55_000) return ctx.sendDocument(ctx.sock, ctx.jid, readFileSync(target.fullPath), 'text/plain', target.file, `${target.category}/${target.file}`, ctx.msg)
    const content = readFileSync(target.fullPath, 'utf8')
    await ctx.reply(ctx.sock, ctx.jid, `*📄 ${target.category}/${target.file}*\n\n\`\`\`typescript\n${content}\n\`\`\``, ctx.msg)
  }
}
export default plugin
