//---------------------[ PLUGIN: TOOLS / CDN UPLOAD ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import FormData from 'form-data'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

const MEDIA_TYPE_MAP: Record<string, string> = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker',
  documentMessage: 'document'
}

function unwrapMessage(message: any) {
  let current = message || null
  for (let index = 0; index < 5 && current; index++) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message
    else if (current.documentWithCaptionMessage?.message) current = current.documentWithCaptionMessage.message
    else break
  }
  return current
}

async function downloadMessageMedia(ctx: PluginCtx) {
  const quotedMessage = unwrapMessage(ctx.quoted || ctx.quotedMessageInfo?.message)
  const selfMessage = unwrapMessage(ctx.msg?.message)
  const message = quotedMessage || selfMessage
  if (!message) throw new Error('Reply atau kirim media terlebih dahulu')
  const key = Object.keys(message).find(name => MEDIA_TYPE_MAP[name])
  if (!key) throw new Error('Tipe media tidak didukung')
  const node = message[key]
  const { downloadContentFromMessage } = await import('elynn-baileys')
  const stream = await downloadContentFromMessage(node, MEDIA_TYPE_MAP[key] as any)
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const buffer = Buffer.concat(chunks)
  if (!buffer.length) throw new Error('Media kosong atau gagal diunduh')
  const fallbackMime: Record<string, string> = {
    image: 'image/jpeg',
    video: 'video/mp4',
    audio: 'audio/mpeg',
    sticker: 'image/webp'
  }
  const mimetype = String(node?.mimetype || fallbackMime[MEDIA_TYPE_MAP[key]] || 'application/octet-stream')
  const extension = (mimetype.split('/')[1] || 'bin').split(';')[0].replace('jpeg', 'jpg')
  const filename = String(node?.fileName || node?.title || `elynn-${Date.now()}.${extension}`)
  return { buffer, mimetype, filename, type: MEDIA_TYPE_MAP[key], key }
}

const plugin: PluginDef = {
  command: 'upload', aliases: ['cdn', 'tourl'],
  description: '𝗺𝗲𝗻𝗴𝘂𝗻𝗴𝗴𝗮𝗵 𝗺𝗲𝗱𝗶𝗮 𝘆𝗮𝗻𝗴 𝗱𝗶𝗿𝗲𝗽𝗹𝘆 𝗸𝗲 𝗖𝗗𝗡', emoji: '☁️', category: 'tools', cooldown: 5000,
  async run(ctx: PluginCtx) {
    const cfg = ctx.config?.moonDrowend || {}
    if (!cfg.apiKey) throw new Error('moonDrowend.apiKey belum diatur di settings/settings-api.js')
    await ctx.reactLoading()
    try {
      const media = await downloadMessageMedia(ctx)
      const form = new FormData()
      form.append('file', media.buffer, { filename: media.filename, contentType: media.mimetype })
      const response = await ctx.axios.post(`${String(cfg.apiBase || 'https://cdn-moondrowend.vercel.app/api/v1').replace(/\/$/, '')}/upload`, form, {
        headers: { ...form.getHeaders(), 'X-API-Key': cfg.apiKey }, maxBodyLength: Infinity, maxContentLength: Infinity, timeout: 120000
      })
      const data = response.data
      if (!data?.status) throw new Error(data?.message || 'Upload gagal')
      const url = data.url || data.data?.url || data.result?.url
      if (!url) throw new Error('URL hasil upload tidak ditemukan')
      await ctx.reply(ctx.sock, ctx.jid,
        `☁️ *ᴜᴘʟᴏᴀᴅ ʙᴇʀʜᴀꜱɪʟ*\n\n` +
        `ɴᴀᴍᴀ: *${media.filename}*\n` +
        `ᴛɪᴘᴇ: ${media.mimetype}\n` +
        `ꜱɪᴢᴇ: ${(media.buffer.length / 1024).toFixed(2)} KB\n\n` +
        `🔗 ${url}`, ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴜᴘʟᴏᴀᴅ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
