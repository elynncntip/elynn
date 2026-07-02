//---------------------[ PLUGIN: STALK / WASTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'
import moment from 'moment-timezone'
import PhoneNum from 'awesome-phonenumber'

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

const plugin: PluginDef = {
  command: 'wastalk',
  aliases: ['whatsappstalk', 'stalkwa'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝗿𝗼𝗳𝗶𝗹 𝘄𝗵𝗮𝘁𝘀𝗮𝗽𝗽 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗻𝗼𝗺𝗼𝗿 𝗮𝘁𝗮𝘂 𝘁𝗮𝗴',
  emoji: '📞',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    // Mengambil nomor target dari reply, mention, atau teks manual
    let numTarget = msg.message?.extendedTextMessage?.contextInfo?.participant ||
                    msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] ||
                    text

    if (!numTarget) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍᴏʀ, ᴛᴀɢ, ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴛᴀʀɢᴇᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}wastalk 6281234567890\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      // Bersihkan karakter non-digit untuk mendapatkan ID WhatsApp yang valid
      let cleanNum = numTarget.replace(/\D/g, '') + '@s.whatsapp.net'

      // PERBAIKAN: sock.onWhatsApp harus dibungkus dalam Array [cleanNum]
      const onWa = await sock.onWhatsApp([cleanNum])
      if (!onWa || !onWa[0]?.exists) {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɴᴏᴍᴏʀ ᴛᴇʀꜱᴇʙᴜᴛ ᴛɪᴅᴀᴋ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅɪ ᴡʜᴀᴛꜱᴀᴘᴘ.`, mentions: [sender] }, { quoted: msg })
        if (typeof reactDone === 'function') await reactDone()
        return
      }

      // Menggunakan JID asli yang dikembalikan dari onWhatsApp agar lebih valid
      const targetJid = onWa[0].jid

      let imgUrl = config.menuImage
      try {
        imgUrl = await sock.profilePictureUrl(targetJid, 'image')
      } catch (e) {}

      let bio: any = {}
      try {
        bio = await sock.fetchStatus(targetJid)
      } catch (e) {}

      let namaAkun = 'Unknown'
      try {
        namaAkun = await sock.getName(targetJid) || targetJid.split('@')[0]
      } catch (e) {}

      let dataBisnis: any = null
      try {
        dataBisnis = await sock.getBusinessProfile(targetJid)
      } catch (e) {}

      let formatWa, negaraAsal
      try {
        formatWa = PhoneNum(`+${targetJid.split('@')[0]}`)
        negaraAsal = regionNames.of(formatWa.getRegionCode('mobile') || 'ID')
      } catch (e) {
        formatWa = null
        negaraAsal = 'Unknown'
      }

      const nomorFormat = formatWa ? formatWa.getNumber('international') : targetJid.split('@')[0]
      const tglStatus = bio?.setAt ? moment(bio.setAt).tz('Asia/Jakarta').format('LLLL') : '-'

      const rich = new AIRich(sock)

      rich.setTitle('乂 👑 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣 𝗦𝗧𝗔𝗟𝗞')
      rich.setFooter(`✦ ${config.botName}`)
      rich.setContextInfo({
        isForwarded: true,
        forwardingScore: 9999999,
        forwardedNewsletterMessageInfo: {
          newsletterJid: config.channelId,
          newsletterName: config.channelName,
          serverMessageId: 143
        },
        mentionedJid: [targetJid]
      })

      rich.addImage(imgUrl)

      const tabelInformasi = [
        ['Information', 'Detail Data'],
        ['Country', negaraAsal ? negaraAsal.toUpperCase() : '-'],
        ['Name', namaAkun],
        ['Format Number', nomorFormat],
        ['Mentions', `@${targetJid.split('@')[0]}`],
        ['Status/Bio', bio?.status || '-'],
        ['Date Status', tglStatus]
      ]
      rich.addTable(tabelInformasi)

      let teksBisnis = `> 乂 ɪɴꜰᴏ ʙᴜꜱɪɴᴇꜱꜱ 🏢\n\n`
      if (dataBisnis) {
        teksBisnis += `╭─[ ✦ ʙᴜꜱɪɴᴇꜱꜱ ᴘʀᴏꜰɪʟᴇ ]\n`
        teksBisnis += `│ ⬡ ʙᴜꜱɪɴᴇꜱꜱ ɪᴅ : \`${dataBisnis.wid || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴡᴇʙꜱɪᴛᴇ : \`${dataBisnis.website || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴇᴍᴀɪʟ : \`${dataBisnis.email || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴋᴀᴛᴇɢᴏʀɪ : \`${dataBisnis.category || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴀʟᴀᴍᴀᴛ : \`${dataBisnis.address || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴛɪᴍᴇᴢᴏɴᴇ : \`${dataBisnis.business_hours?.timezone || '-'}\`\n`
        teksBisnis += `│ ⬡ ᴅᴇꜱᴋʀɪᴘꜱɪ : ${dataBisnis.description || '-'}\n`
        teksBisnis += `╰─⬣`
      } else {
        teksBisnis += `> ⬡ \`ꜱᴛᴀɴᴅᴀʀᴅ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴄᴄᴏᴜɴᴛ 👤\``
      }

      rich.addText(teksBisnis.trim())
      rich.addSuggest([`wa.me/${targetJid.split('@')[0]}`])

      try {
        await rich.send(jid, { quoted: fakeEventCombo })
      } catch (errRich) {
        let fallbackText = `> 乂 ᴡʜᴀᴛꜱᴀᴘᴘ ꜱᴛᴀʟᴋ\n`
        fallbackText += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ᴀᴋᴜɴ ]\n`
        fallbackText += `│ ⬡ ɴᴇɢᴀʀᴀ : \`${negaraAsal ? negaraAsal.toUpperCase() : '-'}\`\n`
        fallbackText += `│ ⬡ ɴᴀᴍᴀ : \`${namaAkun}\`\n`
        fallbackText += `│ ⬡ ɴᴏᴍᴏʀ : \`${nomorFormat}\`\n`
        fallbackText += `│ ⬡ ᴍᴇɴᴛɪᴏɴ : @${targetJid.split('@')[0]}\n`
        fallbackText += `│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${bio?.status || '-'}\`\n`
        fallbackText += `│ ⬡ ᴜᴘᴅᴀᴛᴇ ꜱᴛᴀᴛᴜꜱ : \`${tglStatus}\`\n`
        fallbackText += `╰─⬣\n\n${teksBisnis.trim()}`

        await sock.sendMessage(jid, {
          image: { url: imgUrl },
          caption: fallbackText,
          mentions: [targetJid],
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: fakeEventCombo })
      }

    } catch (errorWaStalk) {
      console.error(errorWaStalk)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴡʜᴀᴛꜱᴀᴘᴘ. ᴘᴀꜱᴛɪᴋᴀɴ ɴᴏᴍᴏʀ ᴠᴀʟɪᴅ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default plugin
