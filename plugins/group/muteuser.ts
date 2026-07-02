//---------------------[ PLUGIN: GROUP / MUTEUSER ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'muteuser',
  aliases: ['bisukan'],
  description: '𝗯𝗶𝘀𝘂𝗸𝗮𝗻 𝗺𝗲𝗺𝗯𝗲𝗿',
  emoji: '🔇',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const target = await ctx.getTargetJid()
    if (!target) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ.', msg)

    const participants = ctx.groupParticipants || (await sock.groupMetadata(jid)).participants || []
    if (await ctx.isGroupParticipantAdmin(participants, target)) {
      return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴍᴜᴛᴇ ᴀᴅᴍɪɴ.', msg)
    }

    await ctx.updateUser(target, { isMuted: true })

    const rich = new AIRich(sock)
    rich.addText(`**ᴍᴜᴛᴇ ᴀᴋᴛɪꜰ**\n\n@${target.split('@')[0]} ᴛᴇʟᴀʜ ᴅɪʙɪꜱᴜᴋᴀɴ ᴅɪ ꜱɪꜱᴛᴇᴍ ᴅᴀᴛᴀʙᴀꜱᴇ.\nꜱᴇᴛɪᴀᴘ ᴘᴇꜱᴀɴɴʏᴀ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴏᴛᴏᴍᴀᴛɪꜱ.`)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
  }
}
export default plugin
