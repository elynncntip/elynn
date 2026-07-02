//---------------------[ PLUGIN: DOWNLOAD / TTDL ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich, ButtonV2 } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'tiktok',
  aliases: ['tt', 'ttdl'],
  description: '𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱 𝘃𝗶𝗱𝗲𝗼 𝗮𝘁𝗮𝘂 𝘀𝗹𝗶𝗱𝗲 𝘁𝗶𝗸𝘁𝗼𝗸',
  emoji: '🎵',
  category: 'downloader',

  async run(ctx) {
    const { sock, jid, text, msg, reply, axios, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      return reply(sock, jid, '> 「 ᴇʀʀᴏʀ 」 ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴛɪᴋᴛᴏᴋ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.', msg)
    }
    if (!text.startsWith('http')) {
      return reply(sock, jid, '> 「 ᴇʀʀᴏʀ 」 ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ꜰᴏʀᴍᴀᴛ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
    }

    await reactLoading()

    try {
      const responApiTiktok = await axios.get(`${String(config.cuki?.apiBase || 'https://api.cuki.biz.id/api').replace(/\/$/, '')}/downloader/tiktok?apikey=${encodeURIComponent(config.cuki?.apiKey || '')}&url=${encodeURIComponent(text.trim())}`)

      if (responApiTiktok.data && responApiTiktok.data.statusCode === 200 && responApiTiktok.data.success) {
        const dataTiktok = responApiTiktok.data.results
        const richMessageTiktok = new AIRich(sock)

        richMessageTiktok.setTitle(config.botName)

        let teksInformasiTiktok = `> 乂 *ᴛɪᴋᴛᴏᴋ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n`
        teksInformasiTiktok += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ* ]\n`
        teksInformasiTiktok += `│ ⬡ ᴀᴜᴛʜᴏʀ : __${dataTiktok.author.nickname}__ (\`@${dataTiktok.author.unique_id}\`)\n`
        teksInformasiTiktok += `│ ⬡ ᴍᴜꜱɪᴋ : __${dataTiktok.music_info.title}__ ━ \`${dataTiktok.music_info.author}\`\n`
        teksInformasiTiktok += `│ ⬡ ᴠɪᴇᴡꜱ : \`${dataTiktok.stats.play_count}\` ┃ ʟɪᴋᴇꜱ : \`${dataTiktok.stats.digg_count}\`\n`
        teksInformasiTiktok += `│ ⬡ ꜱʜᴀʀᴇꜱ : \`${dataTiktok.stats.share_count}\` ┃ ᴄᴏᴍᴍᴇɴᴛꜱ : \`${dataTiktok.stats.comment_count}\`\n`
        teksInformasiTiktok += `╰─⬣\n\n`

        const captionVideoTiktok = dataTiktok.title || dataTiktok.caption
        if (captionVideoTiktok) {
          teksInformasiTiktok += `╭─[ ✦ *ᴄᴀᴘᴛɪᴏɴ* ]\n`
          teksInformasiTiktok += `│ ${captionVideoTiktok.split('\n').join('\n│ ')}\n`
          teksInformasiTiktok += `╰─⬣\n\n`
        }

        richMessageTiktok.addText(teksInformasiTiktok)

        if (dataTiktok.images && dataTiktok.images.length > 0) {
          richMessageTiktok.addImage(dataTiktok.images)
        } else {
          richMessageTiktok.addVideo(dataTiktok.nowm)
        }

        await richMessageTiktok.send(jid, { quoted: fakeEventCombo })

        if (dataTiktok.images && dataTiktok.images.length > 0 && dataTiktok.music_info && dataTiktok.music_info.play) {
          const responBufferAudio = await axios.get(dataTiktok.music_info.play, { responseType: 'arraybuffer' })
          const bufferAudioTiktok = Buffer.from(responBufferAudio.data, 'binary')
          await sock.sendMessage(jid, {
            audio: bufferAudioTiktok,
            mimetype: 'audio/mpeg',
            ptt: false
          }, { quoted: fakeEventCombo })
        }

        const tombolMusikTiktok = new ButtonV2(sock)
        tombolMusikTiktok.setTitle('𝗠𝗨𝗦𝗜𝗖 𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥')
        tombolMusikTiktok.setBody('> ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴏᴡɴʟᴏᴀᴅ ᴀᴜᴅɪᴏ ᴍᴘ3 ᴅᴀʀɪ ᴠɪᴅᴇᴏ ɪɴɪ.')
        tombolMusikTiktok.setFooter('ᴇʟʏɴɴ ᴀɪ')
        tombolMusikTiktok.addButton('🎵 𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱 𝗮𝘂𝗱𝗶𝗼', `.ttmusic ${text.trim()}`)
        await tombolMusikTiktok.send(jid, { quoted: fakeEventCombo })

      } else {
        await reply(sock, jid, '> 「 ᴇʀʀᴏʀ 」 ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴅᴀʀɪ ᴀᴘɪ, ꜱɪʟᴀᴋᴀɴ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.', msg)
      }
    } catch (error) {
      await reply(sock, jid, '> 「 ᴇʀʀᴏʀ 」 ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ꜱᴀᴀᴛ ᴍᴇᴍᴘʀᴏꜱᴇꜱ ᴘᴇʀᴍɪɴᴛᴀᴀɴ ᴀɴᴅᴀ.', msg)
    }

    await reactDone()
  }
}

export default plugin
