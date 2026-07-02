//---------------------[ PLUGIN: RPG / NGAJI ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { recordNgaji } from '../../database/ngaji.js'

const plugin: PluginDef = {
  command: 'ngaji',
  aliases: ['catatngaji'],
  description: '𝗺𝗲𝗻𝗰𝗮𝘁𝗮𝘁 𝗽𝗿𝗼𝗴𝗿𝗲𝘀 𝗻𝗴𝗮𝗷𝗶 𝗵𝗮𝗿𝗶𝗮𝗻 𝘀𝗲𝗰𝗮𝗿𝗮 𝗽𝗼𝘀𝗶𝘁𝗶𝗳',
  emoji: '📖',
  category: 'rpg',
  cooldown: 3_000,

  async run(ctx) {
    const minutes = Number.parseInt(ctx.args[0] || '15', 10)
    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 120) {
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴅᴜʀᴀꜱɪ 5–120 ᴍᴇɴɪᴛ. ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}ngaji 20\``, ctx.msg)
    }
    const jid = await ctx.normalizeLid(ctx.sender)
    const result = recordNgaji(jid, minutes)
    if (!result.ok) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘʀᴏɢʀᴇꜱ ɴɢᴀᴊɪ ʜᴀʀɪ ɪɴɪ ꜱᴜᴅᴀʜ ᴛᴇʀᴄᴀᴛᴀᴛ. ʟᴀɴᴊᴜᴛᴋᴀɴ ʟᴀɢɪ ʙᴇꜱᴏᴋ.', ctx.msg)

    const exp = Math.min(40, 10 + Math.floor(minutes / 5))
    const gold = Math.min(60, 20 + Math.floor(minutes / 2))
    await ctx.addExp(jid, exp)
    await ctx.addGold(jid, gold)
    await ctx.reply(ctx.sock, ctx.jid, `*📖 ᴘʀᴏɢʀᴇꜱ ɴɢᴀᴊɪ*\nᴅᴜʀᴀꜱɪ: *${minutes} ᴍᴇɴɪᴛ*\nꜱᴛʀᴇᴀᴋ: *${result.data.streak} ʜᴀʀɪ*\nʀᴇᴡᴀʀᴅ ɢᴀᴍᴇ: +${exp} ᴇxᴘ, +${gold} ɢᴏʟᴅ\n\n> ᴄᴀᴛᴀᴛᴀɴ ɪɴɪ ʙᴇʀꜱɪꜰᴀᴛ ᴍᴏᴛɪᴠᴀꜱɪ; ɴɪʟᴀɪ ɪʙᴀᴅᴀʜ ᴛɪᴅᴀᴋ ᴅɪᴜᴋᴜʀ ᴏʟᴇʜ ʀᴇᴡᴀʀᴅ ɢᴀᴍᴇ.`, ctx.msg)
  }
}
export default plugin
