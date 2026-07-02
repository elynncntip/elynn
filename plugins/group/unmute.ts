//---------------------[ PLUGIN: GROUP / UNMUTE ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'unmuteuser',
  aliases: ['buka_suara'],
  description: '𝗯𝘂𝗸𝗮 𝗺𝘂𝘁𝗲 𝗺𝗲𝗺𝗯𝗲𝗿',
  emoji: '🔊',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const target = await ctx.getTargetJid()
    if (!target) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ.', msg)

    await ctx.updateUser(target, { isMuted: false })

    const rich = new AIRich(sock)
    rich.addText(`**ᴍᴜᴛᴇ ᴅɪᴄᴀʙᴜᴛ**\n\n@${target.split('@')[0]} ꜱᴇᴋᴀʀᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ᴋᴇᴍʙᴀʟɪ ᴛᴀɴᴘᴀ ᴅɪʜᴀᴘᴜꜱ ᴏᴛᴏᴍᴀᴛɪꜱ.`)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
  }
}
export default plugin
