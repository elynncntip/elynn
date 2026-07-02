//---------------------[ PLUGIN: AI / BING ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'bingai',
  aliases: ['aibing'],
  description: '𝗻𝗴𝗼𝗯𝗿𝗼𝗹 𝗱𝗮𝗻 𝘁𝗮𝗻𝘆𝗮 𝗮𝗽𝗮𝗽𝘂𝗻 𝗸𝗲𝗽𝗮𝗱𝗮 𝗯𝗶𝗻𝗴 𝗮𝗶 𝗮𝘀𝘀𝗶𝘀𝘁𝗮𝗻𝘁',
  emoji: '🌐',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, fakeEventCombo, config, prefix, axios } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀᴛᴀᴜ ᴘᴇʀɪɴᴛᴀʜ ᴜɴᴛᴜᴋ ʙɪɴɢ ᴀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}bingai ꜱɪᴀᴘᴀ ᴘᴇɴᴇᴍᴜ ʟᴀᴘᴛᴏᴘ?\``, msg)
      return
    }

    await reactLoading()

    try {
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/bing-chat?q=${encodeURIComponent(text.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 90000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const hasilData = responApi.data.data
        const jawabanBing = hasilData.message

        let teksHasilBing = `> 乂 ʙɪɴɢ ᴀɪ ᴀꜱꜱɪꜱᴛᴀɴᴛ\n`
        teksHasilBing += `╭─[ ✦ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ ]\n`
        teksHasilBing += `│ \`${text.trim()}\`\n`
        teksHasilBing += `╰─⬣\n`
        teksHasilBing += `> ⬡ ʀᴇꜱᴘᴏɴꜱ :\n\n${jawabanBing}`

        const btn = new Button(sock)

        btn.setBody(teksHasilBing.trim())
        btn.setFooter(`✦ ${config.botName} — ʙɪɴɢ ᴄʜᴀᴛ ꜱʏꜱᴛᴇᴍ`)

        btn.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        btn.addReply('🔄 𝗟𝗔𝗡𝗝𝗨𝗧𝗞𝗔𝗡', `${prefix}bingai lanjutkan percakapan tadi`)

        await btn.send(jid, { quoted: fakeEventCombo })
      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴍᴇɴᴅᴀᴘᴀᴛᴋᴀɴ ʀᴇꜱᴘᴏɴꜱ ᴅᴀʀɪ ʙɪɴɢ ᴀɪ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorBingFatal) {
      console.error(errorBingFatal)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    await reactDone()
  }
}

export default plugin
