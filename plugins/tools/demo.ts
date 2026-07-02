//---------------------[ PLUGIN: TOOLS / DEMO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'demoplugin',
  aliases: ['dp'],
  description: '𝗱𝗲𝗺𝗼 𝗳𝘂𝗹𝗹 𝗳𝗶𝘁𝘂𝗿 𝗽𝗹𝘂𝗴𝗶𝗻',
  emoji: '🧪',
  category: 'tools',
  categoryLabel: '𝗧𝗢𝗢𝗟𝗦',
  categoryEmoji: '🧰',

  async run(ctx: PluginCtx) {
    const {
      sock, jid, msg, sender, text, prefix, args,
      reply, sendImage, sendSticker,
      generateWAMessageFromContent, fakeEventCombo, proto,
      quoted, quotedText, quotedSender, quotedType,
      reactLoading, reactDone,
      setPrefix,
      config, axios,
      getUser, isRegistered,
    } = ctx

    await reactLoading()


    if (quoted) {
      await reply(sock, jid,
        `> ⬡ *ǫᴜᴏᴛᴇᴅ ᴅᴇᴛᴇᴄᴛᴇᴅ!*\n│ ᴛʏᴘᴇ: \`${quotedType}\`\n│ ꜰʀᴏᴍ: @${quotedSender?.split('@')[0]}\n│ ᴛᴇxᴛ: ${quotedText || '(ɴᴏ ᴛᴇxᴛ)'}`,
        msg
      )
    }


    const subCmd = args[0]?.toLowerCase()

    if (subCmd === 'button') {
      const msgOut = generateWAMessageFromContent(jid, {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            interactiveMessage: {
              body: { text: `> 🧪 *ᴅᴇᴍᴏ ʙᴜᴛᴛᴏɴ ᴘʟᴜɢɪɴ*\n\nᴘɪʟɪʜ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ:` },
              footer: { text: `${config.botName} — Plugin System` },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: '📋 Lihat Menu',
                      id: `${prefix}menu`
                    })
                  },
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: '🏓 Ping Bot',
                      id: `${prefix}ping`
                    })
                  }
                ]
              }
            }
          }
        }
      }, { quoted: fakeEventCombo, userJid: sock.user.jid })

      await sock.relayMessage(jid, msgOut.message, { messageId: msgOut.key.id })
      await reactDone()
      return
    }


    if (subCmd === 'setprefix' && args[1]) {
      setPrefix(args[1])
      await reply(sock, jid, `> ⬡ ᴘʀᴇꜰɪx ʙᴇʀʜᴀꜱɪʟ ᴅɪᴜʙᴀʜ ᴋᴇ: \`${args[1]}\``, msg)
      await reactDone()
      return
    }


    await reply(sock, jid,
      `> ⬡ *ᴅᴇᴍᴏ ᴘʟᴜɢɪɴ — ꜰᴜʟʟ ᴀᴄᴄᴇꜱꜱ*\n\n` +
      `│ \`${prefix}demoplugin button\` — ᴋɪʀɪᴍ ʙᴜᴛᴛᴏɴ ɪɴᴛᴇʀᴀᴋᴛɪꜰ\n` +
      `│ \`${prefix}demoplugin setprefix !\` — ᴜʙᴀʜ ᴘʀᴇꜰɪx ᴊᴀᴅɪ !\n` +
      `│ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʟᴀʟᴜ \`${prefix}demoplugin\` — ʙᴀᴄᴀ ǫᴜᴏᴛᴇᴅ\n\n` +
      `> ⬡ ᴘʟᴜɢɪɴ ʙɪꜱᴀ ᴘᴀᴋᴀɪ: ʙᴜᴛᴛᴏɴ, ʀɪᴄʜ, ɪᴍᴀɢᴇ, ᴠɪᴅᴇᴏ, ꜱᴛɪᴄᴋᴇʀ, ꜱᴇᴛᴘʀᴇꜰɪx, ʀᴘɢ ᴅʙ, ᴅᴀɴ ꜱᴇᴍᴜᴀ ᴄᴛx.`,
      msg
    )

    await reactDone()
  }
}

export default plugin
