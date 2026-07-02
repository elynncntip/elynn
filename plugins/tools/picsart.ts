//---------------------[ PLUGIN: TOOLS / PICSART AI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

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

class PicsartEnhancer {
  uploadUrl = 'https://upload.picsart.com/files'
  aiUrl = 'https://ai.picsart.com'
  jsUrl = 'https://picsart.com/-/landings/4.310.0/static/index-C3-HwnoW-GZgP7cLS.js'
  token: string | null = null
  headers = {
    origin: 'https://picsart.com', referer: 'https://picsart.com/',
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36', accept: '*/*'
  }
  async getToken() {
    const response = await fetch(this.jsUrl, { headers: this.headers })
    const text = await response.text()
    const match = text.match(/"x-app-authorization":"Bearer\s+([^"]+)"/)
    if (!match?.[1]) throw new Error('Token dinamis PicsArt tidak ditemukan')
    this.token = match[1]
    return this.token
  }
  async upload(buffer: Buffer, mimetype = 'image/jpeg') {
    const boundary = `----ElynnForm${Math.random().toString(36).slice(2)}`
    const head = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="type"\r\n\r\nediting-temp-landings\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="image.jpg"\r\nContent-Type: ${mimetype}\r\n\r\n`)
    const tail = Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="url"\r\n\r\n\r\n--${boundary}\r\nContent-Disposition: form-data; name="metainfo"\r\n\r\n\r\n--${boundary}--\r\n`)
    const response = await fetch(this.uploadUrl, { method: 'POST', headers: { ...this.headers, 'content-type': `multipart/form-data; boundary=${boundary}`, accept: 'application/json' }, body: Buffer.concat([head, buffer, tail]) as any })
    return response.json() as Promise<any>
  }
  async enhance(url: string, scale = 2) {
    if (!this.token) await this.getToken()
    const params = new URLSearchParams({ picsart_cdn_url: url, format: 'PNG', model: 'REALESERGAN' })
    const response = await fetch(`${this.aiUrl}/gw1/diffbir-enhancement-service/v1.7.6?${params}`, {
      method: 'POST',
      headers: { ...this.headers, accept: 'application/json', 'content-type': 'application/json', platform: 'website', 'x-app-authorization': `Bearer ${this.token}`, 'x-touchpoint': 'widget_EnhancedImage', 'x-touchpoint-referrer': '/ai-image-enhancer/', 'task-mode': 'async' },
      body: JSON.stringify({ image_url: url, colour_correction: { enabled: false, blending: 0.5 }, seed: 42, upscale: { enabled: true, node: 'esrgan', target_scale: scale }, face_enhancement: { enabled: false, face_blending_cbcr: 0.5 } })
    })
    return response.json() as Promise<any>
  }
  async status(id: string) {
    if (!this.token) await this.getToken()
    const response = await fetch(`${this.aiUrl}/gw1/diffbir-enhancement-service/v1.7.6/${id}`, { headers: { ...this.headers, accept: 'application/json', 'x-app-authorization': `Bearer ${this.token}`, platform: 'website' } })
    return response.json() as Promise<any>
  }
  async run(buffer: Buffer, mimetype: string, scale = 2) {
    const upload = await this.upload(buffer, mimetype)
    if (upload?.status !== 'success' || !upload?.result?.url) throw new Error(upload?.message || 'Upload PicsArt gagal')
    const task = await this.enhance(upload.result.url, scale)
    if (!['ACCEPTED', 'DONE'].includes(task?.status) || !task?.id) throw new Error(task?.error_message || 'Antrean PicsArt gagal dibuat')
    for (let attempt = 0; attempt < 30; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 2000))
      const check = await this.status(task.id)
      if (check?.status === 'DONE' && check?.result?.image_url) {
        const result = await fetch(check.result.image_url)
        if (!result.ok) throw new Error(`Unduh hasil PicsArt gagal (${result.status})`)
        return Buffer.from(await result.arrayBuffer())
      }
      if (check?.status === 'FAILED' || check?.error_message) throw new Error(check?.error_message || 'PicsArt gagal memproses gambar')
    }
    throw new Error('Timeout menunggu hasil PicsArt')
  }
}

const plugin: PluginDef = {
  command: 'picsart', aliases: ['picsarthd'],
  description: '𝗺𝗲𝗺𝗽𝗲𝗿𝗷𝗲𝗿𝗻𝗶𝗵 𝗴𝗮𝗺𝗯𝗮𝗿 𝗱𝗲𝗻𝗴𝗮𝗻 𝗣𝗶𝗰𝘀𝗔𝗿𝘁 𝗔𝗜 𝗘𝗦𝗥𝗚𝗔𝗡', emoji: '🪄', category: 'tools', needsQuoted: false, cooldown: 12000,
  async run(ctx: PluginCtx) {
    const scale = Math.min(4, Math.max(2, Number(ctx.args[0]) || 2))
    await ctx.reactLoading()
    try {
      const media = await downloadMessageMedia(ctx)
      if (!media.mimetype.startsWith('image/')) throw new Error('Media harus berupa gambar')
      const output = await new PicsartEnhancer().run(media.buffer, media.mimetype, scale)
      await ctx.sendImage(ctx.sock, ctx.jid, output, `🪄 *ᴘɪᴄꜱᴀʀᴛ ᴀɪ — ${scale}x*\n\nᴇɴɢɪɴᴇ: *Real-ESRGAN*\nꜱᴛᴀᴛᴜꜱ: *ʙᴇʀʜᴀꜱɪʟ*`, ctx.msg)
    } catch (error: any) { await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴘɪᴄꜱᴀʀᴛ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg) }
    finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
