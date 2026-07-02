//---------------------[ PLUGIN: BIZSTORE / PULSATSEL ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const MIN_AMOUNT = 10000

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  if (error?.code === 'ECONNABORTED' || /timeout/i.test(String(error?.message || ''))) {
    return 'server NeoXR timeout. Coba lagi beberapa saat.'
  }
  const detail = data?.message || data?.msg || data?.reason || data?.error?.message || data?.error || data?.data?.message
  if (detail) return typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 500)
  if (data && typeof data === 'object') return JSON.stringify(data).slice(0, 500)
  return error?.message || String(error)
}

function normalizePhone(input: string) {
  const digits = String(input || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('62')) return `0${digits.slice(2)}`
  if (digits.startsWith('8')) return `0${digits}`
  return digits
}

function amountValue(raw: string) {
  const value = Number(String(raw || '').replace(/[^0-9]/g, ''))
  return Number.isInteger(value) && value >= MIN_AMOUNT && value <= 10_000_000 ? value : 0
}

function money(value: unknown) {
  const number = Number(value || 0)
  return Number.isFinite(number) ? `Rp ${number.toLocaleString('id-ID')}` : '-'
}

const plugin: PluginDef = {
  command: 'pulsatsel',
  aliases: ['pulsatelkomsel'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗶𝗻𝘃𝗼𝗶𝗰𝗲 𝘁𝗼𝗽 𝘂𝗽 TELKOMSEL 𝗺𝗲𝗹𝗮𝗹𝘂𝗶 𝗡𝗲𝗼𝗫𝗥',
  emoji: '🧾',
  category: 'bizstore',
  categoryLabel: '𝗦𝗧𝗢𝗥𝗘',
  categoryEmoji: '🛒',
  cooldown: 12000,
  async run(ctx: PluginCtx) {
    const [rawNumber, rawAmount] = ctx.args
    const number = normalizePhone(rawNumber)
    const amount = amountValue(rawAmount)
    if (!/^08\d{8,12}$/.test(number) || !amount) {
      await ctx.reply(ctx.sock, ctx.jid,
        `🧾 *PULSA TELKOMSEL*\n\n` +
        `ᴜꜱᴀɢᴇ: *${ctx.prefix}pulsatsel 08xxxxxxxxxx nominal*\n` +
        `ᴄᴏɴᴛᴏʜ: *${ctx.prefix}pulsatsel 085887776722 20000*\n\n` +
        `ɴᴏᴍɪɴᴀʟ ᴍɪɴɪᴍᴀʟ: *Rp ${MIN_AMOUNT.toLocaleString('id-ID')}*`, ctx.msg)
      return
    }

    const cfg = ctx.config?.neoxr || {}
    const apiKey = String(cfg.apiKey || '').trim()
    if (!apiKey) {
      await ctx.reply(ctx.sock, ctx.jid, '> ❌ `neoxr.apiKey` belum diatur di `settings/settings-api.js`.', ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const apiBase = String(cfg.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
      const response = await ctx.axios.get(`${apiBase}/pulsa-telkomsel`, {
        params: { number, amount, apikey: apiKey },
        timeout: 90000
      })
      const payload = response.data
      if (!payload?.status || !payload?.data) throw new Error(payload?.message || payload?.msg || payload?.reason || payload?.error?.message || payload?.error || `NeoXR menolak nominal/nomor tersebut (${JSON.stringify(payload).slice(0, 220)})`)
      const data = payload.data
      const caption =
        `🛒 *ᴇʟʏɴɴ ꜱᴛᴏʀᴇ — TELKOMSEL*\n\n` +
        `╭─[ *ɪɴᴠᴏɪᴄᴇ ᴛᴏᴘ ᴜᴘ* ]\n` +
        `│ ɪᴅ: \`${data.id || '-'}\`\n` +
        `│ ᴋᴏᴅᴇ: \`${data.code || '-'}\`\n` +
        `│ ɴᴏᴍᴏʀ: \`${data.number || number}\`\n` +
        `│ ᴘʀᴏᴅᴜᴋ: *${data.product?.service || 'TELKOMSEL'}*\n` +
        `│ ɴᴏᴍɪɴᴀʟ: *${money(amount)}*\n` +
        `│ ᴛᴏᴛᴀʟ: *${data.price_format || money(data.price)}*\n` +
        `│ ᴇxᴘɪʀᴇᴅ: *${data.expired_at || '-'}*\n` +
        `╰──────────────\n\n` +
        `ꜱᴄᴀɴ ǫʀ ᴅɪ ᴀᴛᴀꜱ, ʟᴀʟᴜ ᴄᴇᴋ:\n` +
        `*${ctx.prefix}cektopup ${data.id}|${data.code}*`

      const qr = String(data.qr_image || '').replace(/^data:image\/\w+;base64,/, '')
      if (qr) await ctx.sendImage(ctx.sock, ctx.jid, Buffer.from(qr, 'base64'), caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɪɴᴠᴏɪᴄᴇ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
