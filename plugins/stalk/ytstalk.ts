//---------------------[ PLUGIN: STALK / YTSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

function apiErrorMessage(error) {
  const data = error?.response?.data
  const code = String(error?.code || '')
  const message = String(error?.message || error || '')
  if (code === 'ECONNABORTED' || /timeout|aborted/i.test(message)) return 'server Neoxr timeout.'
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'domain API Neoxr tidak dapat di-resolve dari server.'
  if (code === 'ECONNREFUSED') return 'server API Neoxr menolak koneksi.'
  if (code === 'ECONNRESET') return 'koneksi API Neoxr terputus.'
  const detail = data?.message || data?.msg || data?.reason || data?.error?.message || data?.error
  if (detail) return typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 400)
  return message || 'kesalahan API tidak diketahui.'
}

const plugin: PluginDef = {
  command: 'ytstalk',
  aliases: ['youtubestalk', 'stalkyt'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝗿𝗼𝗳𝗶𝗹 𝗰𝗵𝗮𝗻𝗻𝗲𝗹 𝘆𝗼𝘂𝘁𝘂𝗯𝗲',
  emoji: '📺',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, axios, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ʏᴏᴜᴛᴜʙᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}ytstalk mrbeast\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const targetUsername = text.trim()
      const neoxrConfig = config?.neoxr || {}
      const apiBase = String(neoxrConfig.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
      const apiKey = String(neoxrConfig.apiKey || 'yMb35i').trim()

      const responApi = await axios.get(`${apiBase}/ytstalk`, {
        params: { username: targetUsername, apikey: apiKey },
        timeout: 45000,
        validateStatus: (status) => status >= 200 && status < 500
      })
      if (responApi.status >= 400) throw new Error(`Neoxr HTTP ${responApi.status}: ${responApi.data?.message || responApi.data?.msg || 'request ditolak'}`)

      const providerError = responApi.data?.message || responApi.data?.msg || responApi.data?.reason || responApi.data?.error
      if ((!responApi.data?.status || !responApi.data?.data) && providerError) {
        throw new Error(typeof providerError === 'string' ? providerError : JSON.stringify(providerError))
      }

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const c = responApi.data.data

        const rich = new AIRich(sock)

        rich.setTitle('乂 <b>𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗦𝗧𝗔𝗟𝗞</b>')
        rich.setFooter(`✦ ${config.botName || 'Bot'}`)
        rich.setContextInfo({
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        })

        // Menggunakan properti 'avatar' dari API Neoxr, fallback ke menuImage jika kosong
        rich.addImage(c.avatar || config.menuImage)

        const tabelInfo = [
          ['Information', 'Detail Data'],
          ['Name', c.name || '-'],
          ['ID Channel', c.id || '-'],
          ['Subscribers', c.subscribers || '0'],
          ['Total Video', c.videos || '0']
        ]

        rich.addTable(tabelInfo)

        let teksList = `> 乂 ᴅᴇꜱᴋʀɪᴘꜱɪ ᴄʜᴀɴɴᴇʟ 📝\n\n`
        teksList += `${c.description || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴅᴇꜱᴋʀɪᴘꜱɪ ᴄʜᴀɴɴᴇʟ.'}\n\n`
        teksList += `> ⬡ ʟɪɴᴋ ᴄʜᴀɴɴᴇʟ : ${c.url || 'https://youtube.com'}`

        rich.addText(teksList.trim())
        if (c.url) rich.addSuggest([c.url])

        try {
          await rich.send(jid, { quoted: fakeEventCombo })
        } catch (errRich) {
          let fallbackText = `> 乂 ʏᴏᴜᴛᴜʙᴇ ꜱᴛᴀʟᴋ\n`
          fallbackText += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ]\n`
          fallbackText += `│ ⬡ ɴᴀᴍᴀ : \`${c.name || '-'}\`\n`
          fallbackText += `│ ⬡ ɪᴅ : \`${c.id || '-'}\`\n`
          fallbackText += `│ ⬡ ꜱᴜʙꜱᴄʀɪʙᴇʀꜱ : \`${c.subscribers || 0}\`\n`
          fallbackText += `│ ⬡ ᴛᴏᴛᴀʟ ᴠɪᴅᴇᴏ : \`${c.videos || 0}\`\n`
          fallbackText += `╰─⬣\n\n${teksList.trim()}`

          await sock.sendMessage(jid, {
            image: { url: c.avatar || config.menuImage },
            caption: fallbackText,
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
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴄʜᴀɴɴᴇʟ ʏᴏᴜᴛᴜʙᴇ \`${targetUsername}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorYtStalk) {
      console.error('[YTSTALK]', errorYtStalk)
      await sock.sendMessage(jid, {
        text: `> ❌ @${sender.split('@')[0]} ʏᴏᴜᴛᴜʙᴇ ꜱᴛᴀʟᴋ ɢᴀɢᴀʟ: ${apiErrorMessage(errorYtStalk)}`,
        mentions: [sender]
      }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default plugin
