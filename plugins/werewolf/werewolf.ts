//---------------------[ PLUGIN: WEREWOLF / WEREWOLF ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createWerewolfLobby, getWerewolfReachoutStatus, getWerewolfSession, werewolfStatusText } from '../../database/werewolf.js'

function formatRestrictionStatus(status: any) {
  if (!status?.supported) return '> ⬣ ꜱᴏᴄᴋᴇᴛ ʙᴀɪʟᴇʏꜱ ɪɴɪ ᴛɪᴅᴀᴋ ᴍᴇɴʏᴇᴅɪᴀᴋᴀɴ ᴘᴇᴍᴇʀɪᴋꜱᴀᴀɴ ʀᴇᴀᴄʜᴏᴜᴛ ᴛɪᴍᴇʟᴏᴄᴋ.'
  if (status?.checkFailed) return '> ⚠️ ꜱᴛᴀᴛᴜꜱ ʀᴇꜱᴛʀɪᴄᴛɪᴏɴ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪʙᴀᴄᴀ ꜱᴀᴀᴛ ɪɴɪ. ᴄᴏʙᴀ ʟᴀɢɪ ᴀᴛᴀᴜ ᴘᴇʀɪᴋꜱᴀ ʟᴏɢ ꜱᴏᴄᴋᴇᴛ.'
  const end = status?.timeEnforcementEnds
    ? new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'short' }).format(new Date(status.timeEnforcementEnds))
    : '-'
  return `乂 *ᴡᴇʀᴇᴡᴏʟꜰ ʀᴇᴀᴄʜᴏᴜᴛ* 🐺

╭─[ ✦ *ᴀᴄᴄᴏᴜɴᴛ ꜱᴛᴀᴛᴜꜱ* ]
│ ⬡ ʀᴇꜱᴛʀɪᴄᴛᴇᴅ : *${status.isActive ? 'ʏᴇꜱ' : 'ɴᴏ'}*
│ ⬡ ᴇɴᴅ : *${end}*
│ ⬡ ᴛʏᴘᴇ : *${status.enforcementType ?? '-'}*
╰─⬣

${status.isActive ? '⬡ ᴊᴀʟᴀɴᴋᴀɴ ʟᴏʙʙʏ ᴅᴀʀɪ ᴘᴄ ꜱᴇᴛᴇʟᴀʜ ʜᴏꜱᴛ ᴍᴇɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ᴋᴇ ʙᴏᴛ. ᴊɪᴋᴀ ɢʀᴏᴜᴘᴄʀᴇᴀᴛᴇ ᴛᴇᴛᴀᴘ ᴅɪᴛᴏʟᴀᴋ, ᴛᴜɴɢɢᴜ ʀᴇꜱᴛʀɪᴄᴛɪᴏɴ ʙᴇʀᴀᴋʜɪʀ.' : '⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʀᴇᴀᴄʜᴏᴜᴛ ᴛɪᴍᴇʟᴏᴄᴋ ᴀᴋᴛɪꜰ ʏᴀɴɢ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ.'}

ᴇʟʏɴɴ ᴀɪ`
}

