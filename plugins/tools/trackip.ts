//---------------------[ PLUGIN: TOOLS / TRACKIP ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function unwrapPayload(data: any) {
  return data?.result ?? data?.results ?? data?.data ?? data
}

function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 5 || value == null) return value == null ? [`${prefix || 'value'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'value'}: ${String(value)}`]
  if (Array.isArray(value)) {
    return value.length
      ? value.flatMap((item, index) => flatten(item, `${prefix || 'item'}[${index}]`, depth + 1))
      : [`${prefix || 'value'}: []`]
  }
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, depth + 1))
  }
  return []
}

const plugin: PluginDef = {
  command: 'trackip',
  aliases: ['iptrack', 'iplookup'],
  description: '𝗹𝗶𝗵𝗮𝘁 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝘂𝗯𝗹𝗶𝗸 𝗜𝗣 𝗮𝘁𝗮𝘂 𝗱𝗼𝗺𝗮𝗶𝗻',
  emoji: '🌐',
  category: 'tools',
  async run(ctx: PluginCtx) {
    const target = String(ctx.text || '').trim().replace(/^https?:\/\//i, '').split('/')[0]

    if (!target) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🌐 *ᴛʀᴀᴄᴋ ɪᴘ*\n\nᴍᴀꜱᴜᴋᴋᴀɴ ᴀʟᴀᴍᴀᴛ ɪᴘ ᴀᴛᴀᴜ ᴅᴏᴍᴀɪɴ.\nᴄᴏɴᴛᴏʜ:\n• *${ctx.prefix}ᴛʀᴀᴄᴋɪᴘ 8.8.8.8*\n• *${ctx.prefix}ᴛʀᴀᴄᴋɪᴘ ᴇxᴀᴍᴘʟᴇ.ᴄᴏᴍ*`,
        ctx.msg
      )
      return
    }

    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/tools/trackip`, {
        params: { target },
        timeout: 60000
      })
      const raw = response.data
      if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')

      const result = unwrapPayload(raw)
      const headline = result?.ip || result?.query || result?.target || target
      const details = flatten(result).map(line => `• ${line}`).join('\n').slice(0, 3500)

      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🌐 *ʜᴀꜱɪʟ ᴛʀᴀᴄᴋ ɪᴘ*\n\nᴛᴀʀɢᴇᴛ: *${headline}*\n\n${details}\n\nᴄᴀᴛᴀᴛᴀɴ: ɢᴇᴏʟᴏᴋᴀꜱɪ ɪᴘ ᴀᴅᴀʟᴀʜ ᴇꜱᴛɪᴍᴀꜱɪ ᴊᴀʀɪɴɢᴀɴ/ɪꜱᴘ, ʙᴜᴋᴀɴ ʟᴏᴋᴀꜱɪ ꜰɪꜱɪᴋ ᴘʀᴇꜱɪꜱɪ.`,
        ctx.msg
      )
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴛʀᴀᴄᴋ ɪᴘ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
