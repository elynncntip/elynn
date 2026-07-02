//---------------------[ PLUGIN: STALK / IGSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'igstalk',
  aliases: ['instagramstalk', 'stalkig'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗱𝗮𝗻 𝘀𝘁𝗮𝘁𝗶𝘀𝘁𝗶𝗸 𝗽𝗿𝗼𝗳𝗶𝗹 𝗮𝗸𝘂𝗻 𝗶𝗻𝘀𝘁𝗮𝗴𝗿𝗮𝗺',
  emoji: '📸',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, axios, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ɪɴꜱᴛᴀɢʀᴀᴍ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}igstalk hosico_cat\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const targetUsername = text.trim().replace('@', '')
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/igstalk?username=${encodeURIComponent(targetUsername)}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 60000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const d = responApi.data.data

        const rich = new AIRich(sock)

        rich.setTitle('乂 𝗜𝗡𝗦𝗧𝗔𝗚𝗥𝗔𝗠 𝗦𝗧𝗔𝗟𝗞')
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

        rich.addTable([
          ['ɪɴꜰᴏʀᴍᴀᴛɪᴏɴ', 'ᴅᴇᴛᴀɪʟ ᴅᴀᴛᴀ'],
          ['ɴᴀᴍᴇ', d.name || '-'],
          ['ᴜꜱᴇʀɴᴀᴍᴇ', `@${d.username}`],
          ['ꜰᴏʟʟᴏᴡᴇʀꜱ', d.follower?.toLocaleString('id-ID') || '0'],
          ['ꜰᴏʟʟᴏᴡɪɴɢ', d.following?.toLocaleString('id-ID') || '0'],
          ['ᴛᴏᴛᴀʟ ᴘᴏꜱᴛ', d.post?.toLocaleString('id-ID') || '0'],
          ['ᴀᴄᴄᴏᴜɴᴛ ꜱᴛᴀᴛᴜꜱ', d.private ? 'ᴘʀɪᴠᴀᴛᴇ 🔒' : 'ᴘᴜʙʟɪᴄ 🔓']
        ])

        rich.addPost({
          title: d.name || targetUsername,
          username: d.username,
          profile_picture_url: d.photo,
          thumbnail_url: d.photo,
          post_caption: d.about || 'Tidak ada bio.',
          likes_count: d.follower || 0,
          comments_count: d.following || 0,
          shares_count: d.post || 0,
          source_app: 'INSTAGRAM',
          post_type: 'IMAGE',
          is_verified: false
        })

        await rich.send(jid, { quoted: fakeEventCombo })

      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴘʀᴏꜰɪʟ ɪɴꜱᴛᴀɢʀᴀᴍ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorIgStalk) {
      console.error(errorIgStalk)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default plugin
