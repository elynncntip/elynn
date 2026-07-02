//---------------------[ PLUGIN: DOWNLOAD / FACEBOOK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'fb',
  aliases: ['facebook', 'fbdl'],
  description: '𝗠𝗲𝗻𝗴𝗮𝗺𝗯𝗶𝗹 𝗸𝗼𝗻𝘁𝗲𝗻 𝘃𝗶𝗱𝗲𝗼 𝗱𝗮𝗿𝗶 𝗙𝗮𝗰𝗲𝗯𝗼𝗼𝗸 𝗱𝗲𝗻𝗴𝗮𝗻 𝗽𝗶𝗹𝗶𝗵𝗮𝗻 𝗿𝗲𝘀𝗼𝗹𝘂𝘀𝗶 𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀',
  emoji: '🔵',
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

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config, prefix }: PluginCtx) {
    if (!text) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.fb https://www.facebook.com/share/r/176Gd2Y3F5/`', msg)
    }

    const args = text.trim().split(' ')
    const urlMedia = args[0]
    const kualitasDipilih = args[1] ? args[1].toUpperCase() : null

    if (kualitasDipilih === 'SD' || kualitasDipilih === 'HD') {
      await reactLoading()
      try {
        const urlApi = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/fb?url=${encodeURIComponent(urlMedia)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
        const { data } = await axios.get(urlApi)

        if (!data.status || !data.data || data.data.length === 0) {
          return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴠɪᴅᴇᴏ ꜰᴀᴄᴇʙᴏᴏᴋ.*', msg)
        }

        const targetVideo = data.data.find((v: any) => v.quality === kualitasDipilih)
        if (!targetVideo) {
          return await reply(sock, jid, `> ❌ *ᴋᴜᴀʟɪᴛᴀꜱ ${kualitasDipilih} ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.*`, msg)
        }

        const captionPesan = `> 乂 *ꜰᴀᴄᴇʙᴏᴏᴋ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n• *ꜱᴏᴜʀᴄᴇ:* ${urlMedia}\n• *ǫᴜᴀʟɪᴛʏ:* *${kualitasDipilih}*`

        const waktuSaatIni = new Date()
        const waktuMulaiAcaraPalsu = new Date(waktuSaatIni.getTime() - 30 * 60 * 1000)
        const waktuSelesaiAcaraPalsu = new Date(waktuSaatIni.getTime() + 48 * 60 * 60 * 1000)
        const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

        const kutipanPalsuInteraktifAcara = {
          key: {
            fromMe: false,
            participant: '0@s.whatsapp.net',
            remoteJid: jid,
            id: 'ELYNN_FB_DOWNLOAD_AUTOMATION_' + process.hrtime.bigint().toString(36).toUpperCase()
          },
          message: {
            messageContextInfo: {
              messageSecret: rahasiaPesanAcaraPalsuBuffer,
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            eventMessage: {
              name: `🔵 *𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞 𝗠𝗘𝗗𝗜𝗔 𝗦𝗘𝗥𝗩𝗘𝗥*`,
              description: `📢 ǫᴜᴀʟɪᴛʏ: ${kualitasDipilih}\n📅 ꜰʙ ᴅᴏᴡ2ɴʟᴏᴀᴅᴇʀ ꜱʏ─ᴛᴇᴍ`,
              startTime: Math.floor(waktuMulaiAcaraPalsu.getTime() / 1000),
              endTime: Math.floor(waktuSelesaiAcaraPalsu.getTime() / 1000),
              isCanceled: false,
              extraGuestsAllowed: true,
              location: {
                name: `ꜰᴀᴄᴇʙᴏᴏᴋ ɪɴꜰʀᴀꜱᴛʀᴜᴄᴛᴜʀᴇ`,
                address: `ʜᴛᴛᴘꜱ://ꜰᴀᴄᴇʙᴏᴏᴋ.ᴄᴏᴍ`
              }
            }
          }
        }

        await sock.sendMessage(jid, {
          video: { url: targetVideo.url },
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

      } catch (err: any) {
        await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
      } finally {
        await reactDone()
      }
      return
    }

    await reactLoading()
    try {
      const urlApi = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/fb?url=${encodeURIComponent(urlMedia)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const { data } = await axios.get(urlApi)

      if (!data.status || !data.data || data.data.length === 0) {
        return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴠɪᴅᴇᴏ.*', msg)
      }

      const daftarKualitas = data.data
      const sectionsRows = daftarKualitas.map((video: any) => {
        return {
          title: `➔ ǫᴜᴀʟɪᴛʏ : ${video.quality}`,
          description: `ᴅᴏᴡ2ɴʟᴏᴀᴅ ᴠɪᴅᴇᴏ ꜰᴀᴄᴇʙᴏᴏᴋ ᴅᴇɴɢᴀɴ ʀᴇꜱᴏʟᴜꜱɪ ${video.quality}`,
          id: `${prefix}fb ${urlMedia} ${video.quality.toLowerCase()}`
        }
      })

      const waktuSaatIni = new Date()
      const waktuMulaiAcaraPalsu = new Date(waktuSaatIni.getTime() - 30 * 60 * 1000)
      const waktuSelesaiAcaraPalsu = new Date(waktuSaatIni.getTime() + 48 * 60 * 60 * 1000)
      const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))

      const kutipanPalsuInteraktifAcara = {
        key: {
          fromMe: false,
          participant: '0@s.whatsapp.net',
          remoteJid: jid,
          id: 'ELYNN_FB_LIST_AUTOMATION_' + process.hrtime.bigint().toString(36).toUpperCase()
        },
        message: {
          messageContextInfo: {
            messageSecret: rahasiaPesanAcaraPalsuBuffer,
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          eventMessage: {
            name: `🔵 *𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞 𝗤𝗨𝗔𝗟𝗜𝗧𝗬 𝗦𝗘𝗟𝗘𝗖𝗧𝗢𝗥*`,
            description: `📢 ꜱᴇʟᴇᴄᴛ ᴍᴇᴅɪᴀ ʀᴇꜱᴏ2ʟᴜᴛɪᴏɴ\n📅 ꜰʙ ᴅᴏᴡ2ɴʟᴏᴀᴅᴇʀ ꜱʏ─ᴛᴇᴍ`,
            startTime: Math.floor(waktuMulaiAcaraPalsu.getTime() / 1000),
            endTime: Math.floor(waktuSelesaiAcaraPalsu.getTime() / 1000),
            isCanceled: false,
            extraGuestsAllowed: true,
            location: {
              name: `ꜰᴀᴄᴇʙᴏᴏᴋ ɪɴꜰʀᴀꜱᴛʀᴜᴄᴛᴜʀᴇ`,
              address: `ʜᴛᴛᴘꜱ://ꜰᴀᴄᴇʙᴏᴏᴋ.ᴄᴏᴍ`
            }
          }
        }
      }

      const dataJsonSeksiSpreesheet = JSON.stringify({
        title: '⚙️ ꜱᴇʟᴇᴄᴛ ǫᴜᴀʟɪᴛʏ',
        sections: [
          {
            title: 'ᴀᴠᴀɪʟᴀʙʟᴇ ʀᴇꜱᴏʟᴜᴛɪᴏɴ',
            highlight_label: 'ᴘᴏᴘᴜʟᴀʀ',
            rows: sectionsRows
          }
        ]
      })

      const nativeFlowMessagePayload = {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            interactiveMessage: {
              header: { hasMediaAttachment: false },
              body: { text: `> 乂 *𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞 𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥*\n\nꜱɪʟᴀʜᴋᴀɴ ᴘɪʟɪʜ ʀᴇꜱᴏʟᴜꜱɪ ᴠɪᴅᴇᴏ ʏᴀɴɢ ɪɴɢɪɴ ᴀɴᴅᴀ ᴅᴏᴡɴʟᴏᴀᴅ ᴘᴀᴅᴀ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ.` },
              footer: { text: `✦ ${config.botName} — ꜰᴀᴄᴇʙᴏᴏᴋ ᴍᴇᴅɪᴀ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: dataJsonSeksiSpreesheet
                  }
                ]
              }
            }
          }
        }
      }

      await sock.relayMessage(jid, nativeFlowMessagePayload, { messageId: 'ELYNN' + process.hrtime.bigint().toString(36).toUpperCase(), quoted: kutipanPalsuInteraktifAcara })
    } catch (err: any) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
