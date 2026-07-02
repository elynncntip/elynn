//---------------------[ PLUGIN: STALK / NPMSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

function apiErrorMessage(error: any): string {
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

function shortNum(num: any): string {
  if (!num) return '0'
  let n = parseInt(num)
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace('.0', '') + 'B'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K'
  return n.toString()
}

const plugin: PluginDef = {
  command: 'npmstalk',
  aliases: ['stalknpm', 'npms'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝗿𝗼𝗳𝗶𝗹 𝗮𝗸𝘂𝗻 𝗻𝗽𝗺 (𝗻𝗼𝗱𝗲 𝗽𝗮𝗰𝗸𝗮𝗴𝗲 𝗺𝗮𝗻𝗮𝗴𝗲𝗿)',
  emoji: '📦',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, axios, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ɴᴘᴍ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}npmstalk hanya_zann\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const targetUsername = text.trim()
      
      // Menggunakan konfigurasi neoxr dari settings-api
      const neoxr = config?.neoxr || {}
      const apiBase = String(neoxr.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
      const apiKey = String(neoxr.apiKey || 'yMb35i').trim() // Default menggunakan key dari neoxr-mu

      const responApi = await axios.get(`${apiBase}/npmstalk`, {
        params: { username: targetUsername, apikey: apiKey },
        timeout: Number(neoxr.timeoutMs || 45000),
        validateStatus: (status: number) => status >= 200 && status < 500
      })

      if (responApi.status >= 400) throw new Error(`Neoxr HTTP ${responApi.status}: ${responApi.data?.message || 'request ditolak'}`)

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const d = responApi.data.data

        const rich = new AIRich(sock)

        rich.setTitle('乂 𝗡𝗣𝗠 𝗦𝗧𝗔𝗟𝗞')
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

        // Neoxr mengembalikan profile pic default NPM jika user tidak memiliki avatar khusus
        rich.addImage(d.avatar || config.menuImage)

        const tabelInfo = [
          ['Information', 'Detail Data'],
          ['Username', d.username || '-'],
          ['Name', d.name || '-'],
          ['Email', d.email || '-'],
          ['Total Packages', (d.total_packages || 0).toString()],
          ['Total Collaborations', (d.total_collaborations || 0).toString()]
        ]

        rich.addTable(tabelInfo)

        let teksList = `> 乂 ᴅᴀꜰᴛᴀʀ ᴘᴀᴄᴋᴀɢᴇ 📦\n\n`
        if (d.packages && d.packages.length > 0) {
            // Membatasi tampilan paket teratas agar tidak terkena spam chat panjang
            d.packages.slice(0, 5).forEach((pkg: any) => {
                teksList += `╭─[ ✦ ${pkg.name.toUpperCase()} ]\n`
                teksList += `│ ⬡ ᴠᴇʀꜱɪ : \`v${pkg.version}\`\n`
                teksList += `│ ⬡ ᴅᴇꜱᴋʀɪᴘꜱɪ : ${pkg.description || '-'}\n`
                teksList += `╰─⬣\n\n`
            })
            teksList += `> ⬡ ʟɪɴᴋ ᴘʀᴏꜰɪʟ : https://www.npmjs.com/~${d.username}`
        } else {
            teksList += `> ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘᴀᴄᴋᴀɢᴇ ʏᴀɴɢ ᴅɪᴘᴜʙʟɪꜱʜ.\n> ⬡ ʟɪɴᴋ ᴘʀᴏꜰɪʟ : https://www.npmjs.com/~${d.username}`
        }

        rich.addText(teksList.trim())

        try {
          await rich.send(jid, { quoted: fakeEventCombo })
        } catch (errRich) {
          let fallbackText = `> 乂 ɴᴘᴍ ꜱᴛᴀʟᴋ\n`
          fallbackText += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ]\n`
          fallbackText += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${d.username}\`\n`
          fallbackText += `│ ⬡ ɴᴀᴍᴀ : \`${d.name || '-'}\`\n`
          fallbackText += `│ ⬡ ᴇᴍᴀɪʟ : \`${d.email || '-'}\`\n`
          fallbackText += `│ ⬡ ᴛᴏᴛᴀʟ ᴘᴀᴄᴋᴀɢᴇꜱ : \`${d.total_packages || 0}\`\n`
          fallbackText += `│ ⬡ ᴄᴏʟʟᴀʙᴏʀᴀᴛɪᴏɴꜱ : \`${d.total_collaborations || 0}\`\n`
          fallbackText += `╰─⬣\n\n${teksList.trim()}`

          await sock.sendMessage(jid, {
            image: { url: d.avatar || config.menuImage },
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
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴜꜱᴇʀɴᴀᴍᴇ ɴᴘᴍ \`${targetUsername}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorNpmStalk: any) {
      console.error('[NPMSTALK]', errorNpmStalk)
      await sock.sendMessage(jid, {
        text: `> ❌ @${sender.split('@')[0]} ɴᴘᴍ ꜱᴛᴀʟᴋ ɢᴀɢᴀʟ: ${apiErrorMessage(errorNpmStalk)}`,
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
