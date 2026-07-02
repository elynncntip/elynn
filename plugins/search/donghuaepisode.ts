//---------------------[ PLUGIN: SEARCH / DONGHUA EPISODE ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function base(ctx: PluginCtx) {
  return String(ctx.config?.randomFeatures?.donghuaBase || 'https://donghuayukz.netlify.app/api').replace(/\/$/, '')
}

const plugin: PluginDef = {
  command: 'donghuaepisode',
  aliases: ['streamdonghua'],
  hidden: true,
  description: '𝗺𝗲𝗻𝗴𝗮𝗺𝗯𝗶𝗹 𝗹𝗶𝗻𝗸 𝘀𝘁𝗿𝗲𝗮𝗺 𝗲𝗽𝗶𝘀𝗼𝗱𝗲 𝗱𝗼𝗻𝗴𝗵𝘂𝗮',
  emoji: '▶️',
  category: 'search',
  async run(ctx: PluginCtx) {
    const slug = ctx.text.trim()
    if (!slug) {
      await ctx.reply(ctx.sock, ctx.jid, `ᴜꜱᴀɢᴇ: *${ctx.prefix}donghuaepisode slug-episode*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get(`${base(ctx)}/episode/${encodeURIComponent(slug)}`, { params: { mode: 'donghua' }, timeout: 30000 })
      const data = response.data?.data || response.data
      const links: string[] = []
      const collect = (value: any) => {
        if (!value) return
        if (typeof value === 'string' && /^https?:\/\//.test(value)) links.push(value)
        else if (Array.isArray(value)) value.forEach(collect)
        else if (typeof value === 'object') Object.values(value).forEach(collect)
      }
      collect(data?.streaming || data?.download || data)
      const unique = [...new Set(links)].slice(0, 12)
      if (!unique.length) throw new Error('Link stream tidak ditemukan')
      await ctx.reply(ctx.sock, ctx.jid, `▶️ *${data?.title || slug}*\n\n${unique.map((url, index) => `${index + 1}. ${url}`).join('\n')}`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
