//---------------------[ PLUGIN: SEARCH / GORE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'gore',
  aliases: ['nsfwgore', 'seegore', 'goresound'],
  description: '𝗠𝗲𝗻𝗰𝗮𝗿𝗶 𝗸𝗼𝗻𝘁𝗲𝗻 𝘃𝗶𝗱𝗲𝗼 𝗴𝗼𝗿𝗲 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝗽𝗲𝗻𝗰𝗮𝗿𝗶𝗮𝗻 𝗱𝗮𝗻 𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴 𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺𝗸𝗮𝗻 𝗳𝗶𝗹𝗲 𝘃𝗶𝗱𝗲𝗼',
  emoji: '🩸',
  category: 'search',
  categoryLabel: '𝗦𝗘𝗔𝗥𝗖𝗛',
  categoryEmoji: '🔍',
  isOwner: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  isBotAdmin: false,
  needsQuoted: false,
  cooldown: 0,
  onAllMessages: false,

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config }: PluginCtx) {
    if (!text) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\n... ᴄᴏɴᴛᴏʜ: `.gore decapitation`', msg)
    }

    await reactLoading()
    try {
      const urlApi = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/gore?q=${encodeURIComponent(text)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const { data } = await axios.get(urlApi)

      if (!data.status || !data.data || !data.data.url) {
        return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴋᴏɴᴛᴇɴ ɢᴏʀᴇ ᴀᴛᴀᴜ ᴠɪᴅᴇᴏ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.*', msg)
      }

      const goreData = data.data

      const captionPesan = `> 乂 *ɢᴏʀᴇ ꜱᴇᴀʀᴄʜ*\n\n` +
                           `• *ᴛɪᴛʟᴇ:* *${goreData.title.toUpperCase()}*\n` +
                           `• *ᴀᴜᴛʜᴏʀ:* *${goreData.author.toUpperCase()}*\n` +
                           `• *ᴠɪᴇᴡꜱ:* *${goreData.views.toUpperCase()}*\n\n` +
                           `*ᴄɴ:* *ꜱᴜᴄᴄᴇꜱ|ꜰᴜʟʟʏ ꜰᴇᴛᴄʜᴇᴅ ᴀɴᴅ ᴅᴏᴡɴʟᴏᴀᴅᴇᴅ ꜰʀᴏᴍʀᴏᴡ ꜱᴇᴇɢᴏʀᴇ ꜱᴇᴀʀᴄʜ ᴇɴɢɪɴᴇ.*`

      const rahasiaPesanPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

      const kutipanPalsuInteraktifLiveLocation = {
        key: {
          fromMe: false,
          participant: '0@s.whatsapp.net',
          remoteJid: jid,
          id: 'ELYNN_GORE_STREAM_CORE_' + process.hrtime.bigint().toString(36).toUpperCase()
        },
        message: {
          messageContextInfo: {
            messageSecret: rahasiaPesanPalsuBuffer,
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          liveLocationMessage: {
            degreesLatitude: -6.966667,
            degreesLongitude: 112.65,
            accuracyInMeters: 999,
            speedInKmh: 0,
            degreesClockwiseFromMagneticNorth: 0,
            caption: `🚨 𝙒𝘼core𝙉𝙄𝙉𝙂: 𝙀𝙓𝙏𝙍𝙀𝙈𝙀 𝙂𝙊𝙍𝙀 𝘿𝙀𝙏𝙀𝘾𝙏𝙀𝘿`,
            sequenceNumber: 1,
            timeOffset: 0,
            jpegThumbnail: Buffer.alloc(0),
            contextInfo: {}
          }
        }
      }

      await sock.sendMessage(jid, {
        video: { url: goreData.url },
        caption: captionPesan,
        mimetype: 'video/mp4',
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        }
      }, { quoted: kutipanPalsuInteraktifLiveLocation })

    } catch (err: any) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
