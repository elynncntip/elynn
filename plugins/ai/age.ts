//---------------------[ PLUGIN: AI / AGE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function genderLabel(value: string) {
  const normalized = String(value || '').toLowerCase()
  if (normalized === 'male') return 'ʟᴀᴋɪ-ʟᴀᴋɪ'
  if (normalized === 'female') return 'ᴘᴇʀᴇᴍᴘᴜᴀɴ'
  return normalized || '-'
}

const plugin: PluginDef = {
  command: 'age', aliases: ['agecheck', 'cekumur'], description: '𝗺𝗲𝗻𝗱𝗲𝘁𝗲𝗸𝘀𝗶 𝗽𝗲𝗿𝗸𝗶𝗿𝗮𝗮𝗻 𝘂𝗺𝘂𝗿 𝗱𝗮𝗻 𝗴𝗲𝗻𝗱𝗲𝗿 𝗱𝗮𝗿𝗶 𝗳𝗼𝘁𝗼 𝘄𝗮𝗷𝗮𝗵', emoji: '🧬', category: 'ai', cooldown: 5000,
  async run(ctx: PluginCtx) {
    const key = String(ctx.config?.neoxr?.apiKey || '').trim()
    if (!key) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ `config.neoxr.apiKey` ʙᴇʟᴜᴍ ᴅɪᴀᴛᴜʀ ᴘᴀᴅᴀ `settings/settings-api.js`.', ctx.msg)
    const resolver = ctx.getImageUrlFromMsg
    if (typeof resolver !== 'function') throw new Error('Image resolver tidak tersedia pada PluginCtx')
    const { url } = await resolver(ctx.msg, ctx.text)
    if (!url) return ctx.reply(ctx.sock, ctx.jid, `乂 *ᴀɢᴇ ᴅᴇᴛᴇᴄᴛᴏʀ*

⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴡᴀᴊᴀʜ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`${ctx.prefix}age\`
⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}age <url gambar>\`

> ʜᴀꜱɪʟ ᴍᴇʀᴜᴘᴀᴋᴀɴ ᴇꜱᴛɪᴍᴀꜱɪ ᴀɪ, ʙᴜᴋᴀɴ ɪᴅᴇɴᴛɪᴛᴀꜱ ᴀᴛᴀᴜ ᴜꜱɪᴀ ᴛᴇʀᴠᴇʀɪꜰɪᴋᴀꜱɪ.`, ctx.msg)
    try {
      await ctx.reactLoading()
      const base = String(ctx.config?.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/age`, { params: { image: url, apikey: key }, timeout: 60000 })
      const payload = response.data
      if (!payload?.status || !payload?.data) throw new Error(payload?.message || payload?.error || 'API tidak mengembalikan hasil valid')
      const age = String(payload.data.age ?? '-').replace(/[^0-9.]/g, '') || '-'
      const gender = genderLabel(payload.data.gender)
      const caption = `乂 *ᴀɢᴇ ᴅᴇᴛᴇᴄᴛᴏʀ* 🧬

╭─[ ✦ *ʜᴀꜱɪʟ ᴀɴᴀʟɪꜱɪꜱ* ]
│ ⬡ ᴘᴇʀᴋɪʀᴀᴀɴ ᴜᴍᴜʀ : *${age} ᴛᴀʜᴜɴ*
│ ⬡ ɢᴇɴᴅᴇʀ : *${gender}*
╰─⬣

> ʜᴀꜱɪʟ ʜᴀɴʏᴀ ᴇꜱᴛɪᴍᴀꜱɪ ᴍᴏᴅᴇʟ ᴀɪ ᴅᴀɴ ᴅᴀᴘᴀᴛ ᴋᴇʟɪʀᴜ.

ᴇʟʏɴɴ ᴀɪ`
      await ctx.sendImage(ctx.sock, ctx.jid, url, caption, ctx.msg)
      await ctx.reactDone()
    } catch (error: any) {
      await ctx.reactDone().catch(() => {})
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴀɢᴇ ᴅᴇᴛᴇᴄᴛᴏʀ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    }
  }
}
export default plugin
