//---------------------[ PLUGIN: DOWNLOAD / YTPOST ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'ytpost',
  aliases: ['youtube-post', 'ytcommunity'],
  description: '𝗠𝗲𝗻𝗴𝗮𝗺𝗯𝗶𝗹 𝗸𝗼𝗻𝘁𝗲𝗻 𝗱𝗮𝗿𝗶 𝘁𝗮𝗯 𝗸𝗼𝗺𝘂𝗻𝗶𝘁𝗮𝘀 𝗬𝗼𝘂𝗧𝘂𝗯𝗲 𝗱𝗲𝗻𝗴𝗮𝗻 𝗴𝗮𝘆𝗮 𝘁𝗲𝗸𝘀 𝘀𝗺𝗮𝗹𝗹 𝗰𝗮𝗽𝘀 𝗱𝗮𝗻 𝗸𝘂𝘁𝗶𝗽𝗮𝗻 𝗽𝗮𝗹𝘀𝘂 𝗶𝗻𝘁𝗲𝗿𝗮𝗸𝘁𝗶𝗳',
  emoji: '🌐',
  category: 'downloader',
  categoryLabel: '𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥',
  categoryEmoji: '📥',
  isOwner: false,
  needsQuoted: false,

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config }: PluginCtx) {
    if (!text || !text.includes('youtube.com/post/')) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.ytpost https://www.youtube.com/post/UgkxgtfViWZ8FVDe3YOiLfJ6sz7Nj9Im8ffd`', msg)
    }

    await reactLoading()
    try {
      const urlApi = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/ytpost?url=${encodeURIComponent(text)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const { data } = await axios.get(urlApi)

      if (!data.status) {
        return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴘᴏꜱᴛɪɴɢᴀɴ.*', msg)
      }

      const post = data.data
      const mediaList = post.medias || []

      const captionPesan = `> 乂 *ʏᴛ-ᴄᴏᴍᴍᴜɴɪᴛʏ ᴘᴏꜱᴛ*\n\n` +
                           `• *ᴀᴜᴛʜᴏʀ:* *${post.author.name.toUpperCase()}* (@${post.author.username})\n` +
                           `• *ᴘᴜʙʟɪꜱʜᴇᴅ:* *${post.published.toUpperCase()}*\n\n` +
                           `*ᴄᴀᴘᴛɪᴏɴ:*\n${post.caption || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴄᴀᴘᴛɪᴏɴ.'}`

      const waktuSaatIni = new Date()
      const waktuMulaiAcaraPalsu = new Date(waktuSaatIni.getTime() - 30 * 60 * 1000)
      const waktuSelesaiAcaraPalsu = new Date(waktuSaatIni.getTime() + 48 * 60 * 60 * 1000)
      const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

      const kutipanPalsuInteraktifAcara = {
        key: {
          fromMe: false,
          participant: '0@s.whatsapp.net',
          remoteJid: jid,
          id: 'ELYNN_YOUTUBE_POST_AUTOMATION_FETCH_' + process.hrtime.bigint().toString(36).toUpperCase()
        },
        message: {
          messageContextInfo: {
            messageSecret: rahasiaPesanAcaraPalsuBuffer,
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          eventMessage: {
            name: `🌐 *${post.author.name.toUpperCase()} 𝗖𝗢𝗠𝗠𝗨𝗡𝗜𝗧𝗬*`,
            description: `📢 ᴘᴏꜱᴛ ɪᴅ: ${post.postId}\n📅 ꜰᴇᴇᴅᴇʀ ᴀᴄᴛɪᴠᴇ ꜱʏꜱᴛᴇᴍ`,
            startTime: Math.floor(waktuMulaiAcaraPalsu.getTime() / 1000),
            endTime: Math.floor(waktuSelesaiAcaraPalsu.getTime() / 1000),
            isCanceled: false,
            extraGuestsAllowed: true,
            location: {
              name: `ʏᴏᴜᴛᴜʙᴇ ɪɴꜰʀᴀꜱᴛʀᴜᴄᴛᴜʀᴇ`,
              address: `ʜᴛᴛᴘ://ʏᴏᴜᴛᴜʙᴇ.ᴄᴏᴍ`
            }
          }
        }
      }

      const opsiKonteksMaju = {
        quoted: kutipanPalsuInteraktifAcara,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        }
      }

      if (mediaList.length === 0) {
        await sock.sendMessage(jid, { text: captionPesan }, opsiKonteksMaju)
      } else if (mediaList.length === 1) {
        await sock.sendMessage(jid, {
          image: { url: mediaList[0].url },
          caption: captionPesan
        }, opsiKonteksMaju)
      } else {
        await sock.sendMessage(jid, { text: captionPesan }, opsiKonteksMaju)
        for (const media of mediaList) {
          await sock.sendMessage(jid, {
            image: { url: media.url }
          }, opsiKonteksMaju)
        }
      }
    } catch (err) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
