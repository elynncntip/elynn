//---------------------[ PLUGIN: GROUP / RVO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function unwrapMediaMessage(message: any) {
  let current = message

  for (let depth = 0; current && depth < 12; depth++) {
    if (current.ephemeralMessage?.message) {
      current = current.ephemeralMessage.message
      continue
    }
    if (current.viewOnceMessage?.message) {
      current = current.viewOnceMessage.message
      continue
    }
    if (current.viewOnceMessageV2?.message) {
      current = current.viewOnceMessageV2.message
      continue
    }
    if (current.viewOnceMessageV2Extension?.message) {
      current = current.viewOnceMessageV2Extension.message
      continue
    }
    if (current.documentWithCaptionMessage?.message) {
      current = current.documentWithCaptionMessage.message
      continue
    }
    break
  }

  return current || null
}

function getQuotedMedia(message: any) {
  const unwrapped = unwrapMediaMessage(message)
  if (!unwrapped) return null

  if (unwrapped.imageMessage) {
    return {
      message: unwrapped.imageMessage,
      downloadType: 'image',
      sendType: 'image'
    }
  }

  if (unwrapped.videoMessage) {
    return {
      message: unwrapped.videoMessage,
      downloadType: 'video',
      sendType: 'video'
    }
  }

  if (unwrapped.audioMessage) {
    return {
      message: unwrapped.audioMessage,
      downloadType: 'audio',
      sendType: 'audio'
    }
  }

  return null
}

const command: PluginDef = {
  command: 'rvo',
  aliases: ['readviewonce', 'readvo', 'openvo'],
  description: '𝗯𝘂𝗸𝗮 𝘂𝗹𝗮𝗻𝗴 𝗺𝗲𝗱𝗶𝗮 𝘃𝗶𝗲𝘄-𝗼𝗻𝗰𝗲 𝘆𝗮𝗻𝗴 𝗱𝗶𝗿𝗲𝗽𝗹𝘆',
  emoji: '👁️',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  needsQuoted: true,

  async run(ctx: PluginCtx) {
    const target = getQuotedMedia(ctx.quoted)

    if (!target) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ʀᴇᴘʟʏ ꜰᴏᴛᴏ, ᴠɪᴅᴇᴏ, ᴀᴛᴀᴜ ᴀᴜᴅɪᴏ ꜱᴇᴋᴀʟɪ ʟɪʜᴀᴛ, ʟᴀʟᴜ ᴋᴇᴛɪᴋ *${ctx.prefix}ʀᴠᴏ*.`,
        ctx.msg
      )
      return
    }

    try {
      const { downloadContentFromMessage } = await import('elynn-baileys')
      const stream = await downloadContentFromMessage(target.message, target.downloadType)
      const chunks: Buffer[] = []

      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk))
      }

      const buffer = Buffer.concat(chunks)
      if (!buffer.length) throw new Error('Media view-once kosong atau sudah kedaluwarsa')

      if (target.sendType === 'image') {
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            image: buffer,
            caption: target.message.caption || ''
          },
          { quoted: ctx.msg }
        )
        return
      }

      if (target.sendType === 'video') {
        await ctx.sock.sendMessage(
          ctx.jid,
          {
            video: buffer,
            caption: target.message.caption || '',
            mimetype: target.message.mimetype || 'video/mp4'
          },
          { quoted: ctx.msg }
        )
        return
      }

      await ctx.sock.sendMessage(
        ctx.jid,
        {
          audio: buffer,
          ptt: !!target.message.ptt,
          mimetype: target.message.mimetype || 'audio/ogg; codecs=opus'
        },
        { quoted: ctx.msg }
      )
    } catch (error: any) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴀɢᴀʟ ᴍᴇᴍʙᴜᴋᴀ ᴍᴇᴅɪᴀ ᴠɪᴇᴡ-ᴏɴᴄᴇ: ${error?.message || 'ᴍᴇᴅɪᴀ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴜɴᴅᴜʜ'}.`,
        ctx.msg
      )
    }
  }
}

export default command
