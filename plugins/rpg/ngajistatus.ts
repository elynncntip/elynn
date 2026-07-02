//---------------------[ PLUGIN: RPG / NGAJISTATUS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getNgaji } from '../../database/ngaji.js'

const plugin: PluginDef = {
  command: 'ngajistatus',
  aliases: ['statusngaji'],
  description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗽𝗿𝗼𝗴𝗿𝗲𝘀 𝗱𝗮𝗻 𝘀𝘁𝗿𝗲𝗮𝗸 𝗻𝗴𝗮𝗷𝗶',
  emoji: '🕌',
  category: 'rpg',

  async run(ctx) {
    const targetRaw = await ctx.getTargetJid()
    const target = targetRaw ? await ctx.normalizeLid(targetRaw) : await ctx.normalizeLid(ctx.sender)
    const data = getNgaji(target)
    await ctx.sock.sendMessage(ctx.jid, {
      text: `*🕌 ꜱᴛᴀᴛᴜꜱ ɴɢᴀᴊɪ*\nᴜꜱᴇʀ: @${target.split('@')[0]}\nꜱᴛʀᴇᴀᴋ ꜱᴀᴀᴛ ɪɴɪ: *${data.streak || 0} ʜᴀʀɪ*\nꜱᴛʀᴇᴀᴋ ᴛᴇʀʙᴀɪᴋ: *${data.bestStreak || 0} ʜᴀʀɪ*\nᴛᴏᴛᴀʟ: *${data.totalDays || 0} ʜᴀʀɪ / ${data.totalMinutes || 0} ᴍᴇɴɪᴛ*`,
      mentions: [target]
    }, { quoted: ctx.msg })
  }
}
export default plugin
