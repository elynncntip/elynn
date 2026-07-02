//---------------------[ PLUGIN: GROUP / SETLEAVE ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'setleave',
  aliases: ['ubahleave'],
  description: '𝗮𝘁𝘂𝗿 𝘁𝗲𝗸𝘀 𝗹𝗲𝗮𝘃𝗲',
  emoji: '👋',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, msg } = ctx
    const text = args.join(' ')
    if (!text) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʟᴇᴀᴠᴇ ʙᴀʀᴜ.', msg)

    await ctx.updateGroup?.(jid, { leaveText: text })

    const rich = new AIRich(sock)
    rich.addText(`**ʟᴇᴀᴠᴇ ᴅɪᴘᴇʀʙᴀʀᴜɪ**\n\nᴛᴇᴋꜱ ᴘᴇʀᴘɪꜱᴀʜᴀɴ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴜʙᴀʜ ᴍᴇɴᴊᴀᴅɪ:\n${text}`)
    await rich.send(jid, { quoted: fakeEventCombo })
  }
}
export default plugin
