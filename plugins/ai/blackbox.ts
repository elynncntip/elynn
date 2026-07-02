//---------------------[ PLUGIN: AI / BLACKBOX ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'blackbox',
  aliases: ['aiblackbox'],
  description: '𝗻𝗴𝗼𝗯𝗿𝗼𝗹 𝗱𝗮𝗻 𝘁𝗮𝗻𝘆𝗮 𝗮𝗽𝗮𝗽𝘂𝗻 𝗸𝗲𝗽𝗮𝗱𝗮 𝗯𝗹𝗮𝗰𝗸𝗯𝗼𝘅 𝗮𝗶 𝘀𝗲𝗿𝗯𝗮 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀',
  emoji: '🐦',
  category: 'ai',
  categoryLabel: '𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
  categoryEmoji: '🤖',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, reactLoading, reactDone, fakeEventCombo, config, prefix, axios } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀᴛᴀᴜ ᴘᴇʀɪɴᴛᴀʜ ᴜɴᴛᴜᴋ ʙʟᴀᴄᴋʙᴏx ᴀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}blackbox ʙᴜᴀᴛᴋᴀɴ ꜰᴜɴɢꜱɪ ʟᴏɢɪɴ ɴᴏᴅᴇ.ᴊꜱ\``, msg)
      return
    }

    await reactLoading()

    try {
      const URL_API = `${String(config.neoxr?.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')}/blackbox?q=${encodeURIComponent(text.trim())}&apikey=${encodeURIComponent(config.neoxr?.apiKey || '')}`
      const responApi = await axios.get(URL_API, { timeout: 90000 })

      if (responApi.data && responApi.data.status && responApi.data.data) {
        const jawabanAi = responApi.data.data.message

        const hasCodeBlock = /```([a-zA-Z0-9+#-]+)?\n([\s\S]*?)```/.test(jawabanAi)
        const hasTable = /\|(.+)\|/.test(jawabanAi)

        if (hasCodeBlock || hasTable) {
          const { AIRich } = await import('../../lib/rich.js')
          const rich = new AIRich(sock)

          rich.setTitle('乂 𝗕𝗟𝗔𝗖𝗞𝗕𝗢𝗫 𝗔𝗜')
          rich.setFooter(`✦ ${config.botName} — ᴀɪ ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ ꜱʏꜱᴛᴇᴍ`)
          rich.setContextInfo({
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          })

          const codeRegex = /```([a-zA-Z0-9+#-]+)?\n([\s\S]*?)```/g
          let matchCode

          const parts: { type: 'text' | 'code' | 'table', content: string, lang?: string }[] = []
          let lastIndex = 0

          while ((matchCode = codeRegex.exec(jawabanAi)) !== null) {
            const textBefore = jawabanAi.substring(lastIndex, matchCode.index)
            if (textBefore.trim()) parts.push({ type: 'text', content: textBefore })

            parts.push({
              type: 'code',
              lang: matchCode[1] ? matchCode[1].trim().toLowerCase() : 'plaintext',
              content: matchCode[2]
            })
            lastIndex = codeRegex.lastIndex
          }

          const textAfter = jawabanAi.substring(lastIndex)
          if (textAfter.trim()) parts.push({ type: 'text', content: textAfter })

          if (parts.length === 0) {
            parts.push({ type: 'text', content: jawabanAi })
          }

          for (const part of parts) {
            if (part.type === 'code') {
              rich.addCode(part.lang || 'plaintext', part.content)
            } else if (part.type === 'text') {
              const lines = part.content.split('\n')
              let isInsideTable = false
              let currentTableRows: string[][] = []
              let currentTextBlock = ''

              for (const line of lines) {
                if (/\|/.test(line)) {
                  if (line.includes('---') || line.includes('-|-')) continue
                  isInsideTable = true
                  if (currentTextBlock.trim()) {
                    rich.addText(currentTextBlock.trim())
                    currentTextBlock = ''
                  }
                  const cells = line.split('|').map(c => c.trim()).filter((c, index, arr) => index !== 0 && index !== arr.length - 1)
                  if (cells.length > 0) currentTableRows.push(cells)
                } else {
                  if (isInsideTable) {
                    if (currentTableRows.length > 0) {
                      rich.addTable(currentTableRows)
                      currentTableRows = []
                    }
                    isInsideTable = false
                  }
                  currentTextBlock += line + '\n'
                }
              }

              if (currentTableRows.length > 0) {
                rich.addTable(currentTableRows)
              }
              if (currentTextBlock.trim()) {
                rich.addText(currentTextBlock.trim())
              }
            }
          }

          await rich.send(jid, { quoted: fakeEventCombo })

        } else {
          const { Button } = await import('../../lib/rich.js')

          let teksHasilBlackbox = `> 乂 ʙʟᴀᴄᴋʙᴏx ᴀɪ ᴀꜱꜱɪꜱᴛᴀɴᴛ\n`
          teksHasilBlackbox += `╭─[ ✦ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ ]\n`
          teksHasilBlackbox += `│ \`${text.trim()}\`\n`
          teksHasilBlackbox += `╰─⬣\n`
          teksHasilBlackbox += `> ⬡ ʀᴇꜱᴘᴏɴꜱ :\n\n${jawabanAi}`

          const btn = new Button(sock)

          btn.setBody(teksHasilBlackbox.trim())
          btn.setFooter('✦ ʙʟᴀᴄᴋʙᴏx ᴀɪ ꜱʏꜱᴛᴇᴍ')

          btn.setContextInfo({
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          })

          btn.addReply('🔄 𝗟𝗔𝗡𝗝𝗨𝗧𝗞𝗔𝗡', `${prefix}blackbox lanjutkan percakapan tadi`)

          await btn.send(jid, { quoted: fakeEventCombo })
        }

      } else {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴍᴇɴᴅᴀᴘᴀᴛᴋᴀɴ ʀᴇꜱᴘᴏɴꜱ ᴅᴀʀɪ ʙʟᴀᴄᴋʙᴏx ᴀɪ.`, mentions: [sender] }, { quoted: msg })
      }
    } catch (errorBlackboxFatal) {
      console.error(errorBlackboxFatal)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    await reactDone()
  }
}

export default plugin
