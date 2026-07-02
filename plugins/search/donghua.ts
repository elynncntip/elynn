//---------------------[ PLUGIN: SEARCH / DONGHUA ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function base(ctx: PluginCtx) {
  return String(ctx.config?.randomFeatures?.donghuaBase || 'https://donghuayukz.netlify.app/api').replace(/\/$/, '')
}

function rows(value: any) {
  if (Array.isArray(value)) return value
  for (const key of ['data', 'results', 'items', 'ongoing_donghua', 'episodes_list']) {
    if (Array.isArray(value?.[key])) return value[key]
    if (Array.isArray(value?.data?.[key])) return value.data[key]
  }
  return []
}

function itemLine(item: any, index: number) {
  const title = item?.title || item?.name || item?.judul || item?.anime_name || 'Tanpa judul'
  const slug = item?.slug || item?.endpoint || item?.id || '-'
  const episode = item?.episode || item?.latest_episode || item?.status || ''
  return `*${index + 1}. ${title}*${episode ? `
   ${episode}` : ''}
   ꜱʟᴜɢ: \`${slug}\``
}

function findUrl(value: any, depth = 0): string | null {
  if (depth > 7 || value == null) return null
  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) return value.trim()
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof value === 'object') {
    for (const item of Object.values(value)) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
  }
  return null
}

const plugin: PluginDef = {
  command: 'donghua',
  aliases: ['donghuasearch'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗷𝘂𝗱𝘂𝗹 𝗱𝗼𝗻𝗴𝗵𝘂𝗮 𝗱𝗮𝗻 𝘀𝗹𝘂𝗴 𝗱𝗲𝘁𝗮𝗶𝗹𝗻𝘆𝗮',
  emoji: '🐉',
  category: 'search',
  cooldown: 3500,
  async run(ctx: PluginCtx) {
    if (!ctx.text.trim()) {
      await ctx.reply(ctx.sock, ctx.jid, `🐉 *ᴅᴏɴɢʜᴜᴀ ꜱᴇᴀʀᴄʜ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}donghua langit*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get(`${base(ctx)}/search`, { params: { q: ctx.text.trim(), page: 1, mode: 'donghua' }, timeout: 30000 })
      const data = rows(response.data).slice(0, 10)
      if (!data.length) throw new Error('Donghua tidak ditemukan')
      const caption = `🐉 *ᴅᴏɴɢʜᴜᴀ — ${ctx.text.trim()}*\n\n${data.map(itemLine).join('\n\n')}\n\nᴅᴇᴛᴀɪʟ: *${ctx.prefix}donghuadetail slug*`
      const image = findUrl(data[0]?.thumbnail || data[0]?.poster || data[0]?.image)
      if (image) await ctx.sendImage(ctx.sock, ctx.jid, image, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
