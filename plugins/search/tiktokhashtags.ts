//---------------------[ PLUGIN: SEARCH / TIKTOKHASHTAGS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function unwrapPayload(data: any) { return data?.result ?? data?.results ?? data?.data ?? data }
function format(value: any): string {
  if (Array.isArray(value)) return value.map((item, i) => typeof item === 'object' ? `${i + 1}. ${Object.entries(item).map(([k, v]) => `${k}: ${String(v)}`).join(' • ')}` : `${i + 1}. ${String(item)}`).join('\n')
  if (value && typeof value === 'object') return Object.entries(value).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join('\n')
  return String(value ?? '-')
}

const plugin: PluginDef = {
  command: 'tiktokhashtags',
  aliases: ['tthashtags', 'hashtagtiktok'],
  description: '𝗰𝗮𝗿𝗶 𝗿𝗲𝗸𝗼𝗺𝗲𝗻𝗱𝗮𝘀𝗶 𝗱𝗮𝗻 𝗱𝗮𝘁𝗮 𝗵𝗮𝘀𝗵𝘁𝗮𝗴 𝗧𝗶𝗸𝗧𝗼𝗸',
  emoji: '#️⃣',
  category: 'search',
  async run(ctx: PluginCtx) {
    const query = String(ctx.text || '').trim().replace(/^#+/, '')
    if (!query) {
      const btn = new Button(ctx.sock)
      btn.setTitle('#️⃣ 𝘁𝗶𝗸𝘁𝗼𝗸 𝗵𝗮𝘀𝗵𝘁𝗮𝗴𝘀')
      btn.setBody('ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴀᴛᴀ ᴋᴜɴᴄɪ ʜᴀꜱʜᴛᴀɢ.')
      btn.setFooter(`ᴄᴏɴᴛᴏʜ: ${ctx.prefix}ᴛɪᴋᴛᴏᴋʜᴀꜱʜᴛᴀɢꜱ ꜱᴋɪɴᴄᴀʀᴇ\nɢᴜɴᴀᴋᴀɴ ᴋᴀᴛᴀ ɪɴᴛɪ ᴛᴀɴᴘᴀ ᴘᴇʀʟᴜ ᴍᴇɴᴜʟɪꜱ ᴛᴀɴᴅᴀ #.`)
      btn.addReply('⌂ 𝘀𝗲𝗮𝗿𝗰𝗵', `${ctx.prefix}searchmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/tools/tiktokhashtags`, { params: { hashtags: query }, timeout: 60000 })
      const raw = response.data
      if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')
      const result = unwrapPayload(raw)
      const details = format(result).slice(0, 3800)
      const btn = new Button(ctx.sock)
      btn.setTitle('#️⃣ 𝗵𝗮𝘀𝗵𝘁𝗮𝗴 𝘁𝗶𝗸𝘁𝗼𝗸')
      btn.setBody(`ʜᴀꜱɪʟ ᴜɴᴛᴜᴋ *#${query}*`)
      btn.setFooter(details)
      btn.addReply('↻ 𝗰𝗮𝗿𝗶 𝗹𝗮𝗴𝗶', `${ctx.prefix}tiktokhashtags ${query}`)
      btn.addReply('⌂ 𝘀𝗲𝗮𝗿𝗰𝗵', `${ctx.prefix}searchmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴛɪᴋᴛᴏᴋ ʜᴀꜱʜᴛᴀɢꜱ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
