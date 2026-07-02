//---------------------[ PLUGIN: BIZSTORE / CEK TOPUP ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function money(value: unknown) {
  const number = Number(value || 0)
  return Number.isFinite(number) ? `Rp ${number.toLocaleString('id-ID')}` : '-'
}

const plugin: PluginDef = {
  command: 'cektopup',
  aliases: ['topupcheck', 'cekqris'],
  description: '𝗺𝗲𝗺𝗲𝗿𝗶𝗸𝘀𝗮 𝘀𝘁𝗮𝘁𝘂𝘀 𝗶𝗻𝘃𝗼𝗶𝗰𝗲 𝘁𝗼𝗽 𝘂𝗽 𝗡𝗲𝗼𝗫𝗥',
  emoji: '🔎',
  category: 'bizstore',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const [id, code] = String(ctx.text || '').split('|').map(value => value.trim())
    if (!id || !code) {
      await ctx.reply(ctx.sock, ctx.jid, `🔎 *ᴄᴇᴋ ᴛᴏᴘ ᴜᴘ*

ᴜꜱᴀɢᴇ: *${ctx.prefix}cektopup id|code*`, ctx.msg)
      return
    }

    const cfg = ctx.config?.neoxr || {}
    const apiKey = String(cfg.apiKey || '').trim()
    if (!apiKey) throw new Error('neoxr.apiKey belum diatur di settings/settings-api.js')

    await ctx.reactLoading()
    try {
      const apiBase = String(cfg.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
      const response = await ctx.axios.get(`${apiBase}/topup-check`, {
        params: { id, code, apikey: apiKey },
        timeout: 45000
      })
      const body = response.data
      if (!body?.status) throw new Error(body?.message || 'Status invoice tidak ditemukan')
      const data = body.data || body.result || body
      await ctx.reply(ctx.sock, ctx.jid,
        `🔎 *ꜱᴛᴀᴛᴜꜱ ᴛᴏᴘ ᴜᴘ*

` +
        `ɪᴅ: \`${id}\`
` +
        `ᴋᴏᴅᴇ: \`${code}\`
` +
        `ꜱᴛᴀᴛᴜꜱ: *${String(data.status || data.payment_status || data.transaction_status || 'UNKNOWN').toUpperCase()}*
` +
        `ᴘʀᴏᴅᴜᴋ: *${data.product?.service || data.service || '-'}*
` +
        `ɴᴏᴍᴏʀ: \`${data.number || '-'}\`
` +
        `ᴛᴏᴛᴀʟ: *${data.price_format || money(data.price)}*`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴄᴇᴋ ꜱᴛᴀᴛᴜꜱ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
