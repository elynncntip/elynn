//---------------------[ PLUGIN: GROUP / DEL ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'del',
  aliases: ['delete', 'hapus'],
  description: '𝗵𝗮𝗽𝘂𝘀 𝗽𝗲𝘀𝗮𝗻',
  emoji: '🗑️',
  category: 'group',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,
  needsQuoted: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, quotedKey, msg } = ctx
    try {
      await sock.sendMessage(jid, { delete: quotedKey! })
      const rich = new AIRich(sock)
      rich.addTip('ꜱɪꜱᴛᴇᴍ ʙᴇʀʜᴀꜱɪʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ᴘᴇꜱᴀɴ ᴛᴇʀꜱᴇʙᴜᴛ.')
      await rich.send(jid, { quoted: fakeEventCombo })
    } catch {
      await ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ᴘᴇꜱᴀɴ. ᴘᴀꜱᴛɪᴋᴀɴ ᴘᴇꜱᴀɴ ʙᴇʟᴜᴍ ᴛᴇʀʟᴀʟᴜ ʟᴀᴍᴀ.', msg)
    }
  }
}
export default plugin
