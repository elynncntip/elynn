//---------------------[ PLUGIN: FUN / MEME PRESIDEN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'memepresiden', aliases: ['randompresiden'],
  description: '𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺 𝗺𝗲𝗺𝗲 𝗽𝗿𝗲𝘀𝗶𝗱𝗲𝗻 𝗮𝗰𝗮𝗸 𝗱𝗮𝗹𝗮𝗺 𝗯𝗲𝗻𝘁𝘂𝗸 𝗴𝗮𝗺𝗯𝗮𝗿', emoji: '🗿', category: 'fun', cooldown: 2500,
  async run(ctx: PluginCtx) {
    await ctx.reactLoading()
    try {
      const url = ctx.config?.randomFeatures?.memePresidenUrl || 'https://api.kyzz.my.id/docs/api/random/random-meme-presiden.php'
      const response = await ctx.axios.get(url, { responseType: 'arraybuffer', timeout: 30000 })
      const buffer = Buffer.from(response.data)
      if (buffer.length < 500) throw new Error('Respons gambar tidak valid')
      await ctx.sendImage(ctx.sock, ctx.jid, buffer, '🗿 *ᴍᴇᴍᴇ ᴘʀᴇꜱɪᴅᴇɴ — ʀᴀɴᴅᴏᴍ*', ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
