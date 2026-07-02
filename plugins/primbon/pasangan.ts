//---------------------[ PLUGIN: PRIMBON / PASANGAN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function unwrapPayload(data: any) { return data?.result ?? data?.results ?? data?.data ?? data }
function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 6 || value == null) return value == null ? [`${prefix || 'hasil'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'hasil'}: ${String(value)}`]
  if (Array.isArray(value)) return value.flatMap((item, i) => typeof item === 'object' ? flatten(item, `${prefix || 'item'} ${i + 1}`, depth + 1) : [`${prefix || 'item'} ${i + 1}: ${String(item)}`])
  if (typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, depth + 1))
  return []
}

const plugin: PluginDef = {
  command: 'primbonpasangan',
  aliases: ['kecocokanpasangan', 'cocokpasangan'],
  description: '𝗸𝗲𝗰𝗼𝗰𝗼𝗸𝗮𝗻 𝗽𝗮𝘀𝗮𝗻𝗴𝗮𝗻 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗻𝗮𝗺𝗮',
  emoji: '💞',
  category: 'primbon',
  categoryLabel: '𝗣𝗥𝗜𝗠𝗕𝗢𝗡',
  categoryEmoji: '🔮',
  async run(ctx: PluginCtx) {
    const [nama1, nama2] = String(ctx.text || '').split('|').map((item: string) => item.trim())
    if (!nama1 || !nama2) {
      const btn = new Button(ctx.sock)
      btn.setTitle('💞 𝗸𝗲𝗰𝗼𝗰𝗼𝗸𝗮𝗻 𝗽𝗮𝘀𝗮𝗻𝗴𝗮𝗻')
      btn.setBody('ᴍᴀꜱᴜᴋᴋᴀɴ ᴅᴜᴀ ɴᴀᴍᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀɴᴅɪɴɢᴋᴀɴ.')
      btn.setFooter(`ꜰᴏʀᴍᴀᴛ: ${ctx.prefix}ᴘʀɪᴍʙᴏɴᴘᴀꜱᴀɴɢᴀɴ ɴᴀᴍᴀ 1 | ɴᴀᴍᴀ 2\nᴄᴏɴᴛᴏʜ: ${ctx.prefix}ᴘʀɪᴍʙᴏɴᴘᴀꜱᴀɴɢᴀɴ ʀᴇᴠᴀ | ʙᴜᴅɪ\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ.`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/primbon/pasangan`, { params: { nama1, nama2 }, timeout: 60000 })
      const raw = response.data
      if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')
      const details = flatten(unwrapPayload(raw)).map(line => `• ${line}`).join('\n').slice(0, 3800)
      const btn = new Button(ctx.sock)
      btn.setTitle('💞 𝗸𝗲𝗰𝗼𝗰𝗼𝗸𝗮𝗻 𝗽𝗮𝘀𝗮𝗻𝗴𝗮𝗻')
      btn.setBody(`*${nama1}* × *${nama2}*`)
      btn.setFooter(`${details}\n\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ ᴅᴀɴ ʙᴜᴋᴀɴ ᴜᴋᴜʀᴀɴ ᴏʙᴊᴇᴋᴛɪꜰ ᴋᴜᴀʟɪᴛᴀꜱ ʜᴜʙᴜɴɢᴀɴ.`)
      btn.addReply('↻ 𝗰𝗲𝗸 𝗹𝗮𝗴𝗶', `${ctx.prefix}primbonpasangan ${nama1} | ${nama2}`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴋᴇᴄᴏᴄᴏᴋᴀɴ ᴘᴀꜱᴀɴɢᴀɴ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