const plugin: PluginDef = {
  command: 'werewolf',
  aliases: ['ww', 'wwstart'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗴𝗿𝘂𝗽 𝗸𝗵𝘂𝘀𝘂𝘀 𝗱𝗮𝗻 𝗹𝗼𝗯𝗯𝘆 𝗪𝗲𝗿𝗲𝘄𝗼𝗹𝗳',
  emoji: '🐺',
  category: 'game',
  cooldown: 10000,
  async run(ctx: PluginCtx) {
    const action = ctx.cmd === 'wwstart' ? 'start' : String(ctx.args[0] || '').toLowerCase()
    if (!action || action === 'help') {
      return ctx.reply(ctx.sock, ctx.jid,
        `乂 *ᴡᴇʀᴇᴡᴏʟꜰ ɢᴀᴍᴇ* 🐺\n\n` +
        `╭─[ ✦ *ᴄᴏᴍᴍᴀɴᴅ* ]\n` +
        `│ ⬡ \`${ctx.prefix}ww start\` — ʙᴜᴀᴛ ɢʀᴜᴘ ɢᴀᴍᴇ\n` +
        `│ ⬡ \`${ctx.prefix}ww check\` — ᴄᴇᴋ ʀᴇꜱᴛʀɪᴄᴛɪᴏɴ ᴀᴋᴜɴ\n` +
        `│ ⬡ \`${ctx.prefix}wwjoin\` — ᴄᴇᴋ/ᴅᴀꜰᴛᴀʀ ᴅᴀɴ ᴛᴇꜱ ᴘᴍ\n` +
        `│ ⬡ \`${ctx.prefix}wwgo\` — ᴍᴜʟᴀɪ ᴅᴀʀɪ ʟᴏʙʙʏ\n` +
        `│ ⬡ \`${ctx.prefix}wwstatus\` — ꜱᴛᴀᴛᴜꜱ ꜱᴇꜱɪ\n` +
        `│ ⬡ \`${ctx.prefix}wwrole\` — ʟɪʜᴀᴛ ʀᴏʟᴇ ᴠɪᴀ ᴘᴄ\n` +
        `│ ⬡ \`${ctx.prefix}wwkill <no>\` — ᴀᴋꜱɪ ꜱᴇʀɪɢᴀʟᴀ\n` +
        `│ ⬡ \`${ctx.prefix}wwprotect <no>\` — ᴀᴋꜱɪ ᴘᴇʟɪɴᴅᴜɴɢ\n` +
        `│ ⬡ \`${ctx.prefix}wwseer <no>\` — ᴀᴋꜱɪ ᴘᴇɴᴇʀᴀᴡᴀɴɢ\n` +
        `│ ⬡ \`${ctx.prefix}wwvote <no/skip>\` — ᴠᴏᴛɪɴɢ\n` +
        `╰─⬣\n\n⬡ ɢᴀᴍᴇ ʜᴀɴʏᴀ ʙᴇʀᴊᴀʟᴀɴ ᴅɪ ɢʀᴜᴘ ʏᴀɴɢ ᴅɪʙᴜᴀᴛ ᴏᴛᴏᴍᴀᴛɪꜱ ᴏʟᴇʜ ʙᴏᴛ.\n⬡ ᴅɪꜱᴀʀᴀɴᴋᴀɴ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ \`${ctx.prefix}ww start\` ᴅᴀʀɪ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.\n\nᴇʟʏɴɴ ᴀɪ`, ctx.msg)
    }
    if (action === 'check') {
      await ctx.reactLoading()
      const status = await getWerewolfReachoutStatus()
      await ctx.reactDone().catch(() => {})
      return ctx.reply(ctx.sock, ctx.jid, formatRestrictionStatus(status), ctx.msg)
    }
    if (action === 'status') {
      const session = ctx.isGroup(ctx.jid) ? getWerewolfSession(ctx.jid) : null
      return ctx.reply(ctx.sock, ctx.jid, werewolfStatusText(session), ctx.msg)
    }
    if (action !== 'start') return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}ww start\`.`, ctx.msg)
    try {
      await ctx.reactLoading()
      const hostJid = await ctx.normalizeLid(ctx.sender)
      const result = await createWerewolfLobby({ hostJid, hostName: ctx.msg.pushName || hostJid.split('@')[0], originJid: ctx.jid })
      await ctx.reactDone()
      if (result.session.groupJid) await ctx.reply(ctx.sock, ctx.jid, '> ✅ ɢʀᴜᴘ ᴡᴇʀᴇᴡᴏʟꜰ ᴋʜᴜꜱᴜꜱ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴀᴛ. ᴄᴇᴋ ʟɪɴᴋ ʟᴏʙʙʏ ᴅɪ ᴘᴇꜱᴀɴ ᴅɪ ᴀᴛᴀꜱ.', ctx.msg)
    } catch (error: any) {
      await ctx.reactDone().catch(() => {})
      const detail = String(error?.message || error || 'kesalahan tidak diketahui')
      await ctx.reply(ctx.sock, ctx.jid, `乂 *ᴡᴇʀᴇᴡᴏʟꜰ ᴇʀʀᴏʀ* 🐺\n\n> ❌ ${detail}\n\n⬡ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}ww check\` ᴜɴᴛᴜᴋ ᴍᴇᴍᴇʀɪᴋꜱᴀ ʀᴇꜱᴛʀɪᴄᴛɪᴏɴ ᴀᴋᴜɴ ʙᴏᴛ.`, ctx.msg)
    }
  }
}
export default plugin
