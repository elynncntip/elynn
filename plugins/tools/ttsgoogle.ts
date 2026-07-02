//---------------------[ PLUGIN: TOOLS / TTSGOOGLE ] -----------------------\\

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
    for (const key of ['url', 'audio', 'result', 'results', 'data', 'output', 'media']) {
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

async function fetchAudio(ctx, text) {
  const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  const response = await ctx.axios.get(`${base}/tools/tts-google`, {
    params: { text },
    responseType: 'arraybuffer',
    timeout: 120000
  })
  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
  const buffer = Buffer.from(response.data)

  if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
    const parsed = JSON.parse(buffer.toString('utf8'))
    if (parsed?.status === false || parsed?.success === false) throw new Error(parsed?.message || parsed?.error || 'API menolak permintaan')
    const audioUrl = findUrl(parsed)
    if (!audioUrl) throw new Error('Response API tidak mengandung URL audio')
    const audioResponse = await ctx.axios.get(audioUrl, {
      responseType: 'arraybuffer',
      timeout: 120000
    })
    return Buffer.from(audioResponse.data)
  }

  if (!contentType.includes('audio') && buffer.length < 500) {
    throw new Error(`Response audio tidak valid (${contentType || 'unknown'})`)
  }
  return buffer
}

const plugin: PluginDef = {
  command: 'ttsgoogle',
  aliases: ['googletts', 'ttsg'],
  description: '𝘂𝗯𝗮𝗵 𝘁𝗲𝗸𝘀 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝗽𝗲𝘀𝗮𝗻 𝗮𝘂𝗱𝗶𝗼 𝗚𝗼𝗼𝗴𝗹𝗲 𝗧𝗧𝗦',
  emoji: '🔊',
  category: 'tools',
  cooldown: 3000,
  async run(ctx: PluginCtx) {
    const text = String(ctx.text || '').trim()

    if (!text) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🔊 *ɢᴏᴏɢʟᴇ ᴛᴛꜱ*\n\nᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀᴋᴀɴ.\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}ᴛᴛꜱɢᴏᴏɢʟᴇ ʜᴀʟᴏ, ꜱᴇʟᴀᴍᴀᴛ ᴅᴀᴛᴀɴɢ ᴅɪ ᴇʟʏɴɴ ᴀɪ.*`,
        ctx.msg
      )
      return
    }

    if (text.length > 1500) {
      await ctx.reply(ctx.sock, ctx.jid, 'ᴛᴇᴋꜱ ᴍᴀᴋꜱɪᴍᴀʟ 1.500 ᴋᴀʀᴀᴋᴛᴇʀ.', ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const rawAudioBuffer = await fetchAudio(ctx, text)

      // Proses konversi MP3 ke Opus (.ogg) via FFmpeg agar support internal player WhatsApp
      const _fs = await import('fs')
      const _path = await import('path')
      const _os = await import('os')
      const { execSync } = await import('child_process')

      const tmpDir = _os.default?.tmpdir?.() || '/tmp'
      const uniqueId = Date.now()
      const tmpInMp3 = _path.default.join(tmpDir, `tts_${uniqueId}.mp3`)
      const tmpOutOgg = _path.default.join(tmpDir, `tts_${uniqueId}.ogg`)

      let finalAudioBuffer = rawAudioBuffer
      let isConverted = false

      try {
        _fs.writeFileSync(tmpInMp3, rawAudioBuffer)
        // Convert ke Codec libopus (Standar Voice Note WhatsApp)
        execSync(`ffmpeg -y -i "${tmpInMp3}" -c:a libopus -ac 1 -ar 48000 "${tmpOutOgg}"`, { stdio: 'ignore', timeout: 20000 })
        
        if (_fs.existsSync(tmpOutOgg)) {
          finalAudioBuffer = _fs.readFileSync(tmpOutOgg)
          isConverted = true
        }
      } catch (ffError) {
        console.error("FFmpeg konversi audio TTS gagal, mencoba mengirim berkas asli:", ffError)
      } finally {
        try { _fs.unlinkSync(tmpInMp3) } catch {}
        try { _fs.unlinkSync(tmpOutOgg) } catch {}
      }

      // Kirim audio ke WhatsApp
      if (isConverted) {
        // Dikirim sebagai VN (Voice Note) yang bisa langsung di-play otomatis
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            audio: finalAudioBuffer,
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true
          },
          { quoted: ctx.msg }
        )
      } else {
        // Fallback pakai fungsi bawaan bot kamu kalau FFmpeg di panel bermasalah
        await ctx.sendAudio(ctx.sock, ctx.jid, finalAudioBuffer, false)
      }

    } catch (error) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ɢᴏᴏɢʟᴇ ᴛᴛꜱ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
