//---------------------[ PLUGIN: GROUP / TAGADMIN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich, Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'tagadmin',
  aliases: ['admintag'],
  description: '𝗧𝗮𝗴 𝘀𝗲𝗺𝘂𝗮 𝗮𝗱𝗺𝗶𝗻 𝗴𝗿𝘂𝗽 𝘀𝗲𝗸𝗮𝗹𝗶𝗴𝘂𝘀',
  emoji: '👑',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, msg, text, reply, fakeEventCombo, config } = ctx

    await ctx.reactLoading()

    const meta = await sock.groupMetadata(jid)
    const admins = meta.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin')

    const adminIds = await Promise.all(admins.map(a => ctx.normalizeLid(a.id)))

    if (!admins.length) {
      await ctx.reactDone()
      return reply(sock, jid, '> ⬣ ɢᴀ ᴀᴅᴀ ᴀᴅᴍɪɴ ᴅɪ ɢʀᴜᴘ ɪɴɪ', msg)
    }

    const pesanCustom = text?.trim() || null

    const rich = new AIRich(sock)
    rich
      .setTitle(`${config.botName}`)
      .addText(
        `**ᴛᴀɢ ᴀᴅᴍɪɴ** — *${meta.subject}*\n` +
        (pesanCustom ? `\n${pesanCustom}\n` : '')
      )
      .addTable([
        ['ɴᴏ', 'ɴᴏᴍᴏʀ', 'ʀᴏʟᴇ'],
        ...admins.map((a, i) => [
          String(i + 1),
          adminIds[i].split('@')[0],
          a.admin === 'superadmin' ? 'ᴏᴡɴᴇʀ ɢʀᴜᴘ' : 'ᴀᴅᴍɪɴ'
        ])
      ])
      .addTip(`ᴛᴏᴛᴀʟ ${admins.length} ᴀᴅᴍɪɴ ᴀᴋᴛɪꜰ ᴅɪ *${meta.subject}*`)
      .addSuggest(['tagall', 'infogroup', 'listmember'])

    await rich.send(jid, { quoted: fakeEventCombo })

    const mentions = adminIds
    const teks = admins.map((a, i) =>
      `${i + 1}. @${adminIds[i].split('@')[0]} — ${a.admin === 'superadmin' ? 'ᴏᴡɴᴇʀ' : 'ᴀᴅᴍɪɴ'}`
    ).join('\n')

    await sock.sendMessage(jid, {
      text: `ᴛᴀɢ ᴀᴅᴍɪɴ *${meta.subject}*\n\n${teks}`,
      mentions
    })

    await ctx.reactDone()
  }
}

export default plugin
