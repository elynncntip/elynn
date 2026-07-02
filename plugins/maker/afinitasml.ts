//---------------------[ PLUGIN: MAKER / AFINITAS ML ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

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

async function imageUrl(ctx: PluginCtx) {
  if (typeof ctx.getImageUrlFromMsg !== 'function') throw new Error('Image resolver tidak tersedia')
  const result = await ctx.getImageUrlFromMsg(ctx.msg, ctx.text)
  if (!result?.url) throw new Error('Kirim atau reply gambar, lalu gunakan command ini')
  return result.url
}

const plugin: PluginDef = {
  command: 'afinitasml',
  aliases: ['mlaffinity'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗸𝗮𝗿𝘁𝘂 𝗮𝗳𝗶𝗻𝗶𝘁𝗮𝘀 𝗠𝗟𝗕𝗕 𝗱𝗮𝗿𝗶 𝗴𝗮𝗺𝗯𝗮𝗿',
  emoji: '🎮',
  category: 'maker',
  categoryLabel: '𝗠𝗔𝗞𝗘𝗥',
  categoryEmoji: '🎨',
  cooldown: 8000,
  async run(ctx: PluginCtx) {
    await ctx.reactLoading()
    try {
      const image = await imageUrl(ctx)
      const bg = Number(ctx.args.find((value: string) => /^\d+$/.test(value)) || 1)
      if (bg < 1 || bg > 6) throw new Error('Background hanya tersedia dari 1 sampai 6')
      const output = await request(ctx, 'maker/afinitasml', { image, bg })
      await ctx.sendImage(ctx.sock, ctx.jid, output, `🎮 *ᴀꜰɪɴɪᴛᴀꜱ ᴍʟʙʙ*\n\nʙᴀᴄᴋɢʀᴏᴜɴᴅ: *${bg}*\nꜱᴛᴀᴛᴜꜱ: *ʙᴇʀʜᴀꜱɪʟ*`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴀꜰɪɴɪᴛᴀꜱ ᴍʟʙʙ ɢᴀɢᴀʟ: ${errorMessage(error)}\n\nᴄᴏɴᴛᴏʜ: reply gambar + *${ctx.prefix}afinitasml 2*`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
