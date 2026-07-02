//---------------------[ PLUGIN: STALK / DISCORDSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'dcstalk',
  aliases: ['discordstalk', 'stalkdc'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝗿𝗼𝗳𝗶𝗹 𝗮𝗸𝘂𝗻 𝗱𝗶𝘀𝗰𝗼𝗿𝗱 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝗶𝗱',
  emoji: '👾',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, axios, sender, fakeEventCombo, config } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɪᴅ ᴅɪꜱᴄᴏʀᴅ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}dcstalk 297574907510784000\``, msg)
      return
    }

    if (typeof ctx.reactLoading === 'function') {
      await ctx.reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const targetId = text.trim()
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/dcstalk?id=${encodeURIComponent(targetId)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 60000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const dataProfil = responApi.data.data
        const idAkun = dataProfil.id || targetId
        const usernameAkun = dataProfil.username || 'ᴜɴᴋɴᴏᴡɴ'
        const namaGlobal = dataProfil.global_name || 'ᴜɴᴋɴᴏᴡɴ'
        const discriminatorAkun = dataProfil.discriminator || '0'
        const dibuatPada = dataProfil.created_at || dataProfil.created_utc || 'ᴜɴᴋɴᴏᴡɴ'
        const avatarUrl = dataProfil.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png'

        let teksProfilDc = `> 乂 ᴅɪꜱᴄᴏʀᴅ ꜱᴛᴀʟᴋ\n`
        teksProfilDc += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ᴘʀᴏꜰɪʟ ]\n`
        teksProfilDc += `│ ⬡ ɪᴅ : \`${idAkun}\`\n`
        teksProfilDc += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${usernameAkun}\`\n`
        teksProfilDc += `│ ⬡ ɢʟᴏʙᴀʟ ɴᴀᴍᴇ : \`${namaGlobal}\`\n`
        teksProfilDc += `│ ⬡ ᴅɪꜱᴄʀɪᴍɪɴᴀᴛᴏʀ : \`${discriminatorAkun}\`\n`
        teksProfilDc += `│ ⬡ ᴄʀᴇᴀᴛᴇᴅ ᴀᴛ : \`${dibuatPada}\`\n`
        teksProfilDc += `╰─⬣`

        await sock.sendMessage(jid, {
          image: { url: avatarUrl },
          caption: teksProfilDc,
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

      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴘʀᴏꜰɪʟ ᴅɪꜱᴄᴏʀᴅ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ɪᴅ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorDcStalk) {
      console.error(errorDcStalk)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof ctx.reactDone === 'function') {
      await ctx.reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default plugin
