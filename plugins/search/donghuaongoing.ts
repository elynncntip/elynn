//---------------------[ PLUGIN: SEARCH / DONGHUA ONGOING ] -----------------------\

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

const plugin: PluginDef = {
  command: 'donghuaongoing',
  aliases: ['ongoingdonghua'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗱𝗼𝗻𝗴𝗵𝘂𝗮 𝘆𝗮𝗻𝗴 𝘀𝗲𝗱𝗮𝗻𝗴 𝗼𝗻𝗴𝗼𝗶𝗻𝗴',
  emoji: '📺',
  category: 'search',
  cooldown: 3500,
  async run(ctx: PluginCtx) {
    const page = Math.max(1, Number(ctx.args[0]) || 1)
    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get(`${base(ctx)}/donghua/ongoing`, { params: { page }, timeout: 30000 })
      const data = rows(response.data).slice(0, 10)
      if (!data.length) throw new Error('Daftar ongoing kosong')
      await ctx.reply(ctx.sock, ctx.jid, `📺 *ᴅᴏɴɢʜᴜᴀ ᴏɴɢᴏɪɴɢ — ᴘᴀɢᴇ ${page}*\n\n${data.map(itemLine).join('\n\n')}`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
