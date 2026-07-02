//---------------------[ PLUGIN: AI / CAI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button, Carousel } from '../../lib/rich.js'

const sesiCaiSekarang = new Map<string, { idChar: string, namaChar: string, thumbChar: string }>()

const pluginPencarianCai: PluginDef = {
  command: 'cai',
  aliases: ['caisearch', 'characterai'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗱𝗮𝗻 𝗺𝗲𝗺𝘂𝗹𝗮𝗶 𝘀𝗲𝘀𝗶 𝗰𝗵𝗮𝘁 𝗱𝗲𝗻𝗴𝗮𝗻 𝗸𝗮𝗿𝗮𝗸𝘁𝗲𝗿 𝗮𝗶',
  emoji: '🎭',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, fakeEventCombo, config, prefix, axios, sender } = ctx

    if (sesiCaiSekarang.has(sender)) {
      const dataSesi = sesiCaiSekarang.get(sender)
      await reply(sock, jid, `⬣ ᴀɴᴅᴀ ᴍᴀꜱɪʜ ʙᴇʀᴀᴅᴀ ᴅᴀʟᴀᴍ ꜱᴇꜱɪ ᴄʜᴀᴛ ᴅᴇɴɢᴀɴ \`${dataSesi?.namaChar}\`.\n⬡ ᴋᴇᴛɪᴋ \`${prefix}stopcai\` ᴜɴᴛᴜᴋ ᴍᴇɴɢʜᴀᴋɪʀɪ ꜱᴇꜱɪ ꜱᴇʙᴇʟᴜᴍ ᴍᴇɴᴄᴀʀɪ ᴋᴀʀᴀᴋᴛᴇʀ ʙᴀʀᴜ.`, msg)
      return
    }

    if (!text) {
      await reply(sock, jid, `⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴋᴀʀᴀᴋᴛᴇʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}cai yuji itadori\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const URL_SEARCH = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/cai-search?q=${encodeURIComponent(text.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responPencarian = await axios.get(URL_SEARCH, { timeout: 60000 })

      if (responPencarian.data && responPencarian.data.status && responPencarian.data.data.length > 0) {
        const hasilPencarian = responPencarian.data.data.slice(0, 8)
        const carouselCai = new Carousel(sock)

        carouselCai.setBody(`乂 ᴄʜᴀʀᴀᴄᴛᴇʀ ᴀɪ ꜱᴇᴀʀᴄʜ\n⬡ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ᴜɴᴛᴜᴋ : \`${text.trim()}\`\n⬡ ɢᴇꜱᴇʀ ᴜɴᴛᴜᴋ ᴍᴇᴍɪʟɪʜ ᴋᴀʀᴀᴋᴛᴇʀ ᴅᴀɴ ᴍᴜʟᴀɪ ꜱᴇꜱɪ.`)
        carouselCai.setFooter(`✦ ᴄ.ᴀɪ ᴇxᴘʟᴏʀᴇʀ ꜱʏꜱᴛᴇᴍ`)
        carouselCai.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        for (const item of hasilPencarian) {
          const doc = item.document
          let urlAvatar = doc.avatar_url
          if (urlAvatar && !urlAvatar.startsWith('http')) {
            urlAvatar = `https://characterai.io/i/400/static/${urlAvatar}`
          }
          if (!urlAvatar) urlAvatar = config.menuImage

          const btnCard = new Button(sock)
          btnCard.setTitle(`乂 ${doc.name.toUpperCase()}`)

          let teksBodyCard = `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ]\n`
          teksBodyCard += `│ ⬡ ᴄʀᴇᴀᴛᴏʀ : \`${doc.creator_username}\`\n`
          teksBodyCard += `│ ⬡ ᴍᴇꜱꜱᴀɢᴇꜱ : \`${doc.num_messages.toLocaleString('id-ID')}\`\n`
          teksBodyCard += `│ ⬡ ᴛɪᴛʟᴇ : \`${doc.title || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ'}\`\n`
          teksBodyCard += `╰─⬣`

          btnCard.setBody(teksBodyCard)
          btnCard.setFooter(`✦ ${config.botName}`)
          btnCard.setImage(urlAvatar)

          const payloadStart = `${doc.character_id}|${doc.name.replace(/\|/g, '')}|${urlAvatar}`
          btnCard.addReply('🚀 𝗠𝗨𝗟𝗔𝗜 𝗖𝗛𝗔𝗧', `${prefix}caistart ${payloadStart}`)

          let cardPayload
          try {
            cardPayload = await btnCard.toCard()
          } catch (errCard) {
            const btnCardFallback = new Button(sock)
            btnCardFallback.setTitle(`乂 ${doc.name.toUpperCase()}`)
            btnCardFallback.setBody(teksBodyCard)
            btnCardFallback.setFooter(`✦ ${config.botName}`)
            btnCardFallback.setImage(config.menuImage)
            btnCardFallback.addReply('🚀 𝗠𝗨𝗟𝗔𝗜 𝗖𝗛𝗔𝗧', `${prefix}caistart ${payloadStart}`)
            cardPayload = await btnCardFallback.toCard()
          }

          carouselCai.addCard(cardPayload)
        }

        await carouselCai.send(jid, { quoted: fakeEventCombo })

      } else {
        await sock.sendMessage(jid, { text: `❌ @${sender.split('@')[0]} ᴋᴀʀᴀᴋᴛᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorCai) {
      console.error(errorCai)
      await sock.sendMessage(jid, { text: `❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ꜱᴀᴀᴛ ᴍᴇɴᴄᴀʀɪ ᴋᴀʀᴀᴋᴛᴇʀ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

const pluginMulaiSesi: PluginDef = {
  command: 'caistart',
  aliases: [],
  description: '𝗺𝗲𝗺𝘂𝗹𝗮𝗶 𝘀𝗲𝘀𝗶 𝗰𝗵𝗮𝘁 𝗰.𝗮𝗶 (𝗱𝗶𝗽𝗮𝗻𝗴𝗴𝗶𝗹 𝗱𝗮𝗿𝗶 𝘁𝗼𝗺𝗯𝗼𝗹)',
  emoji: '🚀',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, fakeEventCombo, config, sender, prefix, reactLoading, reactDone } = ctx

    if (!text || !text.includes('|')) return

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    const [idKarakter, namaKarakter, thumbKarakter] = text.split('|')

    sesiCaiSekarang.set(sender, {
      idChar: idKarakter.trim(),
      namaChar: namaKarakter.trim(),
      thumbChar: thumbKarakter.trim()
    })

    const btnSukses = new Button(sock)
    let teksSukses = `乂 ꜱᴇꜱɪ ᴅɪᴍᴜʟᴀɪ\n\n`
    teksSukses += `╭─[ ✦ ꜱᴛᴀᴛᴜꜱ ]\n`
    teksSukses += `│ ⬡ ᴋᴀʀᴀᴋᴛᴇʀ : ${namaKarakter.trim()}\n`
    teksSukses += `│ ⬡ ꜱᴛᴀᴛᴜꜱ : ᴀᴋᴛɪꜰ ✅\n`
    teksSukses += `╰─⬣\n\n`
    teksSukses += `ꜱɪʟᴀᴋᴀɴ ᴋɪʀɪᴍ ᴘᴇꜱᴀɴ ᴀᴘᴀᴘᴜɴ ᴅɪ ᴄʜᴀᴛ ɪɴɪ ᴜɴᴛᴜᴋ ᴍᴜʟᴀɪ ɴɢᴏʙʀᴏʟ. ꜱɪꜱᴛᴇᴍ ᴀᴋᴀɴ ᴏᴛᴏᴍᴀᴛɪꜱ ᴍᴇᴍʙᴀʟᴀꜱ.`

    btnSukses.setBody(teksSukses)
    btnSukses.setFooter(`✦ ᴄ.ᴀɪ ʟɪᴠᴇ ꜱᴇꜱꜱɪᴏɴ ᴀᴄᴛɪᴠᴇ`)
    btnSukses.setContextInfo({
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: config.channelId,
        newsletterName: config.channelName,
        serverMessageId: 143
      }
    })
    btnSukses.addReply('🛑 𝗦𝗧𝗢𝗣 𝗖𝗛𝗔𝗧', `${prefix}stopcai`)

    try {
      await btnSukses.send(jid, { quoted: fakeEventCombo })
    } catch (errKirim) {
      await sock.sendMessage(jid, { text: teksSukses }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

const pluginBerhentiSesi: PluginDef = {
  command: 'stopcai',
  aliases: [],
  description: '𝗺𝗲𝗻𝗴𝗵𝗲𝗻𝘁𝗶𝗸𝗮𝗻 𝘀𝗲𝘀𝗶 𝗰𝗵𝗮𝘁 𝗰.𝗮𝗶 𝘆𝗮𝗻𝗴 𝘀𝗲𝗱𝗮𝗻𝗴 𝗯𝗲𝗿𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴',
  emoji: '🛑',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, reply, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!sesiCaiSekarang.has(sender)) {
      await reply(sock, jid, `⬣ ᴀɴᴅᴀ ᴛɪᴅᴀᴋ ᴍᴇᴍɪʟɪᴋɪ ꜱᴇꜱɪ ᴄʜᴀᴛ ᴀᴋᴛɪꜰ ꜱᴀᴀᴛ ɪɴɪ.`, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    const dataBerhenti = sesiCaiSekarang.get(sender)
    sesiCaiSekarang.delete(sender)

    const btnStop = new Button(sock)
    let teksStop = `乂 ꜱᴇꜱɪ ᴅɪʜᴇɴᴛɪᴋᴀɴ\n\n`
    teksStop += `╭─[ ✦ ꜱᴛᴀᴛᴜꜱ ]\n`
    teksStop += `│ ⬡ ᴋᴀʀᴀᴋᴛᴇʀ : ${dataBerhenti?.namaChar}\n`
    teksStop += `│ ⬡ ꜱᴛᴀᴛᴜꜱ : ᴅɪᴘᴜᴛᴜꜱᴋᴀɴ ❌\n`
    teksStop += `╰─⬣\n\n`
    teksStop += `ᴛᴇʀɪᴍᴀ ᴋᴀꜱɪʜ ᴛᴇʟᴀʜ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʟᴀʏᴀɴᴀɴ ᴄʜᴀʀᴀᴄᴛᴇʀ ᴀɪ.`

    btnStop.setBody(teksStop)
    btnStop.setFooter(`✦ ᴄ.ᴀɪ ꜱᴇꜱꜱɪᴏɴ ᴇɴᴅᴇᴅ`)
    btnStop.setContextInfo({
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: config.channelId,
        newsletterName: config.channelName,
        serverMessageId: 143
      }
    })

    try {
      await btnStop.send(jid, { quoted: fakeEventCombo })
    } catch (errKirim) {
      await sock.sendMessage(jid, { text: teksStop }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

const pluginPendengarCai: PluginDef = {
  onAllMessages: true,
  category: 'ai',

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, sender, prefix, reactLoading, reactDone, fakeEventCombo, config, axios } = ctx

    if (!text || text.startsWith(prefix)) return
    if (!sesiCaiSekarang.has(sender)) return

    const dataSesi = sesiCaiSekarang.get(sender)
    if (!dataSesi) return

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const URL_CHAT = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/cai?character_id=${dataSesi.idChar}&message=${encodeURIComponent(text.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responChat = await axios.get(URL_CHAT, { timeout: 120000 })

      if (responChat.data && responChat.data.status && responChat.data.data) {
        const balasanCai = responChat.data.data.content

        const btnBalasan = new Button(sock)

        let teksBalasan = `💬 乂 ᴄʜᴀʀᴀᴄᴛᴇʀ : ʏᴜᴊɪ ɪᴛᴀᴅᴏʀɪ\n───────────────\n\n`
        teksBalasan = teksBalasan.replace('𝗬𝗨𝗝𝗜 𝗜𝗧𝗔𝗗𝗢𝗥𝗜', dataSesi.namaChar.toUpperCase())
        teksBalasan += `${balasanCai}`

        btnBalasan.setBody(teksBalasan.trim())
        btnBalasan.setFooter(`✦ ᴄ.ᴀɪ ʟɪᴠᴇ ᴄʜᴀᴛ`)
        btnBalasan.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        btnBalasan.addReply('🛑 𝗦𝗧𝗢𝗣 𝗖𝗛𝗔𝗧', `${prefix}stopcai`)

        try {
          await btnBalasan.send(jid, { quoted: fakeEventCombo })
        } catch (errKirim) {
          const btnBalasanFallback = new Button(sock)
          btnBalasanFallback.setBody(teksBalasan.trim())
          btnBalasanFallback.setFooter(`✦ ᴄ.ᴀɪ ʟɪᴠᴇ ᴄʜᴀᴛ`)
          btnBalasanFallback.setContextInfo({
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          })
          btnBalasanFallback.addReply('🛑 𝗦𝗧𝗢𝗣 𝗖𝗛𝗔𝗧', `${prefix}stopcai`)
          await btnBalasanFallback.send(jid, { quoted: fakeEventCombo })
        }

      } else {
        await sock.sendMessage(jid, { text: `❌ ɢᴀɢᴀʟ ᴍᴇɴᴅᴀᴘᴀᴛᴋᴀɴ ʀᴇꜱᴘᴏɴꜱ ᴅᴀʀɪ ᴋᴀʀᴀᴋᴛᴇʀ.` }, { quoted: msg })
      }
    } catch (errorChat) {
      console.error(errorChat)
      await sock.sendMessage(jid, { text: `❌ ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.` }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default [pluginPencarianCai, pluginMulaiSesi, pluginBerhentiSesi, pluginPendengarCai]
