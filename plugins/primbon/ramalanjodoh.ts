//---------------------[ PLUGIN: PRIMBON / RAMALANJODOH ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function unwrapPayload(data: any) { return data?.result ?? data?.results ?? data?.data ?? data }
function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 6 || value == null) return value == null ? [`${prefix || 'hasil'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'hasil'}: ${String(value)}`]
  if (Array.isArray(value)) return value.flatMap((item, i) => typeof item === 'object' && item !== null ? flatten(item, `${prefix || 'item'} ${i + 1}`, depth + 1) : [`${prefix || 'item'} ${i + 1}: ${String(item)}`])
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

const plugin: PluginDef = {
  command: 'ramalanjodoh',
  aliases: ['jodohjawa'],
  description: '𝗿𝗮𝗺𝗮𝗹𝗮𝗻 𝗷𝗼𝗱𝗼𝗵 𝗝𝗮𝘄𝗮 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗻𝗮𝗺𝗮 𝗱𝗮𝗻 𝘁𝗮𝗻𝗴𝗴𝗮𝗹 𝗹𝗮𝗵𝗶𝗿',
  emoji: '💍',
  category: 'primbon',
  categoryLabel: '𝗣𝗥𝗜𝗠𝗕𝗢𝗡',
  categoryEmoji: '🔮',
  async run(ctx: PluginCtx) {
    const parts = String(ctx.text || '').split('|').map((item: string) => item.trim())
    const nama1 = parts[0], lahir1 = parseDate(parts[1] || ''), nama2 = parts[2], lahir2 = parseDate(parts[3] || '')
    if (!nama1 || !lahir1 || !nama2 || !lahir2) {
      const btn = new Button(ctx.sock)
      btn.setTitle('💍 𝗿𝗮𝗺𝗮𝗹𝗮𝗻 𝗷𝗼𝗱𝗼𝗵 𝗷𝗮𝘄𝗮')
      btn.setBody('ᴍᴀꜱᴜᴋᴋᴀɴ ᴅᴜᴀ ɴᴀᴍᴀ ᴅᴀɴ ᴛᴀɴɢɢᴀʟ ʟᴀʜɪʀ ʏᴀɴɢ ᴠᴀʟɪᴅ.')
      btn.setFooter(`ꜰᴏʀᴍᴀᴛ:\n${ctx.prefix}ʀᴀᴍᴀʟᴀɴᴊᴏᴅᴏʜ ɴᴀᴍᴀ 1 | ᴅᴅ-ᴍᴍ-ʏʏʏʏ | ɴᴀᴍᴀ 2 | ᴅᴅ-ᴍᴍ-ʏʏʏʏ\nꜱᴇᴍᴜᴀ ᴘᴏɪɴ ᴘᴀᴅᴀ ᴀʀʀᴀʏ ʜᴀꜱɪʟ_ʀᴀᴍᴀʟᴀɴ ᴀᴋᴀɴ ᴅɪᴛᴀᴍᴘɪʟᴋᴀɴ.`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const params = { nama1, tanggal1: lahir1.tanggal, bulan1: lahir1.bulan, tahun1: lahir1.tahun, nama2, tanggal2: lahir2.tanggal, bulan2: lahir2.bulan, tahun2: lahir2.tahun }
      const response = await ctx.axios.get(`${base}/primbon/ramalanjodoh`, { params, timeout: 60000 })
      const raw = response.data
      if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')
      const result = unwrapPayload(raw)
      const ramalan = result?.hasil_ramalan
      const main = { ...result }
      if (main && typeof main === 'object') delete main.hasil_ramalan
      const lines = flatten(main).map(line => `• ${line}`)
      if (Array.isArray(ramalan)) {
        lines.push('', 'HASIL RAMALAN:')
        ramalan.forEach((item: any, index: number) => {
          if (typeof item === 'string') lines.push(`${index + 1}. ${item}`)
          else lines.push(`${index + 1}. ${Object.entries(item || {}).map(([key, value]) => `${key}: ${String(value)}`).join(' • ')}`)
        })
      } else if (ramalan != null) {
        lines.push('', `HASIL RAMALAN: ${String(ramalan)}`)
      }
      const btn = new Button(ctx.sock)
      btn.setTitle('💍 𝗿𝗮𝗺𝗮𝗹𝗮𝗻 𝗷𝗼𝗱𝗼𝗵 𝗷𝗮𝘄𝗮')
      btn.setBody(`*${nama1}* × *${nama2}*`)
      btn.setFooter(`${lines.join('\n').slice(0, 4200)}\n\nʜᴀꜱɪʟ ᴘʀɪᴍʙᴏɴ ʙᴇʀꜱɪꜰᴀᴛ ᴛʀᴀᴅɪꜱɪ/ʜɪʙᴜʀᴀɴ ᴅᴀɴ ʙᴜᴋᴀɴ ᴋᴇᴘᴀꜱᴛɪᴀɴ ʜᴜʙᴜɴɢᴀɴ.`)
      btn.addReply('⌂ 𝗽𝗿𝗶𝗺𝗯𝗼𝗻', `${ctx.prefix}primbonmenu`)
      await btn.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ʀᴀᴍᴀʟᴀɴ ᴊᴏᴅᴏʜ ᴊᴀᴡᴀ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
