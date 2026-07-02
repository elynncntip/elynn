//---------------------[ PLUGIN: RPG / GUILDINFO ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getUserGuild } from '../../database/guild.js'

const plugin: PluginDef = {
  command: 'guildinfo',
  aliases: ['infoguild'],
  description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗴𝘂𝗶𝗹𝗱',
  emoji: '🛡️',
  category: 'rpg',

  async run(ctx) {
    const targetRaw = await ctx.getTargetJid()
    const target = targetRaw ? await ctx.normalizeLid(targetRaw) : await ctx.normalizeLid(ctx.sender)
    const guild = getUserGuild(target)
    if (!guild) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴜꜱᴇʀ ᴛᴇʀꜱᴇʙᴜᴛ ʙᴇʟᴜᴍ ʙᴇʀᴀᴅᴀ ᴅᴀʟᴀᴍ ɢᴜɪʟᴅ.', ctx.msg)
    const memberData = await Promise.all(guild.members.map(async (jid: string) => ({ jid, user: await ctx.getUser(jid) })))
    const totalLevel = memberData.reduce((sum, x) => sum + (x.user.level || 1), 0)
    const totalExp = memberData.reduce((sum, x) => sum + (x.user.exp || 0), 0)
    const lines = memberData.slice(0, 15).map((x, i) => `${i + 1}. ${x.jid === guild.owner ? '👑' : '•'} @${x.jid.split('@')[0]} · Lv.${x.user.level || 1}`).join('\n')
    await ctx.sock.sendMessage(ctx.jid, {
      text: `*🛡️ ${guild.name}*\nɪᴅ: \`${guild.id}\` · ᴀɴɢɢᴏᴛᴀ: ${guild.members.length}\nᴛᴏᴛᴀʟ ʟᴇᴠᴇʟ: *${totalLevel}* · ᴇxᴘ ᴀᴋᴛɪꜰ: *${totalExp}*\n\n${lines}${guild.members.length > 15 ? '\n…' : ''}`,
      mentions: memberData.slice(0, 15).map(x => x.jid)
    }, { quoted: ctx.msg })
  }
}
export default plugin
