//---------------------[ PLUGIN: TOOLS / UPSCALE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function findUrl(value, depth = 0) {
  if (depth > 6 || value == null) return null
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) return value
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof value === 'object') {
    for (const key of ['url', 'image', 'result', 'results', 'data', 'output', 'media']) {
      if (key in value) {
        const hit = findUrl(value[key], depth + 1)
        if (hit) return hit
      }
    }
    for (const item of Object.values(value)) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
  }
  return null
}

function selectMode(ctx) {
  const cmd = String(ctx.cmd || '').toLowerCase()
  const requested = Number(ctx.args.find((word) => /^[2-4]$/.test(word)) || 0)

  if (cmd === 'hdv2') {
    return {
      provider: 'neoxr',
      mode: 'neoxr',
      resolution: 0,
      endpoint: '/api/upscale',
      label: 'HD V2 (Neoxr)'
    }
  }

  if (cmd === 'hdv3') {
    return {
      provider: 'nexray',
      mode: 'v4',
      resolution: Math.min(4, Math.max(2, requested || 4)),
      endpoint: '/tools/v4/upscale',
      label: 'HD V3'
    }
  }

  return {
    provider: 'nexray',
    mode: 'standard',
    resolution: Math.min(4, Math.max(2, requested || 2)),
    endpoint: '/tools/upscale',
    label: 'HD'
  }
}

async function requestMedia(ctx, imageUrl, targetMode) {
  // Jalur Khusus Menggunakan API Neoxr (JSON Response)
  if (targetMode.provider === 'neoxr') {
    const neoxrConfig = ctx.config?.neoxr || {}
    const base = String(neoxrConfig.apiBase || 'https://api.neoxr.eu').replace(/\/$/, '')
    const apiKey = String(neoxrConfig.apiKey || 'yMb35i').trim()

    const response = await ctx.axios.get(`${base}${targetMode.endpoint}`, {
      params: { image: imageUrl, apikey: apiKey },
      timeout: 120000
    })

    if (response.data && response.data.status && response.data.data) {
      const mediaUrl = findUrl(response.data.data)
      if (!mediaUrl) throw new Error('Response API Neoxr tidak mengandung URL hasil gambar')
      return { source: mediaUrl, sourceType: 'url' }
    } else {
      throw new Error(response.data?.message || 'API Neoxr menolak permintaan atau status false')
    }
  }

  // Jalur Utama Menggunakan API Nexray (Format Foto Langsung / Buffer)
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const params: Record<string, any> = { url: imageUrl }
  if (targetMode.mode !== 'v1') params.resolusi = targetMode.resolution

  const response = await ctx.axios.get(`${base}${targetMode.endpoint}`, {
    params,
    responseType: 'arraybuffer',
    timeout: 180000
  })

  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
  const buffer = Buffer.from(response.data)

  if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
    const parsed = JSON.parse(buffer.toString('utf8'))
    if (parsed?.status === false || parsed?.success === false) {
      throw new Error(parsed?.message || parsed?.error || 'API Nexray menolak permintaan')
    }
    const mediaUrl = findUrl(parsed)
    if (!mediaUrl) throw new Error('Response API Nexray tidak mengandung URL gambar')
    return { source: mediaUrl, sourceType: 'url' }
  }

  if (!contentType.includes('image') && buffer.length < 1000) {
    throw new Error(`Response media tidak valid (${contentType || 'unknown'})`)
  }

  return { source: buffer, sourceType: 'buffer' }
}

const plugin: PluginDef = {
  command: 'hd',
  aliases: ['hdv2', 'hdv3'],
  description: '𝘁𝗶𝗻𝗴𝗸𝗮𝘁𝗸𝗮𝗻 𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗴𝗮𝗺𝗯𝗮𝗿 𝗱𝗲𝗻𝗴𝗮𝗻 𝗺𝗲𝘀𝗶𝗻 𝗛𝗗, 𝗛𝗗 𝗩𝟮, 𝗮𝘁𝗮𝘂 𝗛𝗗 𝗩𝟯',
  emoji: '💎',
  category: 'tools',
  cooldown: 8000,
  async run(ctx: PluginCtx) {
    const resolver = ctx.getImageUrlFromMsg
    if (typeof resolver !== 'function') throw new Error('Image resolver tidak tersedia')

    const { url } = await resolver(ctx.msg, ctx.text)
    const mode = selectMode(ctx)

    if (!url) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `💎 *ɪᴍᴀɢᴇ ʜᴅ*\n\nᴋɪʀɪᴍ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ɢᴀᴍʙᴀʀ, ʟᴀʟᴜ ɢᴜɴᴀᴋᴀɴ:\n• *${ctx.prefix}ʜᴅ [2-4]* — ᴍᴇꜱɪɴ ꜱᴛᴀɴᴅᴀʀ\n• *${ctx.prefix}ʜᴅᴠ2* — ᴍᴇꜱɪɴ ɴᴇᴏxʀ\n• *${ctx.prefix}ʜᴅᴠ3 [2-4]* — ᴍᴇꜱɪɴ ᴠ4 ɴᴇxʀᴀʏ, ᴅᴇꜰᴀᴜʟᴛ 4x`,
        ctx.msg
      )
      return
    }

    await ctx.reactLoading()
    try {
      const media = await requestMedia(ctx, url, mode)

      const resolutionText = (mode.provider === 'neoxr' || mode.mode === 'v1') ? '' : ` • ${mode.resolution}x`
      const caption =
        `💎 *${mode.label} ʙᴇʀʜᴀꜱɪʟ*\n\n` +
        `ᴍᴏᴅᴇ: *${mode.label}${resolutionText}*\n` +
        `ᴇɴᴅᴘᴏɪɴᴛ: ${mode.endpoint}\n` +
        `ᴏᴜᴛᴘᴜᴛ: ${media.sourceType === 'buffer' ? 'ᴍᴇᴅɪᴀ ʟᴀɴɢꜱᴜɴɢ' : 'ᴜʀʟ ʜᴀꜱɪʟ ᴀᴘɪ'}`

      await ctx.sendImage(ctx.sock, ctx.jid, media.source, caption, ctx.msg)
    } catch (error) {
      const detail =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ʜᴅ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
