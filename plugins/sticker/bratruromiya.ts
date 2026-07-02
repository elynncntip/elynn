//---------------------[ PLUGIN: STICKER / BRATRUROMIYA ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import sharp from 'sharp'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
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

function settings(ctx: PluginCtx) {
  const cfg = ctx.config?.jagoanProject || {}
  const token = String(cfg.bearerToken || '').trim()
  if (!token) throw new Error('jagoanProject.bearerToken belum diatur di settings/settings-api.js')
  return {
    base: String(cfg.apiBase || 'https://restapi.jagoanproject.web.id/api').replace(/\/$/, ''),
    token
  }
}

async function request(ctx: PluginCtx, endpoint: string, params: Record<string, any>): Promise<string | Buffer> {
  const { base, token } = settings(ctx)
  const url = new URL(`${base}/${endpoint.replace(/^\//, '')}`)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value ?? ''))
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: '*/*' } })
  if (!response.ok) throw new Error(`Jagoan API ${response.status}: ${(await response.text()).slice(0, 300)}`)
  const contentType = String(response.headers.get('content-type') || '').toLowerCase()
  if (contentType.includes('application/json')) {
    const json = await response.json() as any
    if (json?.status === false || json?.success === false) throw new Error(json?.message || json?.error || 'API menolak permintaan')
    const resultUrl = findUrl(json)
    if (!resultUrl) throw new Error('URL hasil tidak ditemukan pada respons API')
    return resultUrl
  }
  return Buffer.from(await response.arrayBuffer())
}

const plugin: PluginDef = {
  command: 'bratruromiya',
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝘀𝘁𝗶𝗸𝗲𝗿 ʙʀᴀᴛ ʀᴜʀᴏᴍɪʏᴀ 𝗱𝗮𝗿𝗶 𝘁𝗲𝗸𝘀',
  emoji: '🧸',
  category: 'sticker',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const text = (ctx.text || ctx.quotedText || '').trim()
    if (!text) {
      await ctx.reply(ctx.sock, ctx.jid, `🧸 *ʙƦᴀᴛ ƦᴜƦᴏᴍꞮʏᴀ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}bratruromiya halo dunia*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const result = await request(ctx, 'maker/bratruromiya', { text: text.slice(0, 500) })
      let buffer: Buffer
      if (typeof result === 'string') {
        const response = await fetch(result)
        if (!response.ok) throw new Error(`Unduh gambar stiker gagal (${response.status})`)
        buffer = Buffer.from(await response.arrayBuffer())
      } else {
        buffer = result
      }
      const stickerRaw = await sharp(buffer)
        .resize(512, 512, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .webp({ quality: 80, lossless: false })
        .toBuffer()
      const sticker = ctx.addExifToSticker(stickerRaw)
      await ctx.sock.sendMessage(ctx.jid, { sticker }, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ʙʀᴀᴛ ʀᴜʀᴏᴍɪʏᴀ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
