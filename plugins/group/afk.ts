//---------------------[ PLUGIN: GROUP / AFK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'afk',
  aliases: ['away'],
  description: '𝘀𝗲𝘁 𝘀𝘁𝗮𝘁𝘂𝘀 𝗮𝗳𝗸',
  emoji: '💤',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, sender, args } = ctx
    const reason = args.join(' ') || 'ꜱᴇᴅᴀɴɢ ꜱɪʙᴜᴋ'
    await ctx.updateUser(sender, { afkReason: reason, afkTime: Date.now() })

    const rich = new AIRich(sock)
    rich.addText(`**ᴍᴏᴅᴇ ᴀꜰᴋ ᴀᴋᴛɪꜰ**\n\n@${sender.split('@')[0]} ꜱᴇᴋᴀʀᴀɴɢ ꜱᴇᴅᴀɴɢ ᴀꜰᴋ.\nᴀʟᴀꜱᴀɴ: ${reason}`)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: [sender] })
  }
}
export default plugin
