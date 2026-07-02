//---------------------[ PLUGIN: RPG / MARRY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { createProposal, getProposal, respondProposal } from '../../database/relationship.js'

const plugin: PluginDef = {
  command: 'marry',
  aliases: ['nikahrpg'],
  description: '𝗺𝗲𝗻𝗴𝗶𝗿𝗶𝗺 𝗮𝘁𝗮𝘂 𝗺𝗲𝗿𝗲𝘀𝗽𝗼𝗻𝘀 𝗹𝗮𝗺𝗮𝗿𝗮𝗻 𝗽𝗮𝗿𝘁𝗻𝗲𝗿 𝗥𝗣𝗚',
  emoji: '💍',
  category: 'rpg',
  requiresRpgEnabled: true,

  async run(ctx: PluginCtx) {
    const me = await ctx.normalizeLid(ctx.sender)
    const action = String(ctx.args[0] || '').toLowerCase()

    if (action === 'accept' || action === 'decline') {
      const proposal = getProposal(ctx.args[1])
      if (!proposal || proposal.target !== me) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘʀᴏᴘᴏꜱᴀʟ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ᴀᴛᴀᴜ ʙᴜᴋᴀɴ ᴜɴᴛᴜᴋᴍᴜ.', ctx.msg)
      }
      if (action === 'decline') {
        const declined = respondProposal(proposal.id, me, false)
        if (!declined.ok) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘʀᴏᴘᴏꜱᴀʟ ꜱᴜᴅᴀʜ ᴛɪᴅᴀᴋ ᴀᴋᴛɪꜰ.', ctx.msg)
        return ctx.reply(ctx.sock, ctx.jid, '> ❌ ᴘʀᴏᴘᴏꜱᴀʟ ᴘᴀʀᴛɴᴇʀ ᴅɪᴛᴏʟᴀᴋ.', ctx.msg)
      }

      const inviter = await ctx.getUser(proposal.from)
      const target = await ctx.getUser(me)
      if (inviter.partner || target.partner) {
        respondProposal(proposal.id, me, false)
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ ᴘᴇᴍᴀɪɴ ꜱᴜᴅᴀʜ ᴍᴇᴍɪʟɪᴋɪ ᴘᴀʀᴛɴᴇʀ.', ctx.msg)
      }
      const accepted = respondProposal(proposal.id, me, true)
      if (!accepted.ok) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘʀᴏᴘᴏꜱᴀʟ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ ᴀᴛᴀᴜ ꜱᴜᴅᴀʜ ᴅɪᴘʀᴏꜱᴇꜱ.', ctx.msg)
      const now = Date.now()
      await ctx.updateUser(proposal.from, { partner: me, marriedAt: now })
      await ctx.updateUser(me, { partner: proposal.from, marriedAt: now })
      await ctx.addGold(proposal.from, 150)
      await ctx.addGold(me, 150)
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `> 💍 ᴘᴀʀᴛɴᴇʀ ʀᴇꜱᴍɪ: @${proposal.from.split('@')[0]} × @${me.split('@')[0]}\n> ʜᴀᴅɪᴀʜ ᴍᴀꜱɪɴɢ-ᴍᴀꜱɪɴɢ +150 ɢᴏʟᴅ.`,
        ctx.msg,
        { mentions: [proposal.from, me] }
      )
    }

    const current = await ctx.getUser(me)
    if (current.partner) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `> 💍 ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴍᴇɴᴊᴀᴅɪ ᴘᴀʀᴛɴᴇʀ @${String(current.partner).split('@')[0]}.`,
        ctx.msg,
        { mentions: [current.partner] }
      )
    }

    const targetRaw = await ctx.getTargetJid()
    if (!targetRaw) {
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴛᴀɢ/ʀᴇᴘʟʏ ᴘᴇᴍᴀɪɴ: \`${ctx.prefix}marry @user\`.`, ctx.msg)
    }
    const targetJid = await ctx.normalizeLid(targetRaw)
    if (targetJid === me) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴍᴇʟᴀᴍᴀʀ ᴅɪʀɪ ꜱᴇɴᴅɪʀɪ.', ctx.msg)
    const targetUser = await ctx.getUser(targetJid)
    if (targetUser.partner) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛᴀʀɢᴇᴛ ꜱᴜᴅᴀʜ ᴍᴇᴍɪʟɪᴋɪ ᴘᴀʀᴛɴᴇʀ.', ctx.msg)

    const proposal = createProposal(me, targetJid)
    const btn = new Button(ctx.sock)
    btn.setTitle('💍 𝗟𝗔𝗠𝗔𝗥𝗔𝗡 𝗣𝗔𝗥𝗧𝗡𝗘𝗥 𝗥𝗣𝗚')
      .setBody(`@${me.split('@')[0]} ᴍᴇɴɢᴀᴊᴀᴋᴍᴜ ᴍᴇɴᴊᴀᴅɪ ᴘᴀʀᴛɴᴇʀ ʀᴘɢ.\nʙᴇʀʟᴀᴋᴜ 10 ᴍᴇɴɪᴛ.`)
      .setFooter(proposal.id)
      .setContextInfo({ mentionedJid: [me, targetJid] })
      .addReply('💍 𝗧𝗲𝗿𝗶𝗺𝗮', `${ctx.prefix}marry accept ${proposal.id}`)
      .addReply('❌ 𝗧𝗼𝗹𝗮𝗸', `${ctx.prefix}marry decline ${proposal.id}`)
    try {
      await btn.send(targetJid, {})
    } catch {
      respondProposal(proposal.id, targetJid, false)
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢɪʀɪᴍ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ᴛᴀʀɢᴇᴛ.', ctx.msg)
    }
    return ctx.reply(
      ctx.sock,
      ctx.jid,
      `> 💍 ʟᴀᴍᴀʀᴀɴ ${proposal.id} ᴅɪᴋɪʀɪᴍ ᴋᴇ @${targetJid.split('@')[0]}.`,
      ctx.msg,
      { mentions: [targetJid] }
    )
  }
}

export default plugin
