//---------------------[ PLUGIN: GROUP / SETWELCOME ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'setwelcome',
  aliases: ['ubahwelcome'],
  description: '𝗮𝘁𝘂𝗿 𝘁𝗲𝗸𝘀 𝘄𝗲𝗹𝗰𝗼𝗺𝗲',
  emoji: '👋',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, msg } = ctx
    const text = args.join(' ')
    if (!text) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ᴡᴇʟᴄᴏᴍᴇ ʙᴀʀᴜ.', msg)

    await ctx.updateGroup?.(jid, { welcomeText: text })

    const rich = new AIRich(sock)
    rich.addText(`**ᴡᴇʟᴄᴏᴍᴇ ᴅɪᴘᴇʀʙᴀʀᴜɪ**\n\nᴛᴇᴋꜱ ꜱᴀᴍʙᴜᴛᴀɴ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴜʙᴀʜ ᴍᴇɴᴊᴀᴅɪ:\n${text}`)
    await rich.send(jid, { quoted: fakeEventCombo })
  }
}
export default plugin
