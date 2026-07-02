//---------------------[ PLUGIN: AI / AIDETECTOR ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'aidetector',
  aliases: ['aidecekt', 'detectai', 'cekai'],
  description: '𝗺𝗲𝗻𝗴𝗮𝗻𝗮𝗹𝗶𝘀𝗶𝘀 𝗽𝗿𝗲𝘀𝗲𝗻𝘁𝗮𝘀𝗲 𝗽𝗲𝗻𝘂𝗹𝗶𝘀𝗮𝗻 𝘁𝗲𝗸𝘀 𝗮𝗽𝗮𝗸𝗮𝗵 𝗱𝗶𝗯𝘂𝗮𝘁 𝗼𝗹𝗲𝗵 𝗺𝗮𝗻𝘂𝘀𝗶𝗮 𝗮𝘁𝗮𝘂 𝗮𝗶',
  emoji: '🔍',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, fakeEventCombo, config, prefix, axios } = ctx

    let teksTarget = text
    if (!teksTarget && ctx.quoted && ctx.quotedText) {
      teksTarget = ctx.quotedText
    }

    if (!teksTarget) {
      await reply(sock, jid, `> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴘᴇʀɪᴋꜱᴀ ᴀᴛᴀᴜ ʙᴀʟᴀꜱ (ʀᴇᴘʟʏ) ᴘᴇꜱᴀɴ ᴛᴇᴋꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}aidetector ʜᴇʟʟᴏ! ʜᴏᴡ ᴄᴀɴ ɪ ᴀꜱꜱɪꜱᴛ ʏᴏᴜ ᴛᴏᴅᴀʏ?\``, msg)
      return
    }

    await reactLoading()

    try {
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/ai-detector?text=${encodeURIComponent(teksTarget.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 60000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const hasilData = responApi.data.data
        const persentaseManusia = hasilData.isHuman
        const persentaseAi = hasilData.fakePercentage
        const totalKata = hasilData.textWords
        const kataAi = hasilData.aiWords
        const bahasa = hasilData.detected_language?.toUpperCase() || 'ᴜɴᴋɴᴏᴡɴ'
        const kesimpulan = hasilData.feedback || 'ᴛɪᴅᴀᴋ ᴅɪᴋᴇᴛᴀʜᴜɪ'

        let teksHasilAnalisis = `> 乂 ᴀɪ ᴅᴇᴛᴇᴄᴛᴏʀ\n`
        teksHasilAnalisis += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ᴋᴇꜱɪᴍᴘᴜʟᴀɴ ]\n`
        teksHasilAnalisis += `│ ⬡ ʜᴀꜱɪʟ : \`${kesimpulan}\`\n`
        teksHasilAnalisis += `│ ⬡ ʙᴀʜᴀꜱᴀ : \`${bahasa}\`\n`
        teksHasilAnalisis += `╰─⬣\n`
        teksHasilAnalisis += `> ⬡ ʀɪɴᴄɪᴀɴ ᴋᴀʟᴋᴜʟᴀꜱɪ ᴍᴇᴛʀɪᴋ ꜱᴋᴏʀ ᴅᴀɴ ᴋᴏᴍᴘᴏꜱɪꜱɪ ᴛᴇᴋꜱ ᴅᴀᴘᴀᴛ ᴅɪʟɪʜᴀᴛ ᴘᴀᴅᴀ ᴛᴀʙᴇʟ ᴅɪ ʙᴀᴡᴀʜ.`

        const tabelMetriksAi = [
          ['Metrik Analisis', 'Nilai Persentase / Jumlah'],
          ['Skor Manusia', `${persentaseManusia}%`],
          ['Skor AI (Fake)', `${persentaseAi}%`],
          ['Total Kata Teks', `${totalKata} Kata`],
          ['Kata Terindikasi AI', `${kataAi} Kata`]
        ]

        const richDetector = new AIRich(sock)

        richDetector.setTitle('乂 𝗔𝗜 𝗗𝗘𝗧𝗘𝗖𝗧𝗢𝗥')
        richDetector.setFooter(`✦ ${config.botName} — ᴀɪ ᴄᴏɴᴛᴇɴᴛ ᴀɴᴀʟʏꜱɪꜱ ꜱʏꜱᴛᴇᴍ`)

        richDetector.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        richDetector.addTable(tabelMetriksAi)
        richDetector.addText(teksHasilAnalisis.trim())

        await richDetector.send(jid, { quoted: fakeEventCombo })
      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴅᴀʀɪ ꜱᴇʀᴠᴇʀ ᴀᴘɪ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorDetectorFatal) {
      console.error(errorDetectorFatal)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    await reactDone()
  }
}

export default plugin
