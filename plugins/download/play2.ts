//---------------------[ PLUGIN: DOWNLOAD / PLAY V2 ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function formatDuration(seconds: unknown) {
  const total = Number(seconds || 0)
  if (!Number.isFinite(total) || total <= 0) return '-'
  const minutes = Math.floor(total / 60)
  const secs = Math.floor(total % 60)
  return `${minutes}:${String(secs).padStart(2, '0')}`
}

const plugin: PluginDef = {
  command: 'play2',
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝘂𝗻𝗱𝘂𝗵 𝗮𝘂𝗱𝗶𝗼 𝗬𝗼𝘂𝗧𝘂𝗯𝗲 𝗺𝗲𝗹𝗮𝗹𝘂𝗶 𝗲𝗻𝗴𝗶𝗻𝗲 𝘃2',
  emoji: '🎵',
  category: 'downloader',
  categoryLabel: '𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥',
  categoryEmoji: '📥',
  cooldown: 8000,
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid, `🎵 *ʏᴛ ᴘʟᴀʏ ᴠ2*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}play2 the 1975 about you*`, ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.ikyy?.apiBase || 'https://api.ikyyxd.my.id').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/search/ytplayv2`, {
        params: { q: query },
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        timeout: 90000
      })
      const body = response.data
      if (!body?.status || !body?.result) throw new Error(body?.message || 'Data lagu tidak tersedia')
      const result = body.result
      const audioUrl = result.audio?.url
      if (!audioUrl) throw new Error('URL audio tidak ditemukan')
      const caption =
        `🎵 *ʏᴛ ᴘʟᴀʏ ᴠ2*\n\n` +
        `ᴊᴜᴅᴜʟ: *${result.title || '-'}*\n` +
        `ᴅᴜʀᴀꜱɪ: ${formatDuration(result.duration)}\n` +
        `ꜰᴏʀᴍᴀᴛ: ${result.audio?.type || 'mp3'}\n` +
        `ꜱᴏᴜʀᴄᴇ: ${result.source || '-'}\n\n` +
        `> ᴇʟʏɴɴ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ`
      if (result.thumbnail) await ctx.sendImage(ctx.sock, ctx.jid, result.thumbnail, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
      await ctx.sock.sendMessage(ctx.jid, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', ptt: false }, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴘʟᴀʏ ᴠ2 ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
