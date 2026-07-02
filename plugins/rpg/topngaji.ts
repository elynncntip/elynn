//---------------------[ PLUGIN: RPG / TOPNGAJI ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { leaderboard } from '../../database/ngaji.js'

const plugin: PluginDef = {
  command: 'topngaji',
  aliases: ['ngajileaderboard'],
  description: '𝗽𝗲𝗿𝗶𝗻𝗴𝗸𝗮𝘁 𝗸𝗼𝗻𝘀𝗶𝘀𝘁𝗲𝗻𝘀𝗶 𝗻𝗴𝗮𝗷𝗶',
  emoji: '🌙',
  category: 'rpg',

  async run(ctx) {
    const rows = leaderboard()
    if (!rows.length) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴇʟᴜᴍ ᴀᴅᴀ ᴘʀᴏɢʀᴇꜱ ɴɢᴀᴊɪ ʏᴀɴɢ ᴛᴇʀᴄᴀᴛᴀᴛ.', ctx.msg)
    const medals = ['🥇', '🥈', '🥉']
    const text = rows.map((x: any, i: number) => `${medals[i] || `${i + 1}.`} @${x.jid.split('@')[0]} — ${x.totalDays || 0} hari · streak ${x.bestStreak || 0}`).join('\n')
    await ctx.sock.sendMessage(ctx.jid, { text: `*🌙 ᴋᴏɴꜱɪꜱᴛᴇɴꜱɪ ɴɢᴀᴊɪ*\n${text}\n\n> ᴘᴇʀɪɴɢᴋᴀᴛ ʜᴀɴʏᴀ ᴇʟᴇᴍᴇɴ ᴍᴏᴛɪᴠᴀꜱɪ ɢᴀᴍᴇ, ʙᴜᴋᴀɴ ᴜᴋᴜʀᴀɴ ᴋᴜᴀʟɪᴛᴀꜱ ɪʙᴀᴅᴀʜ.`, mentions: rows.map((x: any) => x.jid) }, { quoted: ctx.msg })
  }
}
export default plugin
