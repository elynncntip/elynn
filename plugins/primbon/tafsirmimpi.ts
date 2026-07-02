//---------------------[ PLUGIN: PRIMBON / TAFSIRMIMPI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function unwrapPayload(data: any) { return data?.result ?? data?.results ?? data?.data ?? data }
function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 6 || value == null) return value == null ? [`${prefix || 'hasil'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'hasil'}: ${String(value)}`]
  if (Array.isArray(value)) {
    if (!value.length) return [`${prefix || 'hasil'}: []`]
    return value.flatMap((item, index) => {
      if (typeof item === 'object' && item !== null) return flatten(item, `${prefix || 'item'} ${index + 1}`, depth + 1)
      return [`${prefix || 'item'} ${index + 1}: ${String(item)}`]
    })
  }
  if (typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, depth + 1))
  return []
}
async function callPrimbon(ctx: PluginCtx, endpoint: string, params: Record<string, any>) {
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const response = await ctx.axios.get(`${base}${endpoint}`, { params, timeout: 60000 })
  const raw = response.data
  if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')
  return unwrapPayload(raw)
}


const plugin: PluginDef = {
  command: 'tafsirmimpi',
  aliases: ['artimimpi'],
  description: '𝗺𝗮𝘀𝘂𝗸𝗸𝗮𝗻 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝗺𝗶𝗺𝗽𝗶.',
  emoji: '🌙',
  category: 'primbon',
  categoryLabel: '𝗣𝗥𝗜𝗠𝗕𝗢𝗡',
  categoryEmoji: '🔮',
  async run(ctx: PluginCtx) {
    const input = String(ctx.text || '').trim()
    if (!input) {
      const btn = new Button(ctx.sock)
      btn.setTitle('🌙 𝗧𝗔𝗙𝗦𝗜𝗥 𝗠𝗜𝗠𝗣𝗜')
      btn.setBody('ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴀᴛᴀ ᴋᴜɴᴄɪ ᴍɪᴍᴘɪ.')
      btn.setFooter(`ᴄᴏɴᴛᴏʜ: ${ctx.prefix}ᴛᴀꜰꜱɪʀᴍɪᴍᴘɪ ᴜʟᴀʀ\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ ᴅᴀɴ ʙᴜᴋᴀɴ ᴋᴇᴘᴀꜱᴛɪᴀɴ ɪʟᴍɪᴀʜ.`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    await ctx.reactLoading()
    try {
      const result = await callPrimbon(ctx, '/primbon/tafsirmimpi', { mimpi: input })
      const details = flatten(result).map(line => `• ${line}`).join('\n').slice(0, 3800)
      const btn = new Button(ctx.sock)
      btn.setTitle('🌙 𝗧𝗔𝗙𝗦𝗜𝗥 𝗠𝗜𝗠𝗣𝗜')
      btn.setBody(`ʜᴀꜱɪʟ ᴜɴᴛᴜᴋ *${input}*`)
      btn.setFooter(`${details}\n\nᴄᴀᴛᴀᴛᴀɴ: ʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ᴍᴇʀᴜᴘᴀᴋᴀɴ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ, ʙᴜᴋᴀɴ ᴘʀᴇᴅɪᴋꜱɪ ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴅɪᴘᴀꜱᴛɪᴋᴀɴ.`)
      btn.addReply('↻ 𝗰𝗲𝗸 𝗹𝗮𝗴𝗶', `${ctx.prefix}tafsirmimpi ${input.slice(0, 120)}`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴛᴀꜰꜱɪʀ ᴍɪᴍᴘɪ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
