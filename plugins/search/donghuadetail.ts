//---------------------[ PLUGIN: SEARCH / DONGHUA DETAIL ] -----------------------\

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
  command: 'donghuadetail',
  aliases: ['detaildonghua'],
  hidden: true,
  description: '𝗺𝗲𝗺𝗯𝘂𝗸𝗮 𝗱𝗲𝘁𝗮𝗶𝗹 𝗱𝗮𝗻 𝗱𝗮𝗳𝘁𝗮𝗿 𝗲𝗽𝗶𝘀𝗼𝗱𝗲 𝗱𝗼𝗻𝗴𝗵𝘂𝗮',
  emoji: '📖',
  category: 'search',
  async run(ctx: PluginCtx) {
    const slug = ctx.text.trim()
    if (!slug) {
      await ctx.reply(ctx.sock, ctx.jid, `ᴜꜱᴀɢᴇ: *${ctx.prefix}donghuadetail slug*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get(`${base(ctx)}/detail/${encodeURIComponent(slug)}`, { params: { mode: 'donghua' }, timeout: 30000 })
      const data = response.data?.data || response.data
      const episodes = rows(data).slice(0, 12)
      const caption = `📖 *${data?.title || data?.name || slug}*\n\n${data?.synopsis || data?.description || ''}\n\n` +
        `${episodes.length ? episodes.map(itemLine).join('\n\n') : 'ᴇᴘɪꜱᴏᴅᴇ ᴛɪᴅᴀᴋ ᴛᴇʀʙᴀᴄᴀ'}\n\nꜱᴛʀᴇᴀᴍ: *${ctx.prefix}donghuaepisode slug-episode*`
      const image = findUrl(data?.thumbnail || data?.poster || data?.image)
      if (image) await ctx.sendImage(ctx.sock, ctx.jid, image, caption.slice(0, 4000), ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption.slice(0, 4000), ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
