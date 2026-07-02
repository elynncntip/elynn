//---------------------[ PLUGIN: SEARCH / BRAINLY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { gotScraping } from 'got-scraping'

async function searchBrainly(query: string, limit: number = 5) {
  const url = `https://brainly.com/bff/social-qa/answer-experience-web/api/v1/search?query=${encodeURIComponent(query)}&limit=${limit}&market=id`
  try {
    const response = await gotScraping({
      url: url,
      method: 'GET',
      headers: {
        'accept': '*/*',
        'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        'origin': 'https://brainly.co.id',
        'referer': 'https://brainly.co.id/',
        'sec-ch-ua': '"Chromium";v="127", "Not)A;Brand";v="99", "Microsoft Edge Simulate";v="127"',
        'sec-ch-ua-mobile': '?1',
        'sec-ch-ua-platform': '"Android"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'cross-site'
      }
    })

    const data = JSON.parse(response.body)
    if (!data || !data.success || !data.data) return []
    const results = data.data.results || []

    return results.map((item: any) => {
      const q = item.question
      const a = q?.answer
      const cleanQuestion = q?.content ? q.content.replace(/<[^>]*>/g, '').trim() : ''
      const cleanAnswer = a?.content ? a.content.replace(/<[^>]*>/g, '').replace(/&lt;|&gt;/g, '').trim() : ''
      return {
        questionId: q?.id || null,
        question: cleanQuestion,
        subject: q?.subject?.name || null,
        grade: q?.grade?.name || null,
        answer: cleanAnswer,
        author: a?.author?.nick || null
      }
    })
  } catch (error: any) {
    throw error
  }
}

const plugin: PluginDef = {
  command: 'brainly',
  aliases: ['brly', 'brainlysearch'],
  description: '𝗠𝗲𝗻𝗰𝗮𝗿𝗶 𝗽𝗲𝗿𝘁𝗮𝗻𝘆𝗮𝗮𝗻 𝗱𝗮𝗻 𝗷𝗮𝘄𝗮𝗯𝗮𝗻 𝗱𝗮𝗿𝗶 𝗱𝗮𝘁𝗮𝗯𝗮𝘀𝗲 𝗕𝗿𝗮𝗶𝗻𝗹𝘆',
  emoji: '🧠',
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

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, config }: PluginCtx) {
    if (!text) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.brainly penemu lampu`', msg)
    }

    await reactLoading()
    try {
      const dataHasil = await searchBrainly(text, 3)
      if (dataHasil.length === 0) {
        return await reply(sock, jid, '> ❌ *ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ʙʀᴀɪɴʟʏ.*', msg)
      }

      let captionPesan = `> 乂 *ʙʀᴀɪɴʟʏ ꜱᴇᴀʀᴄʜ*\n\n`
      for (let i = 0; i < dataHasil.length; i++) {
        const item = dataHasil[i]
        captionPesan += `*${i + 1}. [ ${item.subject ? item.subject.toUpperCase() : 'ᴜᴍᴜᴍ'} - ${item.grade ? item.grade.toUpperCase() : 'ᴀʟʟ ɢʀᴀᴅᴇ'} ]*\n` +
                        `• *ǫᴜᴇꜱᴛɪᴏɴ:* _${item.question}_\n` +
                        `• *ᴀɴꜱᴡᴇʀ:* *${item.answer ? item.answer : 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴊᴀᴡᴀʙᴀɴ.'}*\n` +
                        `• *ᴀᴜᴛʜᴏʀ:* _${item.author ? item.author : 'ᴀɴᴏɴʏᴍᴏᴜꜱ'}_\n\n`
      }

      const rahasiaPesanPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Array.random() * 256)))
      const kutipanPalsuInteraktifDokumen = {
        key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: jid, id: 'ELYNN_BRAINLY_CORE_' + process.hrtime.bigint().toString(36).toUpperCase() },
        message: {
          messageContextInfo: { messageSecret: rahasiaPesanPalsuBuffer, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          documentMessage: {
            url: 'https://mmg.whatsapp.net/d/f/Amz.enc',
            mimetype: 'application/pdf',
            title: `🧠 𝘽𝙍𝘼𝙄𝙉𝙇𝙔 𝙀𝘿𝙐𝘾𝘼𝙏𝙄完善𝙊𝙉𝘼𝙇 𝘿𝘼𝙏𝘼`,
            pageCount: 99,
            fileLength: '999999',
            fileName: `📚 ʙʀᴀɪɴʟʏ_ꜱᴏʟᴜᴛɪᴏɴ_ꜰɪʟᴇ.ᴘᴅꜰ`,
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
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
