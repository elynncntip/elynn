//---------------------[ PLUGIN: GROUP / WARN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'warn',
  aliases: ['strike'],
  description: '𝗯𝗲𝗿𝗶𝗸𝗮𝗻 𝗽𝗲𝗿𝗶𝗻𝗴𝗮𝘁𝗮𝗻',
  emoji: '⚠️',
  category: 'group',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const target = await ctx.getTargetJid()
    if (!target) return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ.', msg)

    const participants = ctx.groupParticipants || (await sock.groupMetadata(jid)).participants || []
    const targetParticipant = await ctx.findGroupParticipant(participants, target)
    if (!targetParticipant) {
      return ctx.reply(sock, jid, '> ⬣ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ɢʀᴜᴘ.', msg)
    }
    if (await ctx.isGroupParticipantAdmin(participants, target)) {
      return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴡᴀʀɴ ꜱᴇꜱᴀᴍᴀ ᴀᴅᴍɪɴ.', msg)
    }
    const targetActionJid = targetParticipant.id || targetParticipant.lid || targetParticipant.phoneNumber || target

    const user = await ctx.getUser(target)
    const warns = (user.warn || 0) + 1

    const rich = new AIRich(sock)
    if (warns >= 3) {
      await ctx.updateUser(target, { warn: 0 })
      rich.addText(`**ᴇᴋꜱᴇᴋᴜꜱɪ ᴋɪᴄᴋ**\n\nᴛᴀʀɢᴇᴛ @${target.split('@')[0]} ᴛᴇʟᴀʜ ᴍᴇɴᴄᴀᴘᴀɪ ʙᴀᴛᴀꜱ ᴍᴀᴋꜱɪᴍᴀʟ ᴘᴇʀɪɴɢᴀᴛᴀɴ (3/3) ᴅᴀɴ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ ᴏᴛᴏᴍᴀᴛɪꜱ ᴏʟᴇʜ ꜱɪꜱᴛᴇᴍ.`)
      await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
      await sock.groupParticipantsUpdate(jid, [targetActionJid], 'remove')
    } else {
      await ctx.updateUser(target, { warn: warns })
      rich.addText(`**ᴘᴇʀɪɴɢᴀᴛᴀɴ ʙᴀʀᴜ**\n\nᴛᴀʀɢᴇᴛ: @${target.split('@')[0]}\nᴛᴏᴛᴀʟ ᴘᴇʟᴀɴɢɢᴀʀᴀɴ: ${warns}/3`)
      rich.addTip('ᴊɪᴋᴀ ᴍᴇɴᴄᴀᴘᴀɪ 3 ᴘᴇʀɪɴɢᴀᴛᴀɴ, ꜱɪꜱᴛᴇᴍ ᴀᴋᴀɴ ᴍᴇɴɢᴇᴋꜱᴇᴋᴜꜱɪ ᴋɪᴄᴋ ᴏᴛᴏᴍᴀᴛɪꜱ.')
      await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
    }
  }
}
export default plugin
