//---------------------[ PLUGIN: ANIME / COSPLAY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'cosplay', aliases: ['randomcosplay'],
  description: '𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺 𝗳𝗼𝘁𝗼 𝗰𝗼𝘀𝗽𝗹𝗮𝘆 𝗮𝗰𝗮𝗸 𝗱𝗮𝗿𝗶 𝗔𝗣𝗜 𝗱𝗶𝗿𝗲𝗰𝘁', emoji: '🎭', category: 'anime',
  categoryLabel: '𝗔𝗡𝗜𝗠𝗘', categoryEmoji: '🌸', cooldown: 3000,
  async run(ctx: PluginCtx) {
    await ctx.reactLoading()
    try {
      const url = ctx.config?.randomFeatures?.cosplayUrl || 'https://felix-rdx-unlimited-free-apis.vercel.app/api/v1/api/cosplay'
      const response = await ctx.axios.get(url, { responseType: 'arraybuffer', timeout: 30000 })
      const buffer = Buffer.from(response.data)
      if (buffer.length < 500) throw new Error('Gambar cosplay tidak valid')
      await ctx.sendImage(ctx.sock, ctx.jid, buffer, '🎭 *ᴄᴏꜱᴘʟᴀʏ — ʀᴀɴᴅᴏᴍ*', ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
