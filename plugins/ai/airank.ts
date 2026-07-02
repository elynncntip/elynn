//---------------------[ PLUGIN: AI / AIRANK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import * as cheerio from 'cheerio'

async function getAndParseLeaderboard(axios: any) {
  const url = 'https://artificialanalysis.ai/leaderboards/models'
  try {
    const { data: htmlContent } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    })

    const $ = cheerio.load(htmlContent)
    const dataList: any[] = []

    $('tbody tr').each((index, element) => {
      const row = $(element)
      const modelNameElement = row.find("td[style*='position:sticky']")
      if (modelNameElement.length === 0) return

      const modelName = modelNameElement.text().trim()
      const columns = row.find('td')

      if (columns.length >= 6) {
        const contextWindow = $(columns[1]).text().trim()
        const creator = $(columns[2]).text().trim()
        const intelligenceIndex = $(columns[3]).text().trim()
        const price = $(columns[4]).text().trim()
        const speed = $(columns[5]).text().trim()

        dataList.push({
          modelName,
          contextWindow,
          creator,
          intelligenceIndex,
          price,
          speed
        })
      }
    })
    return dataList
  } catch (error: any) {
    throw error
  }
}

const plugin: PluginDef = {
  command: 'airank',
  aliases: ['aileaderboard', 'airanking', 'modelrank'],
  description: '𝗠𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗿𝗮𝗻𝗸𝗶𝗻𝗴 𝗽𝗲𝗿𝗳𝗼𝗿𝗺𝗮 𝗺𝗼𝗱𝗲𝗹-𝗺𝗼𝗱𝗲𝗹 𝗸𝗲𝗰𝗲𝗿𝗱𝗮𝘀𝗮𝗻 𝗯𝘂𝗮𝘁𝗮𝗻 𝗱𝘂𝗻𝗶𝗮',
  emoji: '📊',
  category: 'ai',
  categoryLabel: '𝗔𝗜',
  categoryEmoji: '🧠',
  isOwner: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  isBotAdmin: false,
  needsQuoted: false,
  cooldown: 0,
  onAllMessages: false,

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config }: PluginCtx) {
    await reactLoading()
    try {
      const limit = text ? parseInt(text, 10) : 10
      if (text && isNaN(limit)) {
        return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\n**ᴄᴏɴᴛᴏʜ**: `.airank 5`', msg)
      }

      const leaderboardData = await getAndParseLeaderboard(axios)
      if (leaderboardData.length === 0) {
        return await reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴇᴋꜱᴛʀᴀᴋ ᴅᴀᴛᴀ ʟᴇᴀᴅᴇʀʙᴏᴀʀᴅ.*', msg)
      }

      const limitedData = leaderboardData.slice(0, limit)
      let captionPesan = `> 乂 *ᴀɪ ᴍᴏᴅᴇʟ ʟᴇᴀᴅᴇʀʙᴏᴀʀᴅ*\n\n`

      for (let i = 0; i < limitedData.length; i++) {
        const model = limitedData[i]
        captionPesan += `*${i + 1}. ${model.modelName.toUpperCase()}*\n` +
                        `• *ᴄʀᴇᴀᴛᴏʀ:* *${model.creator.toUpperCase()}*\n` +
                        `• *ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ ɪɴᴅᴇx:* *${model.intelligenceIndex.toUpperCase()}*\n` +
                        `• *ᴄᴏɴᴛᴇxᴛ ᴡɪɴᴅᴏᴡ:* *${model.contextWindow.toUpperCase()}*\n` +
                        `• *ᴘʀɪᴄᴇ:* *${model.price.toUpperCase()}*\n` +
                        `• *ꜱᴘᴇᴇᴅ:* *${model.speed.toUpperCase()}*\n\n`
      }

      const rahasiaPesanPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
      const kutipanPalsuInteraktifDokumen = {
        key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: jid, id: 'ELYNN_AI_RANKING_DATA_' + process.hrtime.bigint().toString(36).toUpperCase() },
        message: {
          messageContextInfo: { messageSecret: rahasiaPesanPalsuBuffer, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          documentMessage: {
            url: 'https://mmg.whatsapp.net/d/f/Amz.enc',
            mimetype: 'application/pdf',
            title: `📊 𝘼𝙍𝙏𝙄𝙁𝙄𝘾𝙄章𝘼𝙇 𝘼𝙉𝘼𝙇𝙔𝙎𝙄𝙎 𝙈𝙊𝘿𝙀𝙇𝙎`,
            pageCount: limit,
            fileLength: '888888',
            fileName: `📈 ᴀɪ_ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ_ʟᴇᴀᴅᴇʀʙᴏᴀʀᴅ.ᴘᴅꜰ`,
            jpegThumbnail: Buffer.alloc(0)
          }
        }
      }

      await sock.sendMessage(jid, {
        text: captionPesan,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
        }
      }, { quoted: kutipanPalsuInteraktifDokumen })

    } catch (err: any) {
      await reply(sock, jid, `> ❌ *... ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
