//---------------------[ PLUGIN: GROUP / LISTAFK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'listafk',
  aliases: ['cekafk'],
  description: '𝗰𝗲𝗸 𝗺𝗲𝗺𝗯𝗲𝗿 𝗮𝗳𝗸',
  emoji: '📋',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const meta = await sock.groupMetadata(jid)
    const tableData = [['ᴀᴋᴜɴ', 'ᴀʟᴀꜱᴀɴ']]
    const mentions: string[] = []

    for (const p of meta.participants) {
      const pid = await ctx.normalizeLid(p.id)
      const u = await ctx.getUser(pid)
      if (u && u.afkTime) {
        tableData.push([`@${pid.split('@')[0]}`, u.afkReason || 'ꜱɪʙᴜᴋ'])
        mentions.push(pid)
      }
    }

    if (tableData.length === 1) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴍʙᴇʀ ʏᴀɴɢ ꜱᴇᴅᴀɴɢ ᴀꜰᴋ.', msg)

    const rich = new AIRich(sock)
    rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠')
    rich.addText('**ᴅᴀꜰᴛᴀʀ ᴍᴇᴍʙᴇʀ ᴀꜰᴋ**')
    rich.addTable(tableData)
    await rich.send(jid, { quoted: fakeEventCombo, mentions })
  }
}
export default plugin
