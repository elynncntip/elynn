//---------------------[ PLUGIN: STALK / ROBLOXPLAYER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const pluginSearch: PluginDef = {
  command: 'robloxplayer',
  aliases: ['robloxsearch', 'searchroblox', 'robloxfind'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗱𝗮𝗳𝘁𝗮𝗿 𝗽𝗹𝗮𝘆𝗲𝗿 𝗿𝗼𝗯𝗹𝗼𝘅 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗾𝘂𝗲𝗿𝘆 𝘂𝘀𝗲𝗿𝗻𝗮𝗺𝗲',
  emoji: '🔎',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, axios, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴘʟᴀʏᴇʀ ʀᴏʙʟᴏx ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}robloxplayer linkmon\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const query = text.trim()
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/roblox-search?q=${encodeURIComponent(query)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`

      const responApi = await axios.get(URL_API, { timeout: 30000 })

      if (responApi.data && responApi.data.status && responApi.data.data && responApi.data.data.length > 0) {
        const players = responApi.data.data.slice(0, 10)

        const rich = new AIRich(sock)
        rich.setTitle('乂 𝗥𝗢𝗕𝗟𝗢𝗫 𝗦𝗘𝗔𝗥𝗖𝗛')
        rich.setFooter(`✦ ${config.botName}`)
        rich.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        rich.addImage(config.menuImage)

        let teksHasil = `> 乂 ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ\n`
        teksHasil += `> ⬡ ᴋᴀᴛᴀ ᴋᴜɴᴄɪ : \`${query}\`\n`
        teksHasil += `> ⬡ ᴅɪᴛᴇᴍᴜᴋᴀɴ : \`${players.length} ᴘʟᴀʏᴇʀ\`\n\n`

        players.forEach((player: any, i: number) => {
          teksHasil += `╭─[ ✦ ${i + 1}. ${player.displayName.toUpperCase()} ]\n`
          teksHasil += `│ ⬡ ɪᴅ : \`${player.id}\`\n`
          teksHasil += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${player.name}\`\n`
          teksHasil += `│ ⬡ ᴠᴇʀɪꜰɪᴇᴅ : \`${player.hasVerifiedBadge ? 'ʏᴇꜱ ✅' : 'ɴᴏ ❌'}\`\n`

          if (player.previousUsernames && player.previousUsernames.length > 0) {
            teksHasil += `│ ⬡ ᴘʀᴇᴠɪᴏᴜꜱ : ${player.previousUsernames.join(', ')}\n`
          }

          teksHasil += `╰─⬣\n\n`
        })

        teksHasil += `> ⬡ ɢᴜɴᴀᴋᴀɴ \`${prefix}robloxstalk <username>\` ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ɪɴꜰᴏʀᴍᴀꜱɪ ʟᴇʙɪʜ ᴅᴇᴛᴀɪʟ.`

        rich.addText(teksHasil.trim())

        try {
          await rich.send(jid, { quoted: fakeEventCombo })
        } catch (errRich) {
          await sock.sendMessage(jid, {
            text: teksHasil.trim(),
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

      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴘʟᴀʏᴇʀ ʀᴏʙʟᴏx ᴅᴇɴɢᴀɴ ᴋᴀᴛᴀ ᴋᴜɴᴄɪ \`${query}\`.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorRblxSearch) {
      console.error(errorRblxSearch)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default pluginSearch
