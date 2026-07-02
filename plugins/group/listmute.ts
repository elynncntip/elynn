//---------------------[ PLUGIN: GROUP / LISTMUTE ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'listmute',
  aliases: ['cekmute'],
  description: '𝗱𝗮𝗳𝘁𝗮𝗿 𝗺𝗲𝗺𝗯𝗲𝗿 𝗱𝗶𝗯𝗶𝘀𝘂𝗸𝗮𝗻',
  emoji: '📋',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const meta = await sock.groupMetadata(jid)
    const tableData = [['ᴀᴋᴜɴ', 'ꜱᴛᴀᴛᴜꜱ']]
    const mentions: string[] = []

    for (const p of meta.participants) {
      const pid = await ctx.normalizeLid(p.id)
      const u = await ctx.getUser(pid)
      if (u && u.isMuted) {
        tableData.push([`@${pid.split('@')[0]}`, 'ᴍᴜᴛᴇᴅ'])
        mentions.push(pid)
      }
    }

    if (tableData.length === 1) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴍʙᴇʀ ʏᴀɴɢ ᴅɪʙɪꜱᴜᴋᴀɴ.', msg)

    const rich = new AIRich(sock)
    rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠')
    rich.addText('**ᴅᴀꜰᴛᴀʀ ᴍᴇᴍʙᴇʀ ᴅɪʙɪꜱᴜᴋᴀɴ**')
    rich.addTable(tableData)
    await rich.send(jid, { quoted: fakeEventCombo, mentions })
  }
}
export default plugin
