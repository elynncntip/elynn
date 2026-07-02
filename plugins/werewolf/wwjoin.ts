//---------------------[ PLUGIN: WEREWOLF / WWJOIN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getWerewolfSession, registerWerewolfJoin } from '../../database/werewolf.js'

const plugin: PluginDef = {
  command: 'wwjoin',
  aliases: ['joinww'],
  description: '𝗺𝗲𝗻𝗱𝗮𝗳𝘁𝗮𝗿𝗸𝗮𝗻 𝗽𝗲𝗺𝗮𝗶𝗻 𝗱𝗮𝗻 𝗺𝗲𝗺𝗲𝗿𝗶𝗸𝘀𝗮 𝗷𝗮𝗹𝘂𝗿 𝗣𝗠 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳',
  emoji: '➕',
  category: 'game',
  isGroup: true,
  async run(ctx: PluginCtx) {
    const session = getWerewolfSession(ctx.jid)
    if (!session) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɢʀᴜᴘ ɪɴɪ ʙᴜᴋᴀɴ ʟᴏʙʙʏ ᴡᴇʀᴇᴡᴏʟꜰ ʏᴀɴɢ ᴅɪʙᴜᴀᴛ ʙᴏᴛ.', ctx.msg)
    if (session.phase !== 'lobby') return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴇɴᴅᴀꜰᴛᴀʀᴀɴ ꜱᴜᴅᴀʜ ᴅɪᴛᴜᴛᴜᴘ ᴋᴀʀᴇɴᴀ ᴘᴇʀᴍᴀɪɴᴀɴ ᴛᴇʟᴀʜ ᴅɪᴍᴜʟᴀɪ.', ctx.msg)
    try {
      const jid = await ctx.normalizeLid(ctx.sender)
      const result = await registerWerewolfJoin(ctx.jid, jid, ctx.msg.pushName || jid.split('@')[0])
      if (result.locked) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘᴇɴᴅᴀꜰᴛᴀʀᴀɴ ꜱᴜᴅᴀʜ ᴅɪᴋᴜɴᴄɪ ᴋᴀʀᴇɴᴀ ᴘᴇʀᴍᴀɪɴᴀɴ ᴛᴇʟᴀʜ ᴅɪᴍᴜʟᴀɪ.', ctx.msg)
      if (result.otherSession) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅɪ ꜱᴇꜱɪ ᴡᴇʀᴇᴡᴏʟꜰ ʟᴀɪɴ.', ctx.msg)
      if (result.full) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʟᴏʙʙʏ ꜱᴜᴅᴀʜ ᴘᴇɴᴜʜ (10 ᴘᴇᴍᴀɪɴ).', ctx.msg)
      if (!result.pmReady) {
        return ctx.reply(ctx.sock, ctx.jid, `> ⚠️ ᴋᴀᴍᴜ ᴛᴇʀᴅᴀꜰᴛᴀʀ, ᴛᴇᴛᴀᴘɪ ʙᴏᴛ ʙᴇʟᴜᴍ ᴅᴀᴘᴀᴛ ᴍᴇɴɢɪʀɪᴍ ᴘᴍ. ʙᴜᴋᴀ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ʙᴏᴛ, ᴋɪʀɪᴍ \`${ctx.prefix}ping\`, ʟᴀʟᴜ ᴜʟᴀɴɢɪ \`${ctx.prefix}wwjoin\` ᴅɪ ɢʀᴜᴘ.`, ctx.msg)
      }
      if (result.duplicate) return ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅᴀɴ ᴊᴀʟᴜʀ ᴘᴍ ʀᴏʟᴇ ꜱᴜᴅᴀʜ ꜱɪᴀᴘ 📩.', ctx.msg)
      return ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴋᴀᴍᴜ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅᴀɴ ᴘᴍ ꜱɪᴀᴘ 📩. ᴊᴜᴍʟᴀʜ ᴘᴇᴍᴀɪɴ: *${result.count || session.players.length}/10*.`, ctx.msg)
    } catch (error: any) {
      return ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴘᴇɴᴅᴀꜰᴛᴀʀᴀɴ ᴡᴇʀᴇᴡᴏʟꜰ ɢᴀɢᴀʟ: ${error?.message || error}`, ctx.msg)
    }
  }
}

export default plugin
