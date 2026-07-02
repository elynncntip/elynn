//---------------------[ PLUGIN: RPG / GUILDINVITE ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getUserGuild, createInvite, cancelInvite, setInviteMessage } from '../../database/guild.js'

const plugin: PluginDef = {
  command: 'guildinvite',
  aliases: ['inviteguild'],
  description: '𝗺𝗲𝗻𝗴𝘂𝗻𝗱𝗮𝗻𝗴 𝘂𝘀𝗲𝗿 𝗸𝗲 𝗴𝘂𝗶𝗹𝗱',
  emoji: '✉️',
  category: 'rpg',

  async run(ctx) {
    const inviter = await ctx.normalizeLid(ctx.sender)
    const guild = getUserGuild(inviter)
    if (!guild) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴀᴍᴜ ʙᴇʟᴜᴍ ᴘᴜɴʏᴀ ɢᴜɪʟᴅ.', ctx.msg)
    if (guild.owner !== inviter) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʜᴀɴʏᴀ ᴏᴡɴᴇʀ ɢᴜɪʟᴅ ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴍᴇɴɢᴜɴᴅᴀɴɢ.', ctx.msg)
    const targetRaw = await ctx.getTargetJid()
    if (!targetRaw) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}guildinvite @member\``, ctx.msg)
    const target = await ctx.normalizeLid(targetRaw)
    if (target === inviter) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴍᴇɴᴊᴀᴅɪ ᴏᴡɴᴇʀ ɢᴜɪʟᴅ ɪɴɪ.', ctx.msg)

    const result = createInvite(guild.id, inviter, target)
    if (!result.ok) {
      const reason = result.reason === 'joined' ? 'target sudah berada dalam guild.' : result.reason === 'pending' ? 'undangan aktif untuk target sudah ada.' : result.reason === 'full' ? 'guild sudah mencapai batas 30 anggota.' : 'kamu bukan owner guild.'
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ${reason}`, ctx.msg)
    }

    try {
      const status = await ctx.sock.sendMessage(target, {
        text: `*🏰 ᴜɴᴅᴀɴɢᴀɴ ɢᴜɪʟᴅ*\nɢᴜɪʟᴅ: *${guild.name}*\nᴘᴇɴɢᴜɴᴅᴀɴɢ: @${inviter.split('@')[0]}\nꜱᴛᴀᴛᴜꜱ: *ᴍᴇɴᴜɴɢɢᴜ ᴊᴀᴡᴀʙᴀɴ*\n> ʙᴇʀʟᴀᴋᴜ 10 ᴍᴇɴɪᴛ · ${result.invite.id}`,
        mentions: [inviter]
      })
      setInviteMessage(result.invite.id, status.key)

      const btn = new Button(ctx.sock)
      btn
        .setTitle('🏰 𝗥𝗘𝗦𝗣𝗢𝗡𝗦 𝗨𝗡𝗗𝗔𝗡𝗚𝗔𝗡')
        .setBody(`ɢᴀʙᴜɴɢ ᴋᴇ ɢᴜɪʟᴅ *${guild.name}*?`)
        .setFooter(result.invite.id)
        .addReply('✅ 𝗧𝗲𝗿𝗶𝗺𝗮', `${ctx.prefix}guildaccept ${result.invite.id}`)
        .addReply('❌ 𝗧𝗼𝗹𝗮𝗸', `${ctx.prefix}guilddecline ${result.invite.id}`)
      await btn.send(target, { quoted: status })

      await ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴜɴᴅᴀɴɢᴀɴ ɢᴜɪʟᴅ ᴅɪᴋɪʀɪᴍ ᴋᴇ @${target.split('@')[0]}.`, ctx.msg, { mentions: [target] })
    } catch {
      cancelInvite(result.invite.id, inviter)
      await ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢɪʀɪᴍ ᴜɴᴅᴀɴɢᴀɴ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ᴛᴀʀɢᴇᴛ; ᴜɴᴅᴀɴɢᴀɴ ᴏᴛᴏᴍᴀᴛɪꜱ ᴅɪʙᴀᴛᴀʟᴋᴀɴ.', ctx.msg)
    }
  }
}
export default plugin
