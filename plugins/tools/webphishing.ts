//---------------------[ PLUGIN: TOOLS / WEBPHISHING ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function unwrapPayload(data: any) {
  return data?.result ?? data?.results ?? data?.data ?? data
}

function flatten(value: any, prefix = '', depth = 0): string[] {
  if (depth > 5 || value == null) return value == null ? [`${prefix || 'value'}: -`] : []
  if (['string', 'number', 'boolean'].includes(typeof value)) return [`${prefix || 'value'}: ${String(value)}`]
  if (Array.isArray(value)) {
    if (!value.length) return [`${prefix || 'value'}: []`]
    return value.flatMap((item, index) => flatten(item, `${prefix || 'item'}[${index}]`, depth + 1))
  }
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, depth + 1))
  }
  return []
}

const plugin: PluginDef = {
  command: 'webphishing',
  aliases: ['phishingcheck', 'cekphishing'],
  description: '𝗰𝗲𝗸 𝗸𝗲𝗮𝗺𝗮𝗻𝗮𝗻 𝗨𝗥𝗟 𝗱𝗮𝗿𝗶 𝗶𝗻𝗱𝗶𝗸𝗮𝘀𝗶 𝗽𝗵𝗶𝘀𝗵𝗶𝗻𝗴 𝗱𝗮𝗻 𝗺𝗮𝗹𝘄𝗮𝗿𝗲',
  emoji: '🛡️',
  category: 'tools',
  async run(ctx: PluginCtx) {
    const target = String(ctx.text || '').trim()

    if (!/^https?:\/\//i.test(target)) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🛡️ *ᴡᴇʙ ᴘʜɪꜱʜɪɴɢ ᴄʜᴇᴄᴋ*\n\nᴍᴀꜱᴜᴋᴋᴀɴ ᴜʀʟ ʟᴇɴɢᴋᴀᴘ.\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}ᴡᴇʙᴘʜɪꜱʜɪɴɢ https://example.com*`,
        ctx.msg
      )
      return
    }

    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/tools/webphishing`, {
        params: { url: target },
        timeout: 60000
      })
      const raw = response.data
      if (raw?.status === false || raw?.success === false) throw new Error(raw?.message || raw?.error || 'API menolak permintaan')

      const result = unwrapPayload(raw)
      const isPhishing = Boolean(result?.is_phishing ?? result?.isPhishing)
      const harmful = Boolean(result?.sends_to_harmful_sites ?? result?.harmful ?? result?.is_malware)
      const status = isPhishing || harmful ? 'BERBAHAYA / PERLU WASPADA' : 'TIDAK TERDETEKSI BERBAHAYA'
      const details = flatten(result).map(line => `• ${line}`).join('\n').slice(0, 3000)

      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🛡️ *ʜᴀꜱɪʟ ᴡᴇʙ ᴘʜɪꜱʜɪɴɢ*\n\nꜱᴛᴀᴛᴜꜱ: *${status}*\nᴜʀʟ: ${target}\n\n${details}\n\nᴄᴀᴛᴀᴛᴀɴ: ʜᴀꜱɪʟ ᴀᴘɪ ᴀᴅᴀʟᴀʜ ɪɴᴅɪᴋᴀᴛᴏʀ ᴀᴡᴀʟ, ʙᴜᴋᴀɴ ᴊᴀᴍɪɴᴀɴ ᴋᴇᴀᴍᴀɴᴀɴ ᴍᴜᴛʟᴀᴋ.`,
        ctx.msg
      )
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴡᴇʙ ᴘʜɪꜱʜɪɴɢ ᴄʜᴇᴄᴋᴇʀ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
