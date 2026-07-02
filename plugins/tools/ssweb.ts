//---------------------[ PLUGIN: TOOLS / SSWEB ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function findUrl(value: any, depth = 0): string | null {
  if (depth > 7 || value == null) return null
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) return value
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findUrl(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof value === 'object') {
    for (const key of ['screenshot_url', 'screenshot', 'image_url', 'image', 'url', 'result', 'results', 'data', 'output']) {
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

function unwrap(data: any) {
  return data?.result ?? data?.results ?? data?.data ?? data
}

const plugin: PluginDef = {
  command: 'ssweb',
  aliases: ['screenshotweb', 'webshot'],
  description: '𝗮𝗺𝗯𝗶𝗹 𝘀𝗰𝗿𝗲𝗲𝗻𝘀𝗵𝗼𝘁 𝘀𝗲𝗯𝘂𝗮𝗵 𝘄𝗲𝗯𝘀𝗶𝘁𝗲',
  emoji: '📸',
  category: 'tools',
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    const parts = String(ctx.text || '').split('|').map((item: string) => item.trim()).filter(Boolean)
    const target = parts[0] || ''
    const width = Math.min(1920, Math.max(320, Number(parts[1] || 1280)))
    const height = Math.min(3000, Math.max(320, Number(parts[2] || 720)))
    const deviceScale = Math.min(3, Math.max(1, Number(parts[3] || 1)))

    if (!/^https?:\/\//i.test(target)) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `📸 *ꜱᴄʀᴇᴇɴꜱʜᴏᴛ ᴡᴇʙꜱɪᴛᴇ*\n\nꜰᴏʀᴍᴀᴛ: *${ctx.prefix}ꜱꜱᴡᴇʙ ᴜʀʟ | ᴡɪᴅᴛʜ | ʜᴇɪɢʜᴛ | ᴅᴇᴠɪᴄᴇ_ꜱᴄᴀʟᴇ*\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}ꜱꜱᴡᴇʙ https://example.com | 1280 | 720 | 1*`,
        ctx.msg
      )
      return
    }

    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const response = await ctx.axios.get(`${base}/tools/ssweb`, {
        params: { url: target, width, height, device_scale: deviceScale },
        responseType: 'arraybuffer',
        timeout: 180000
      })

      const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
      const buffer = Buffer.from(response.data)
      let source: string | Buffer = buffer
      let meta: any = {}

      if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
        const parsed = JSON.parse(buffer.toString('utf8'))
        if (parsed?.status === false || parsed?.success === false) throw new Error(parsed?.message || parsed?.error || 'API menolak permintaan')
        meta = unwrap(parsed)
        const screenshotUrl = findUrl(meta)
        if (!screenshotUrl) throw new Error('Response API tidak mengandung screenshot')
        source = screenshotUrl
      }

      const title = meta?.title || meta?.page_title || meta?.website?.title || 'Screenshot Website'
      const description = meta?.description || meta?.page_description || meta?.website?.description || '-'
      const size = meta?.screenshot?.size || meta?.file_size || meta?.size || (Buffer.isBuffer(source) ? `${source.length} byte` : '-')

      const caption =
        `📸 *ꜱᴄʀᴇᴇɴꜱʜᴏᴛ ʙᴇʀʜᴀꜱɪʟ*\n\n` +
        `ᴊᴜᴅᴜʟ: *${String(title).slice(0, 180)}*\n` +
        `ᴜʀʟ: ${target}\n` +
        `ᴠɪᴇᴡᴘᴏʀᴛ: ${width}×${height} @${deviceScale}x\n` +
        `ᴜᴋᴜʀᴀɴ ʜᴀꜱɪʟ: ${size}\n` +
        `ᴅᴇꜱᴋʀɪᴘꜱɪ: ${String(description).slice(0, 500)}`

      await ctx.sendImage(ctx.sock, ctx.jid, source, caption, ctx.msg)
    } catch (error: any) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ꜱᴄʀᴇᴇɴꜱʜᴏᴛ ᴡᴇʙꜱɪᴛᴇ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
