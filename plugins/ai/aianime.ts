//---------------------[ PLUGIN: AI / AIANIME ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'aianime',
  aliases: ['animeai'],
  description: '𝗺𝗲𝗻𝗴𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗲 𝗴𝗮𝗺𝗯𝗮𝗿 𝗮𝗻𝗶𝗺𝗲 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗽𝗿𝗼𝗺𝗽𝘁 𝘁𝗲𝗸𝘀',
  emoji: '🌸',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, fakeEventCombo, config, prefix, axios } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘʀᴏᴍᴘᴛ ᴀᴛᴀᴜ ᴅᴇꜱᴋʀɪᴘꜱɪ ɢᴀᴍʙᴀʀ ᴀɴɪᴍᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴜᴀᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}aianime cat on the fire\``, msg)
      return
    }

    await reactLoading()

    try {
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/ai-anime?q=${encodeURIComponent(text.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 90000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const hasilData = responApi.data.data
        const tautanGambarAnime = hasilData.url
        const promptGunakan = hasilData.prompt

        let teksHasilAnime = `> 乂 ᴀɪ ᴀɴɪᴍᴇ ɢᴇɴᴇʀᴀᴛᴏʀ\n`
        teksHasilAnime += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ᴘʀᴏᴍᴘᴛ ]\n`
        teksHasilAnime += `│ ⬡ ᴘʀᴏᴍᴘᴛ : \`${promptGunakan}\`\n`
        teksHasilAnime += `╰─⬣\n`
        teksHasilAnime += `> ⬡ ɢᴀᴍʙᴀʀ ʙᴇʀʜᴀꜱɪʟ ᴅɪɢᴇɴᴇʀᴀᴛᴇ ꜱᴇꜱᴜᴀɪ ᴅᴇꜱᴋʀɪᴘꜱɪ ᴘʀᴏᴍᴘᴛ ᴀɴᴅᴀ.`

        const richAnime = new AIRich(sock)

        richAnime.setTitle('乂 𝗔𝗜 𝗔𝗡𝗜𝗠𝗘')
        richAnime.setFooter(`✦ ${config.botName} — ᴀɪ ɪᴍᴀɢɪɴᴀᴛɪᴏɴ ꜱʏꜱᴛᴇᴍ`)

        richAnime.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        richAnime.addImage(tautanGambarAnime)
        richAnime.addText(teksHasilAnime.trim())

        await richAnime.send(jid, { quoted: fakeEventCombo })
      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴍᴇɴɢɢᴇɴᴇʀᴀᴛᴇ ɢᴀᴍʙᴀʀ, ᴄᴏʙᴀ ᴘʀᴏᴍᴘᴛ ʟᴀɪɴ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorAnimeFatal) {
      console.error(errorAnimeFatal)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    await reactDone()
  }
}

export default plugin
