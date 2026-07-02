//---------------------[ PLUGIN: GROUP / ANTILINKGUARD ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getGroupSettings } from '../../database/groupSettings.js'

const LINK_REGEX = /(?:https?:\/\/|www\.)[^\s]+|chat\.whatsapp\.com\/[A-Za-z0-9_-]+/i

const plugin: PluginDef = {
  category: 'group',
  onAllMessages: true,
  isGroup: true,
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶𝗹𝗶𝗻𝗸 𝗽𝗲𝗿𝘀𝗶𝘀𝘁𝗲𝗻 𝗱𝗲𝗻𝗴𝗮𝗻 𝘀𝗶𝘀𝘁𝗲𝗺 𝘄𝗮𝗿𝗻',
  async run(ctx: PluginCtx) {
    const settings = getGroupSettings(ctx.jid)
    if (!settings.antilink || !ctx.body || !LINK_REGEX.test(String(ctx.body))) return

    const info = await ctx.getGroupAdminInfo(ctx.jid, ctx.sender, ctx.msg)
    if (!info?.isBotAdmin || info.isSenderAdmin || ctx.isOwnerMsg) return

    ;(ctx.msg as any).__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}

    const user = await ctx.getUser(sender)
    const warns = Number(user.warn || 0) + 1
    if (warns >= 3) {
      const actionJid = await ctx.getGroupParticipantActionJid(info.participants, sender)
      await ctx.updateUser(sender, { warn: 0 })
      if (actionJid) {
        try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [actionJid], 'remove') } catch {}
      }
      await ctx.sock.sendMessage(ctx.jid, {
        text: `> 🚫 @${sender.split('@')[0]} ᴍᴇɴɢɪʀɪᴍ ʟɪɴᴋ ᴅᴀɴ ᴍᴇɴᴄᴀᴘᴀɪ 3/3 ᴡᴀʀɴ.\n> ᴘᴇꜱᴀɴ ᴅɪʜᴀᴘᴜꜱ${actionJid ? ' ᴅᴀɴ ᴀᴋᴜɴ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ' : ''}.`,
        mentions: [sender]
      })
      return
    }

    await ctx.updateUser(sender, { warn: warns })
    await ctx.sock.sendMessage(ctx.jid, {
      text: `> ⚠️ ʟɪɴᴋ ᴅᴀʀɪ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ. ᴡᴀʀɴ *${warns}/3*.`,
      mentions: [sender]
    })
  }
}

export default plugin
