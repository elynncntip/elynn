//---------------------[ PLUGIN: GROUP / TOTAG ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'

function guide(prefix: string) {
  return [
    '> ⬣ ʀᴇᴘʟʏ ᴛᴇᴋꜱ, ꜱᴛɪᴋᴇʀ, ꜰᴏᴛᴏ, ᴠɪᴅᴇᴏ, ᴀᴜᴅɪᴏ, ᴀᴛᴀᴜ ᴅᴏᴋᴜᴍᴇɴ.',
    `> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}totag\``,
    `> ⬡ ᴛᴇᴋꜱ : \`${prefix}totag halo semuanya\``
  ].join('\n')
}

function addHiddenMentions(content: any, mentions: string[]) {
  const wrappers = new Set([
    'ephemeralMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'documentWithCaptionMessage'
  ])

  let container = content
  for (let depth = 0; depth < 8; depth++) {
    const type = Object.keys(container || {}).find(key => key !== 'messageContextInfo')
    if (!type) throw new Error('FORMAT PESAN TIDAK BISA DITERUSKAN')

    const payload = container[type]
    if (wrappers.has(type) && payload?.message) {
      container = payload.message
      continue
    }

    if (type === 'conversation' && typeof payload === 'string') {
      delete container.conversation
      container.extendedTextMessage = {
        text: payload,
        contextInfo: { mentionedJid: mentions }
      }
      return content
    }

    if (!payload || typeof payload !== 'object') {
      throw new Error('FORMAT PESAN TIDAK BISA DITERUSKAN')
    }

    const existing = Array.isArray(payload.contextInfo?.mentionedJid)
      ? payload.contextInfo.mentionedJid
      : []
    payload.contextInfo = {
      ...(payload.contextInfo || {}),
      mentionedJid: [...new Set([...existing, ...mentions])]
    }
    return content
  }

  throw new Error('FORMAT PESAN TERLALU DALAM')
}

const plugin: PluginDef = {
  command: 'totag',
  aliases: [],
  description: '𝗧𝗲𝗿𝘂𝘀𝗸𝗮𝗻 𝘁𝗲𝗸𝘀 𝗮𝘁𝗮𝘂 𝗺𝗲𝗱𝗶𝗮 𝗱𝗲𝗻𝗴𝗮𝗻 𝗵𝗶𝗱𝗱𝗲𝗻 𝘁𝗮𝗴 𝘀𝗲𝗺𝘂𝗮 𝗮𝗻𝗴𝗴𝗼𝘁𝗮',
  emoji: '📢',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, msg, text, prefix, reply } = ctx
    const participants = ctx.groupParticipants || (await sock.groupMetadata(jid)).participants || []
    const mentions = ctx.getParticipantMentionJids(participants)

    if (ctx.quotedMessageInfo) {
      const forwardContent = ctx.generateForwardMessageContent(ctx.quotedMessageInfo, true)
      const contentWithMentions = addHiddenMentions(forwardContent, mentions)
      const generated = ctx.generateWAMessageFromContent(
        jid,
        ctx.proto.Message.fromObject(contentWithMentions),
        {
          userJid: sock.user?.id || sock.user?.jid,
          quoted: msg
        }
      )

      await sock.relayMessage(jid, generated.message, { messageId: generated.key.id })
      return
    }

    const pesan = (text || '').trim()
    if (!pesan) return reply(sock, jid, guide(prefix), msg)

    await sock.sendMessage(jid, { text: pesan, mentions }, { quoted: msg })
  }
}

export default plugin
