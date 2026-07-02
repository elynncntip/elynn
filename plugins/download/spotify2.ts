//---------------------[ PLUGIN: DOWNLOAD / SPOTIFY2 ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createDecipheriv } from 'crypto'
import { YouTube } from 'youtube-sr'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const METADATA_KEY = Buffer.from('C5D58EF67A7584E4A29F6C35BBC4EB12', 'hex')
const HEADERS = {
  'Content-Type': 'application/json',
  Origin: 'https://yt.savetube.me',
  'User-Agent': 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'
}

async function saveTube(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/)
  if (!match) throw new Error('URL YouTube tidak valid')
  const videoId = match[1]
  const cdnResponse = await fetch('https://media.savetube.vip/api/random-cdn', { headers: HEADERS })
  const cdnData: any = await cdnResponse.json()
  if (!cdnData?.cdn) throw new Error('CDN SaveTube tidak tersedia')
  const cdn = cdnData.cdn
  const infoResponse = await fetch(`https://${cdn}/v2/info`, {
    method: 'POST', headers: HEADERS, body: JSON.stringify({ url: `https://www.youtube.com/watch?v=${videoId}` })
  })
  const info: any = await infoResponse.json()
  if (!info?.data) throw new Error(info?.message || 'Metadata kosong')
  const encrypted = Buffer.from(info.data, 'base64')
  const decipher = createDecipheriv('aes-128-cbc', METADATA_KEY, encrypted.subarray(0, 16))
  const decrypted = Buffer.concat([decipher.update(encrypted.subarray(16)), decipher.final()])
  const metadata = JSON.parse(decrypted.toString('utf8'))
  if (!metadata?.key) throw new Error('Key download tidak ditemukan')
  const downloadResponse = await fetch(`https://${cdn}/download`, {
    method: 'POST', headers: HEADERS,
    body: JSON.stringify({ id: videoId, downloadType: 'audio', quality: '128kbps', key: metadata.key })
  })
  const download: any = await downloadResponse.json()
  if (!download?.data?.downloadUrl) throw new Error(download?.message || 'Download gagal')
  return { ...metadata, url: download.data.downloadUrl }
}

const plugin: PluginDef = {
  command: 'spotify2', aliases: ['spotplay'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗹𝗮𝗴𝘂 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝘂𝗻𝗱𝘂𝗵 𝗮𝘂𝗱𝗶𝗼 𝗺𝗲𝗹𝗮𝗹𝘂𝗶 𝗦𝗮𝘃𝗲𝗧𝘂𝗯𝗲', emoji: '🎧', category: 'downloader', cooldown: 10000,
  async run(ctx: PluginCtx) {
    let query = ctx.text.trim()
    if (!query) return ctx.reply(ctx.sock, ctx.jid, `🎧 *ꜱᴘᴏᴛɪꜰʏ 2*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}spotify2 swim chase atlantic*`, ctx.msg)
    await ctx.reactLoading()
    try {
      const original = query
      if (/spotify\.com/i.test(query)) {
        query = query.replace(/https?:\/\/open\.spotify\.com\/(?:track|album)\/[^\s]+/gi, '').trim() || 'Lagu Spotify Viral'
      }
      const video = await YouTube.searchOne(query, 'video')
      if (!video?.url) throw new Error('Lagu tidak ditemukan')
      const audio = await saveTube(video.url)
      const caption =
        `🎧 *ꜱᴘᴏᴛɪꜰʏ 2 — ꜱᴀᴠᴇᴛᴜʙᴇ*\n\n` +
        `ᴊᴜᴅᴜʟ: *${video.title || audio.title || '-'}*\n` +
        `ᴀʀᴛɪꜱ: ${video.channel?.name || '-'}\n` +
        `ᴅᴜʀᴀꜱɪ: ${video.durationFormatted || audio.durationLabel || '-'}\n` +
        `ꜱᴏᴜʀᴄᴇ: ${/spotify\.com/i.test(original) ? original : video.url}`
      const thumbnail = video.thumbnail?.url || audio.thumbnail
      if (thumbnail) await ctx.sendImage(ctx.sock, ctx.jid, thumbnail, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
      await ctx.sock.sendMessage(ctx.jid, {
        audio: { url: audio.url }, mimetype: 'audio/mpeg', ptt: false,
        contextInfo: { externalAdReply: { title: video.title || 'Elynn Audio', body: video.channel?.name || 'Elynn Downloader', thumbnailUrl: thumbnail, sourceUrl: video.url, mediaType: 1, renderLargerThumbnail: true } }
      }, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ꜱᴘᴏᴛɪꜰʏ2 ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
