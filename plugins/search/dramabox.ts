//---------------------[ PLUGIN: SEARCH / DRAMABOX ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const plugin: PluginDef = {
  command: 'dramabox',
  aliases: ['dramaboxsearch', 'dracin'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗱𝗿𝗮𝗺𝗮 𝗽𝗲𝗻𝗱𝗲𝗸 𝗱𝗮𝗿𝗶 𝗯𝗮𝘀𝗶𝘀 𝗱𝗮𝘁𝗮 𝗗𝗿𝗮𝗺𝗮𝗕𝗼𝘅',
  emoji: '🎭',
  category: 'search',
  categoryLabel: '𝗦𝗘𝗔𝗥𝗖𝗛',
  categoryEmoji: '🔍',
  cooldown: 4000,
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid, `🎭 *ᴅʀᴀᴍᴀʙᴏx ꜱᴇᴀʀᴄʜ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}dramabox love contract*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const cfg = ctx.config?.randomFeatures || {}
      const base = String(cfg.dramaboxBase || 'https://www.dramaboxdb.com').replace(/\/$/, '')
      const build = String(cfg.dramaboxBuild || 'dramaboxdb_prod_2026009')
      const response = await ctx.axios.get(`${base}/_next/data/${build}/in/search.json`, {
        params: { searchValue: query },
        headers: {
          'x-nextjs-data': '1',
          'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/149 Mobile Safari/537.36',
          Referer: `${base}/in/search?searchValue=${encodeURIComponent(query)}`
        },
        timeout: 30000
      })
      const page = response.data?.pageProps || {}
      const books = Array.isArray(page.bookList) ? page.bookList : []
      if (!books.length) throw new Error('Drama tidak ditemukan')
      const top = books.slice(0, 8)
      const lines = top.map((book: any, index: number) => {
        const genres = book.bookTypeTwo ? Object.values(book.bookTypeTwo).filter(Boolean).slice(0, 3).join(', ') : '-'
        return `*${index + 1}. ${book.bookName || book.bookNameEn || 'Tanpa judul'}*\n` +
          `   ᴇᴘɪꜱᴏᴅᴇ: ${book.totalChapterNum || '-'} • ʀᴀᴛɪɴɢ: ${book.commentScore || '-'}\n` +
          `   ɢᴇɴʀᴇ: ${genres}\n` +
          `   ${base}/in/drama/${book.bookId}`
      }).join('\n\n')
      const caption = `🎭 *ᴅʀᴀᴍᴀʙᴏx — ${query}*\n\nᴛᴏᴛᴀʟ: *${page.totalNum || books.length}*\n\n${lines}`
      const cover = top[0]?.coverWap || top[0]?.coverCutWap
      if (cover) await ctx.sendImage(ctx.sock, ctx.jid, cover, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴅʀᴀᴍᴀʙᴏx ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
