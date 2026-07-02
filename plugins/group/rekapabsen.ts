//---------------------[ PLUGIN: GROUP / REKAPABSEN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'rekapabsen',
  aliases: ['tutupabsen'],
  description: '𝘁𝘂𝘁𝘂𝗽 𝗱𝗮𝗻 𝗿𝗲𝗸𝗮𝗽 𝗮𝗯𝘀𝗲𝗻𝘀𝗶',
  emoji: '🔒',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    sock.sesiAbsen = sock.sesiAbsen || {}
    if (!sock.sesiAbsen[jid]) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇꜱɪ ᴀʙꜱᴇɴꜱɪ ʏᴀɴɢ ᴀᴋᴛɪꜰ.', msg)

    const list = sock.sesiAbsen[jid]
    const rich = new AIRich(sock)
    rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠')
    rich.addText(`**ʀᴇᴋᴀᴘ ᴀʙꜱᴇɴꜱɪ ꜰɪɴᴀʟ**\n\nꜱᴇꜱɪ ᴀʙꜱᴇɴꜱɪ ᴛᴇʟᴀʜ ᴅɪᴛᴜᴛᴜᴘ ᴏʟᴇʜ ᴀᴅᴍɪɴ. ᴛᴏᴛᴀʟ ᴋᴇʜᴀᴅɪʀᴀɴ: ${list.length} ᴏʀᴀɴɢ.`)

    if (list.length > 0) {
      const tableData = [['ɴᴏ', 'ɪᴅᴇɴᴛɪᴛᴀꜱ']]
      list.forEach((p: string, i: number) => {
        tableData.push([`${i + 1}`, `@${p.split('@')[0]}`])
      })
      rich.addTable(tableData)
    }

    await rich.send(jid, { quoted: fakeEventCombo, mentions: list })
    delete sock.sesiAbsen[jid]
  }
}
export default plugin
