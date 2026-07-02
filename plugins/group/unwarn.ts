//---------------------[ PLUGIN: GROUP / UNWARN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'unwarn',
  aliases: ['delwarn'],
  description: '𝗵𝗮𝗽𝘂𝘀 𝗽𝗲𝗿𝗶𝗻𝗴𝗮𝘁𝗮𝗻',
  emoji: '🛡️',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const target = await ctx.getTargetJid()
    if (!target) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ ʏᴀɴɢ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴡᴀʀɴ ɴʏᴀ.', msg)

    const user = await ctx.getUser(target)
    if (!user.warn || user.warn === 0) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴍᴇᴍɪʟɪᴋɪ ᴘᴇʀɪɴɢᴀᴛᴀɴ.', msg)

    const newWarn = user.warn - 1
    await ctx.updateUser(target, { warn: newWarn })

    const rich = new AIRich(sock)
    rich.addText(`**ᴘᴇɴɢᴀᴍᴘᴜɴᴀɴ**\n\nᴘᴇʀɪɴɢᴀᴛᴀɴ ᴜɴᴛᴜᴋ @${target.split('@')[0]} ᴛᴇʟᴀʜ ᴅɪʜᴀᴘᴜꜱ.\nꜱɪꜱᴀ ᴘᴇʀɪɴɢᴀᴛᴀɴ: ${newWarn}/3`)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
  }
}
export default plugin
