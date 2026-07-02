//---------------------[ PLUGIN: GROUP / ABSEN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'absen',
  aliases: ['mulaiabsen'],
  description: '𝗯𝘂𝗸𝗮 𝘀𝗲𝘀𝗶 𝗮𝗯𝘀𝗲𝗻𝘀𝗶',
  emoji: '📝',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, prefix, msg } = ctx
    sock.sesiAbsen = sock.sesiAbsen || {}
    if (sock.sesiAbsen[jid]) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ꜱᴇꜱɪ ᴀʙꜱᴇɴꜱɪ ᴍᴀꜱɪʜ ᴀᴋᴛɪꜰ ᴅɪ ɢʀᴜᴘ ɪɴɪ.', msg)

    sock.sesiAbsen[jid] = []
    const judul = args.join(' ') || 'ᴀʙꜱᴇɴꜱɪ ʜᴀʀɪᴀɴ'

    const btn = new Button(sock)
    btn.setTitle('𝗔𝗕𝗦𝗘𝗡𝗦𝗜').setBody(`**${judul.toUpperCase()}**\n\nꜱɪʟᴀᴋᴀɴ ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴᴄᴀᴛᴀᴛ ᴋᴇʜᴀᴅɪʀᴀɴ ᴀɴᴅᴀ ᴋᴇ ᴅᴀʟᴀᴍ ꜱɪꜱᴛᴇᴍ.`).setFooter('ᴇʟʏɴɴ ᴀɪ')
    btn.addReply('☝️ 𝗵𝗮𝗱𝗶𝗿', `${prefix}hadir`)
    await btn.send(jid, { quoted: fakeEventCombo })
  }
}
export default plugin
