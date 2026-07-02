//---------------------[ PLUGIN: RPG / LATIHAN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'latihan',
  aliases: ['train'],
  description: '𝗹𝗮𝘁𝗶𝗵𝗮𝗻 𝗥𝗣𝗚 𝘂𝗻𝘁𝘂𝗸 𝗺𝗲𝗺𝗽𝗲𝗿𝗼𝗹𝗲𝗵 𝗘𝗫𝗣 𝗸𝗲𝗰𝗶𝗹',
  emoji: '🏋️',
  category: 'rpg',
  cooldown: 5_000,

  async run(ctx) {
    const jid = await ctx.normalizeLid(ctx.sender)
    const user = await ctx.getUser(jid)
    const cooldown = 6 * 60 * 60 * 1000
    const remaining = cooldown - (Date.now() - (user.lastTrain || 0))
    if (remaining > 0) {
      const hours = Math.floor(remaining / 3_600_000)
      const minutes = Math.ceil((remaining % 3_600_000) / 60_000)
      return ctx.reply(ctx.sock, ctx.jid, `> ⏳ ꜱᴛᴀᴍɪɴᴀ ʟᴀᴛɪʜᴀɴ ᴘᴜʟɪʜ ᴅᴀʟᴀᴍ *${hours}ᴊ ${minutes}ᴍ*.`, ctx.msg)
    }
    const exp = 12 + Math.floor(Math.random() * 14)
    const gold = 8 + Math.floor(Math.random() * 13)
    const levelResult: any = await ctx.addExp(jid, exp)
    await ctx.addGold(jid, gold)
    await ctx.updateUser(jid, { lastTrain: Date.now() })
    await ctx.reply(ctx.sock, ctx.jid, `*🏋️ ʟᴀᴛɪʜᴀɴ ꜱᴇʟᴇꜱᴀɪ*\n+${exp} ᴇxᴘ · +${gold} ɢᴏʟᴅ${levelResult?.leveled ? `\n🎉 ɴᴀɪᴋ ᴋᴇ ʟᴇᴠᴇʟ ${levelResult.newLevel}!` : ''}\n\n> ʟᴀᴛɪʜᴀɴ ᴅᴀᴘᴀᴛ ᴅɪᴜʟᴀɴɢ ꜱᴇᴛɪᴀᴘ 6 ᴊᴀᴍ.`, ctx.msg)
  }
}
export default plugin
