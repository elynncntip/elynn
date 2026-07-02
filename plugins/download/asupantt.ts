//---------------------[ PLUGIN: DOWNLOAD / ASUPANTT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'asupan',
  aliases: ['tiktokasupan', 'ttasupan'],
  description: '𝗠𝗲𝗻𝗴𝗮𝗺𝗯𝗶𝗹 𝗸𝗼𝗻𝘁𝗲𝗻 𝘃𝗶𝗱𝗲𝗼 𝗮𝘀𝘂𝗽𝗮𝗻 𝗱𝗮𝗿𝗶 𝘂𝘀𝗲𝗿𝗻𝗮𝗺𝗲 𝗧𝗶𝗸𝘁𝗼𝗸',
  emoji: '🐱',
  category: 'downloader',
  categoryLabel: '𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥',
  categoryEmoji: '📥',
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
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.asupan hosico_cat`', msg)
    }

    await reactLoading()
    try {
      const urlApi = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/asupan?username=${encodeURIComponent(text)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const { data } = await axios.get(urlApi)

      if (!data.status) {
        return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴠɪᴅᴇᴏ.*', msg)
      }

      const videoData = data.data
      const stats = videoData.statistic

      const captionPesan = `> 乂 *ᴛɪᴋᴛᴏᴋ ᴀꜱᴜᴘᴀɴ*\n\n` +
                           `• *ᴀᴜᴛʜᴏʀ:* *${videoData.author.nickname.toUpperCase()}* (@${videoData.author.uniqueId})\n` +
                           `• *ʟɪᴋᴇꜱ:* *${stats.likes.toLocaleString('id-ID')}*\n` +
                           `• *ᴠɪᴇᴡꜱ:* *${stats.views.toLocaleString('id-ID')}*\n\n` +
                           `*ᴄᴀᴘᴛɪᴏɴ:*\n${videoData.caption || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴄᴀᴘᴛɪᴏɴ.'}`

      const waktuSaatIni = new Date()
      const waktuMulaiAcaraPalsu = new Date(waktuSaatIni.getTime() - 30 * 60 * 1000)
      const waktuSelesaiAcaraPalsu = new Date(waktuSaatIni.getTime() + 48 * 60 * 60 * 1000)
      const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

      const kutipanPalsuInteraktifAcara = {
        key: {
          fromMe: false,
          participant: '0@s.whatsapp.net',
          remoteJid: jid,
          id: 'ELYNN_TIKTOK_ASUPAN_FETCH_' + process.hrtime.bigint().toString(36).toUpperCase()
        },
        message: {
          messageContextInfo: {
            messageSecret: rahasiaPesanAcaraPalsuBuffer,
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          eventMessage: {
            name: `📱 *${videoData.author.nickname.toUpperCase()} 𝗔𝗦𝗨𝗣𝗔𝗡*`,
            description: `📢 ɪᴅ: ${videoData.id}\n📅 ᴛɪᴋᴛᴏᴋ ꜰᴇᴇᴅᴇʀ ꜱʏ─ᴛᴇᴍ`,
            startTime: Math.floor(waktuMulaiAcaraPalsu.getTime() / 1000),
            endTime: Math.floor(waktuSelesaiAcaraPalsu.getTime() / 1000),
            isCanceled: false,
            extraGuestsAllowed: true,
            location: {
              name: `ᴛɪᴋᴛᴏᴋ ɪɴꜰʀᴀꜱᴛʀᴜᴄᴛᴜʀᴇ`,
              address: `ʜᴛᴛᴘꜱ://ᴛɪᴋᴛᴏᴋ.ᴄᴏᴍ`
            }
          }
        }
      }

      await sock.sendMessage(jid, {
        video: { url: videoData.video.url },
        caption: captionPesan,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        }
      }, { quoted: kutipanPalsuInteraktifAcara })

    } catch (err) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
