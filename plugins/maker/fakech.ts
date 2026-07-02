//---------------------[ PLUGIN: MAKER / FAKE CHANNEL ] -----------------------\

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
  command: 'fakech',
  aliases: ['chfake'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗸𝗮𝗿𝘁𝘂 𝘀𝘁𝗮𝘁𝗶𝘀𝘁𝗶𝗸 𝗰𝗵𝗮𝗻𝗻𝗲𝗹 𝘂𝗻𝘁𝘂𝗸 𝗸𝗼𝗻𝘁𝗲𝗻/𝗺𝗼𝗰𝗸𝘂𝗽',
  emoji: '📢',
  category: 'maker',
  cooldown: 8000,
  async run(ctx: PluginCtx) {
    const parts = String(ctx.text || '').split('|').map(value => value.trim())
    if (!parts[0]) {
      await ctx.reply(ctx.sock, ctx.jid, `📢 *ꜰᴀᴋᴇ ᴄʜᴀɴɴᴇʟ ᴄᴀʀᴅ*\n\nreply gambar + *${ctx.prefix}fakech nama|followers|deskripsi|tanggal|reach|clean*`, ctx.msg)
      return
    }
    await ctx.reactLoading()
    try {
      const image = await imageUrl(ctx)
      const [name, followers = '0', desc = '-', date = '01-01-2026', reach = '0', clean = '0'] = parts
      const output = await request(ctx, 'maker/fakech2', { image, name, followers, desc, date, reach, clean })
      await ctx.sendImage(ctx.sock, ctx.jid, output, `📢 *ꜰᴀᴋᴇ ᴄʜᴀɴɴᴇʟ ᴄᴀʀᴅ*\n\nᴄʜᴀɴɴᴇʟ: *${name}*\nꜰᴏʟʟᴏᴡᴇʀꜱ: ${followers}\n> ᴇʟʏɴɴ ᴍᴀᴋᴇʀ`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ꜰᴀᴋᴇᴄʜ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
