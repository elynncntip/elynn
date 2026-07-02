//---------------------[ PLUGIN: PRIMBON / REJEKIHOKI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function unwrapPayload(data: any) { return data?.result ?? data?.results ?? data?.data ?? data }
function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 6 || value == null) return value == null ? [`${prefix || 'hasil'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'hasil'}: ${String(value)}`]
  if (Array.isArray(value)) return value.length ? value.flatMap((item, index) => typeof item === 'object' && item !== null ? flatten(item, `${prefix || 'item'} ${index + 1}`, depth + 1) : [`${prefix || 'item'} ${index + 1}: ${String(item)}`]) : [`${prefix || 'hasil'}: []`]
  if (typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, depth + 1))
  return []
}
function parseDate(text: string) {
  const match = String(text || '').trim().match(/^(\d{1,2})[\s/\-.](\d{1,2})[\s/\-.](\d{4})$/)
  if (!match) return null
  const tanggal = Number(match[1]), bulan = Number(match[2]), tahun = Number(match[3])
  const date = new Date(Date.UTC(tahun, bulan - 1, tanggal))
  if (date.getUTCFullYear() !== tahun || date.getUTCMonth() !== bulan - 1 || date.getUTCDate() !== tanggal) return null
  return { tanggal, bulan, tahun }
}
async function callPrimbon(ctx: PluginCtx, endpoint: string, params: Record<string, any>) {
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const response = await ctx.axios.get(`${base}${endpoint}`, { params, timeout: 60000 })
  const raw = response.data
  if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')
  return unwrapPayload(raw)
}


const plugin: PluginDef = {
  command: 'rejekihoki',
  aliases: ['hokiweton', 'rejekiweton'],
  description: '𝗿𝗲𝗷𝗲𝗸𝗶 𝗱𝗮𝗻 𝗵𝗼𝗸𝗶 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝘄𝗲𝘁𝗼𝗻.',
  emoji: '🍀',
  category: 'primbon',
  categoryLabel: '𝗣𝗥𝗜𝗠𝗕𝗢𝗡',
  categoryEmoji: '🔮',
  async run(ctx: PluginCtx) {
    const birth = parseDate(ctx.text)
    if (!birth) {
      const btn = new Button(ctx.sock)
      btn.setTitle('🍀 𝗥𝗘𝗝𝗘𝗞𝗜 / 𝗛𝗢𝗞𝗜 𝗪𝗘𝗧𝗢𝗡')
      btn.setBody('ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴀɴɢɢᴀʟ ʟᴀʜɪʀ ʏᴀɴɢ ᴠᴀʟɪᴅ.')
      btn.setFooter(`ꜰᴏʀᴍᴀᴛ: ᴅᴅ-ᴍᴍ-ʏʏʏʏ\nᴄᴏɴᴛᴏʜ: ${ctx.prefix}ʀᴇᴊᴇᴋɪʜᴏᴋɪ 17-08-2000\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ, ʙᴜᴋᴀɴ ᴋᴇᴘᴀꜱᴛɪᴀɴ ɪʟᴍɪᴀʜ.`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    await ctx.reactLoading()
    try {
      const result = await callPrimbon(ctx, '/primbon/rejekihoki-weton', birth)
      const details = flatten(result).map(line => `• ${line}`).join('\n').slice(0, 3800)
      const dateLabel = `${String(birth.tanggal).padStart(2, '0')}-${String(birth.bulan).padStart(2, '0')}-${birth.tahun}`
      const btn = new Button(ctx.sock)
      btn.setTitle('🍀 𝗥𝗘𝗝𝗘𝗞𝗜 / 𝗛𝗢𝗞𝗜 𝗪𝗘𝗧𝗢𝗡')
      btn.setBody(`ᴛᴀɴɢɢᴀʟ ʟᴀʜɪʀ: *${dateLabel}*`)
      btn.setFooter(`${details}\n\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ, ʙᴜᴋᴀɴ ᴋᴇᴘᴀꜱᴛɪᴀɴ ɪʟᴍɪᴀʜ.`)
      btn.addReply('↻ 𝗰𝗲𝗸 𝗹𝗮𝗴𝗶', `${ctx.prefix}rejekihoki ${dateLabel}`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ʀᴇᴊᴇᴋɪ / ʜᴏᴋɪ ᴡᴇᴛᴏɴ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
