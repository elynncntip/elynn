//---------------------[ PLUGIN: TOOLS / EMOJIGIF ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'emojigif',
  aliases: ['emoji2gif', 'gifemoji'],
  description: '𝘂𝗯𝗮𝗵 𝗲𝗺𝗼𝗷𝗶 𝗺𝗲𝗻𝗷𝗮𝗱𝗶 𝗚𝗜𝗙 𝗮𝗻𝗶𝗺𝗮𝘀𝗶',
  emoji: '😀',
  category: 'tools',
  cooldown: 3000,
  async run(ctx: PluginCtx) {
    const emoji = String(ctx.text || '').trim()

    if (!emoji) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `😀 *ᴇᴍᴏᴊɪ ᴛᴏ ɢɪꜰ*\n\nᴍᴀꜱᴜᴋᴋᴀɴ ꜱᴀᴛᴜ ᴇᴍᴏᴊɪ.\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}ᴇᴍᴏᴊɪɢɪꜰ 😎*`,
        ctx.msg
      )
      return
    }

    await ctx.reactLoading()
    try {
      const base = String(ctx.config?.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
      const apiUrl = `${base}/tools/emojigif?emoji=${encodeURIComponent(emoji)}`
      const response = await ctx.axios.get(apiUrl, {
        responseType: 'arraybuffer',
        timeout: 120000
      })
      const contentType = String(response.headers?.['content-type'] || 'image/gif').toLowerCase()
      const buffer = Buffer.from(response.data)

      if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
        const parsed = JSON.parse(buffer.toString('utf8'))
        throw new Error(parsed?.message || parsed?.error || 'Endpoint tidak mengembalikan file GIF langsung')
      }
      if (buffer.length < 100) throw new Error('File GIF kosong atau tidak valid')

      // Proses konversi via FFmpeg agar support GIF Playback WhatsApp
      const _fs = await import('fs')
      const _path = await import('path')
      const _os = await import('os')
      const { execSync } = await import('child_process')

      const tmpDir = _os.default?.tmpdir?.() || '/tmp'
      const uniqueId = Date.now()
      const tmpInGif = _path.default.join(tmpDir, `emoji_${uniqueId}.gif`)
      const tmpOutMp4 = _path.default.join(tmpDir, `emoji_${uniqueId}.mp4`)

      let finalBuffer = buffer
      let useVideo = false

      try {
        _fs.writeFileSync(tmpInGif, buffer)
        // Convert GIF murni ke MP4 H264 YUV420P
        execSync(`ffmpeg -y -i "${tmpInGif}" -pix_fmt yuv420p -c:v libx264 -crf 20 -an "${tmpOutMp4}"`, { stdio: 'ignore', timeout: 20000 })
        
        if (_fs.existsSync(tmpOutMp4)) {
          finalBuffer = _fs.readFileSync(tmpOutMp4)
          useVideo = true
        }
      } catch (ffError) {
        console.error("FFmpeg konversi emojigif gagal, fallback ke dokumen mentah:", ffError)
      } finally {
        try { _fs.unlinkSync(tmpInGif) } catch {}
        try { _fs.unlinkSync(tmpOutMp4) } catch {}
      }

      if (useVideo) {
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            video: finalBuffer,
            gifPlayback: true,
            caption: `😀 *ᴇᴍᴏᴊɪ ɢɪꜰ ʙᴇʀʜᴀꜱɪʟ*\n\nᴇᴍᴏᴊɪ: ${emoji}`
          },
          { quoted: ctx.msg }
        )
      } else {
        // Jika FFmpeg panel bermasalah, kirim sebagai berkas dokumen GIF (bisa diunduh manual)
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            document: finalBuffer,
            mimetype: 'image/gif',
            fileName: `emoji_${Date.now()}.gif`,
            caption: `😀 *ᴇᴍᴏᴊɪ ɢɪꜰ ʙᴇʀʜᴀꜱɪʟ (ꜰɪʟᴇ)*\n\nᴇᴍᴏᴊɪ: ${emoji}`
          },
          { quoted: ctx.msg }
        )
      }

    } catch (error) {
      const detail = error?.response?.data?.message || error?.response?.data?.error || error?.message || String(error)
      await ctx.reply(ctx.sock, ctx.jid, `ᴇᴍᴏᴊɪ ɢɪꜰ ɢᴀɢᴀʟ: ${detail}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
