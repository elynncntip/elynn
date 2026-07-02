//---------------------[ PLUGIN: RPG / GUILDLEADERBOARD ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { listGuilds } from '../../database/guild.js'

const plugin: PluginDef = {
  command: 'guildleaderboard',
  aliases: ['topguild'],
  description: '𝗽𝗲𝗿𝗶𝗻𝗴𝗸𝗮𝘁 𝗴𝘂𝗶𝗹𝗱 𝗯𝗲𝗿𝗱𝗮𝘀𝗮𝗿𝗸𝗮𝗻 𝘁𝗼𝘁𝗮𝗹 𝗹𝗲𝘃𝗲𝗹',
  emoji: '🏆',
  category: 'rpg',

  async run(ctx) {
    const guilds = listGuilds()
    if (!guilds.length) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴇʟᴜᴍ ᴀᴅᴀ ɢᴜɪʟᴅ ʏᴀɴɢ ᴅɪʙᴜᴀᴛ.', ctx.msg)
    const scored = await Promise.all(guilds.map(async (guild: any) => {
      const users = await Promise.all(guild.members.map((jid: string) => ctx.getUser(jid)))
      return { guild, score: users.reduce((sum: number, u: any) => sum + (u.level || 1), 0), exp: users.reduce((sum: number, u: any) => sum + (u.exp || 0), 0) }
    }))
    scored.sort((a, b) => b.score - a.score || b.exp - a.exp)
    const medals = ['🥇', '🥈', '🥉']
    const text = scored.slice(0, 10).map((x, i) => `${medals[i] || `${i + 1}.`} *${x.guild.name}* — Lv.${x.score} · ${x.guild.members.length} anggota`).join('\n')
    await ctx.reply(ctx.sock, ctx.jid, `*🏆 ɢᴜɪʟᴅ ʟᴇᴀᴅᴇʀʙᴏᴀʀᴅ*\n${text}`, ctx.msg)
  }
}
export default plugin
