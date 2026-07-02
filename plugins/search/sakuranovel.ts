//---------------------[ PLUGIN: SEARCH / SAKURANOVEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import * as cheerio from 'cheerio'
import qs from 'qs'

const proxy = 'https://cors.caliph.my.id/'

class SakuraNovel {
  private baseUrl = "https://sakuranovel.id"
  private corsUrl = proxy
  private headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "id,en-US;q=0.7,en;q=0.3"
  }

  private async req(url: string, method: string = "GET", data: any = null, axios: any) {
    try {
      const target = url.startsWith("http") ? url : `${this.baseUrl}${url}`
      const finalUrl = `${this.corsUrl}${target}`

      const config: any = {
        method: method,
        url: finalUrl,
        headers: this.headers,
        timeout: 60000
      }

      if (method === "POST" && data) {
        config.data = qs.stringify(data)
        config.headers["Content-Type"] = "application/x-www-form-urlencoded; charset=UTF-8"
        config.headers["X-Requested-With"] = "XMLHttpRequest"
      }

      const response = await axios(config)
      return cheerio.load(response.data)
    } catch (error: any) {
      throw new Error(`Failed to fetch ${url}: ${error.message}`)
    }
  }

  public async search(searchTerm: string, axios: any) {
    try {
      const $ = await this.req("/wp-admin/admin-ajax.php", "POST", {
        action: "data_fetch",
        keyword: searchTerm
      }, axios)

      let results: any[] = []
      $(".searchbox").each((i, el) => {
        const title = $(el).find(".searchbox-title").text()?.trim()
        const link = $(el).find("a").attr("href")
        if (link) {
          results.push({
            title: title || "Unknown",
            url: link,
            cover: $(el).find(".searchbox-thumb img").attr("src")?.split("?")[0] || null,
            type: $(el).find(".type").text()?.trim() || null,
            status: $(el).find(".status").text()?.trim() || null
          })
        }
      })
      return results.slice(0, 5)
    } catch (error: any) {
      throw new Error(`Search scraper failed: ${error.message}`)
    }
  }

  public async detail(url: string, axios: any) {
    try {
      const $ = await this.req(url, "GET", null, axios)
      const title = $(".series-titlex h2").text()?.trim()
      if (!title) throw new Error("Novel not found")

      const infoList: any = {}
      $(".series-infolist li").each((i, el) => {
        const key = $(el).find("b").text()?.replace(/:/g, "").trim()
        const valEl = $(el).clone()
        valEl.find("b").remove()
        const value = valEl.text()?.trim()
        if (key) infoList[key.toLowerCase()] = value
      })

      const genres = $(".series-genres a").map((i, el) => $(el).text()?.trim()).get()

      return {
        title: title,
        alt_title: $(".series-titlex span").text()?.trim() || "",
        cover: $(".series-thumb img").attr("src") || null,
        synopsis: $(".series-synops").text()?.trim() || "",
        type: $(".series-infoz.block .type").text()?.trim() || "N/A",
        status: $(".series-infoz.block .status").text()?.trim() || "N/A",
        rating: $('.series-infoz.score span[itemprop="ratingValue"]').text()?.trim() || "0",
        author: infoList.author || "Unknown",
        genres: genres
      }
    } catch (error: any) {
      throw new Error(`Detail scraper failed: ${error.message}`)
    }
  }
}

