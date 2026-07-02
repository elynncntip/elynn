//---------------------[ PLUGIN: SEARCH / WIKIPEDIA ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'wikipedia',
  aliases: ['wiki', 'wikisearch'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗿𝗶𝗻𝗴𝗸𝗮𝘀𝗮𝗻 𝗮𝗿𝘁𝗶𝗸𝗲𝗹 𝗪𝗶𝗸𝗶𝗽𝗲𝗱𝗶𝗮 𝗯𝗮𝗵𝗮𝘀𝗮 𝗜𝗻𝗱𝗼𝗻𝗲𝘀𝗶𝗮',
  emoji: '📚',
  category: 'search',
  cooldown: 3000,
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid, `📚 *ᴡɪᴋɪᴘᴇᴅɪᴀ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}wiki Indonesia*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const search = await ctx.axios.get('https://id.wikipedia.org/w/api.php', {
        params: { action: 'query', list: 'search', srsearch: query, format: 'json', utf8: 1, srlimit: 1, origin: '*' },
        headers: { 'User-Agent': 'ElynnBot/1.2 (WhatsApp utility bot)' }, timeout: 20000
      })
      const hit = search.data?.query?.search?.[0]
      if (!hit?.title) throw new Error('Artikel tidak ditemukan')
      const summary = await ctx.axios.get(`https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`, {
        headers: { 'User-Agent': 'ElynnBot/1.2 (WhatsApp utility bot)' }, timeout: 20000
      })
      const data = summary.data || {}
      const extract = String(data.extract || hit.snippet || '').replace(/<[^>]+>/g, '').trim()
      const caption =
        `📚 *${data.title || hit.title}*\n` +
        `${data.description ? `_${data.description}_\n\n` : '\n'}` +
        `${extract.slice(0, 3500)}\n\n` +
        `🔗 ${data.content_urls?.desktop?.page || `https://id.wikipedia.org/wiki/${encodeURIComponent(hit.title)}`}`
      const image = data.thumbnail?.source || data.originalimage?.source
      if (image) await ctx.sendImage(ctx.sock, ctx.jid, image, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴡɪᴋɪᴘᴇᴅɪᴀ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
