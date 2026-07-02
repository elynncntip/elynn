//---------------------[ PLUGIN: RPG / GUILDLEAVE ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { leaveGuild } from '../../database/guild.js'

const plugin: PluginDef = {
  command: 'guildleave',
  aliases: ['keluarguild'],
  description: '𝗸𝗲𝗹𝘂𝗮𝗿 𝗱𝗮𝗿𝗶 𝗴𝘂𝗶𝗹𝗱 𝘀𝗮𝗮𝘁 𝗶𝗻𝗶',
  emoji: '🚪',
  category: 'rpg',

  async run(ctx) {
    const jid = await ctx.normalizeLid(ctx.sender)
    const result = leaveGuild(jid)
    if (!result.ok) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴀᴍᴜ ʙᴇʟᴜᴍ ʙᴇʀɢᴀʙᴜɴɢ ᴅᴀʟᴀᴍ ɢᴜɪʟᴅ.', ctx.msg)
    const message = result.disbanded
      ? `> 🗑️ ɢᴜɪʟᴅ *${result.guild.name}* ᴅɪʙᴜʙᴀʀᴋᴀɴ ᴋᴀʀᴇɴᴀ ᴛɪᴅᴀᴋ ᴍᴇᴍɪʟɪᴋɪ ᴀɴɢɢᴏᴛᴀ ʟᴀɪɴ.`
      : result.transferred
        ? `> 🚪 ᴋᴀᴍᴜ ᴋᴇʟᴜᴀʀ. ᴏᴡɴᴇʀ *${result.guild.name}* ᴅɪᴀʟɪʜᴋᴀɴ ᴋᴇ @${result.guild.owner.split('@')[0]}.`
        : `> 🚪 ᴋᴀᴍᴜ ᴋᴇʟᴜᴀʀ ᴅᴀʀɪ *${result.guild.name}*.`
    await ctx.reply(ctx.sock, ctx.jid, message, ctx.msg, result.transferred ? { mentions: [result.guild.owner] } : undefined)
  }
}
export default plugin
