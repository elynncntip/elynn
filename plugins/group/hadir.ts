//---------------------[ PLUGIN: GROUP / HADIR ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'hadir',
  aliases: ['ikut'],
  description: '𝗶𝘀𝗶 𝗮𝗯𝘀𝗲𝗻𝘀𝗶',
  emoji: '☝️',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, sender, msg } = ctx
    sock.sesiAbsen = sock.sesiAbsen || {}
    if (!sock.sesiAbsen[jid]) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇꜱɪ ᴀʙꜱᴇɴꜱɪ ʏᴀɴɢ ᴀᴋᴛɪꜰ.', msg)
    if (sock.sesiAbsen[jid].includes(sender)) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ᴀɴᴅᴀ ꜱᴜᴅᴀʜ ᴍᴇɴᴄᴀᴛᴀᴛ ᴋᴇʜᴀᴅɪʀᴀɴ ꜱᴇʙᴇʟᴜᴍɴʏᴀ.', msg)

    sock.sesiAbsen[jid].push(sender)

    const rich = new AIRich(sock)
    rich.addText(`**ᴋᴇʜᴀᴅɪʀᴀɴ ᴅɪᴛᴇʀɪᴍᴀ**\n\n@${sender.split('@')[0]} ʙᴇʀʜᴀꜱɪʟ ᴀʙꜱᴇɴ ᴘᴀᴅᴀ ᴜʀᴜᴛᴀɴ ᴋᴇ-${sock.sesiAbsen[jid].length}.`)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: [sender] })
  }
}
export default plugin