const plugin: PluginDef = {
  command: 'sakuranovel',
  aliases: ['sakuranov', 'novelsrc', 'novelsearch'],
  description: '𝗠𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗱𝗲𝘁𝗮𝗶𝗹 𝗻𝗼𝘃𝗲𝗹 𝗱𝗮𝗿𝗶 𝗽𝗼𝗿𝘁𝗮𝗹 𝗦𝗮𝗸𝘂𝗿𝗮𝗻𝗼𝘃𝗲𝗹',
  emoji: '📖',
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
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.sakuranovel shadow slave`', msg)
    }

    await reactLoading()
    try {
      const scraper = new SakuraNovel()

      if (text.startsWith('https://sakuranovel.id/')) {
        const novel = await scraper.detail(text, axios)
        const captionPesan = `> 乂 *ɴᴏᴠᴇʟ ᴅᴇᴛᴀɪʟ*\n\n` +
                             `• *ᴛɪᴛʙʟᴇ:* *${novel.title.toUpperCase()}*\n` +
                             `• *ᴀʟᴛ ᴛɪᴛʟᴇ:* *${novel.alt_title.toUpperCase()}*\n` +
                             `• *ᴀᴜᴛʜᴏʀ:* *${novel.author.toUpperCase()}*\n` +
                             `• *ᴛʏᴘᴇ:* *${novel.type.toUpperCase()}*\n` +
                             `• *ꜱᴛᴀᴛᴜꜱ:* *${novel.status.toUpperCase()}*\n` +
                             `• *ʀᴀᴛɪɴɢ:* *${novel.rating.toUpperCase()}*\n` +
                             `• *ɢ2ᴇɴʀᴇꜱ:* *${novel.genres.join(', ').toUpperCase()}*\n\n` +
                             `*ꜱʏɴᴏᴘꜱɪꜱ:*\n${novel.synopsis}`

        const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
        const kutipanPalsuInteraktifAcara = {
          key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: jid, id: 'ELYNN_NOVEL_EVENT_' + process.hrtime.bigint().toString(36).toUpperCase() },
          message: {
            messageContextInfo: { messageSecret: rahasiaPesanAcaraPalsuBuffer, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            eventMessage: {
              name: `📖 *${novel.title.toUpperCase()} — 𝘕𝘖𝘝𝘌𝘓 𝘐𝘕𝘍𝘖*`,
              description: `🟢 ꜱᴛᴀᴛᴜꜱ: ${novel.status}\n🚀 ᴘᴏᴡᴇʀᴇᴅ ʙʏ ꜱᴀᴋᴜ2ʀᴀ2ɴ2ᴏᴠ2ᴇʟ`,
              startTime: Math.floor(new Date().getTime() / 1000) - 3600,
              endTime: Math.floor(new Date().getTime() / 1000) + 86400,
              isCanceled: false,
              extraGuestsAllowed: true,
              location: { name: `ꜱᴀᴋᴜ2ʀ2ᴀ2ɴ2ᴏ2ᴠ2ᴇ2ʟ ʟɪʙʀᴀʀʏ`, address: `ʜᴛᴛᴘꜱ://ꜱᴀᴋᴜ2ʀ2ᴀ2ɴ2ᴏ2ᴠ2ᴇ2ʟ.ɪᴅ` }
            }
          }
        }

        if (novel.cover) {
          await sock.sendMessage(jid, {
            image: { url: novel.cover },
            caption: captionPesan,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
            }
          }, { quoted: kutipanPalsuInteraktifAcara })
        } else {
          await sock.sendMessage(jid, {
            text: captionPesan,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
            }
          }, { quoted: kutipanPalsuInteraktifAcara })
        }
      } else {
        const listNovel = await scraper.search(text, axios)
        if (listNovel.length === 0) {
          return await reply(sock, jid, '> ❌ *ɴᴏᴠᴇʟ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.*', msg)
        }

        let captionPesan = `> 乂 *ɴᴏᴠᴇʟ ꜱᴇᴀʀᴄʜ*\n\n`
        for (let i = 0; i < listNovel.length; i++) {
          const novel = listNovel[i]
          captionPesan += `*${i + 1}. ${novel.title.toUpperCase()}*\n` +
                          `• *ᴛʏᴘᴇ:* *${novel.type.toUpperCase()}*\n` +
                          `• *ꜱᴛᴀᴛᴜꜱ:* *${novel.status.toUpperCase()}*\n` +
                          `• *ᴜʀʟ:* ${novel.url}\n\n`
        }
        captionPesan += `> ⬡ _ᴄᴏᴘʏ ʟɪɴᴋ ɴᴏᴠᴇʟ ᴅᴀɴ ᴘᴀꜱᴛᴇ ᴋᴇ ʙᴏᴛ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴅᴇᴛᴀɪʟ._`

        const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
        const kutipanPalsuInteraktifAcara = {
          key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: jid, id: 'ELYNN_NOVEL_SEARCH_' + process.hrtime.bigint().toString(36).toUpperCase() },
          message: {
            messageContextInfo: { messageSecret: rahasiaPesanAcaraPalsuBuffer, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            eventMessage: {
              name: `🔍 *ꜱᴇᴀʀᴄʜ: ${text.toUpperCase()}*`,
              description: `📚 ꜰᴏᴜɴᴅ: ${listNovel.length} ɴᴏᴠᴇʟꜱ\n📅 ꜱʏꜱᴛᴇᴍ ɪɴᴅᴇxᴇʀ`,
              startTime: Math.floor(new Date().getTime() / 1000) - 3600,
              endTime: Math.floor(new Date().getTime() / 1000) + 86400,
              isCanceled: false,
              extraGuestsAllowed: true,
              location: { name: `ꜱᴀᴋᴜʀᴀɴᴏᴠᴇʟ ꜱᴇᴀʀᴄʜ ᴄᴏʀᴇ`, address: `ʜᴛᴛᴘ://ꜱᴀᴋᴜʀᴀɴᴏᴠᴇʟ.ɪᴅ` }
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
        }, { quoted: kutipanPalsuInteraktifAcara })
      }
    } catch (err: any) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
