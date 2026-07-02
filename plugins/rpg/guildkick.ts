//---------------------[ PLUGIN: RPG / GUILDKICK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { kickMember } from '../../database/guild.js'

const plugin: PluginDef = {
  command: 'guildkick',
  aliases: ['kickguild'],
  description: '𝗺𝗲𝗻𝗴𝗲𝗹𝘂𝗮𝗿𝗸𝗮𝗻 𝗮𝗻𝗴𝗴𝗼𝘁𝗮 𝗱𝗮𝗿𝗶 𝗴𝘂𝗶𝗹𝗱',
  emoji: '🥾',
  category: 'rpg',

  async run(ctx) {
    const owner = await ctx.normalizeLid(ctx.sender)
    const targetRaw = await ctx.getTargetJid()
    if (!targetRaw) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}guildkick @anggota\``, ctx.msg)
    const target = await ctx.normalizeLid(targetRaw)
    const result = kickMember(owner, target)
    if (!result.ok) {
      const reason = result.reason === 'owner' ? 'kamu bukan owner guild.' : result.reason === 'self' ? 'owner tidak bisa mengeluarkan dirinya sendiri.' : 'target bukan anggota guildmu.'
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ${reason}`, ctx.msg)
    }
    await ctx.reply(ctx.sock, ctx.jid, `> ✅ @${target.split('@')[0]} ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ ᴅᴀʀɪ *${result.guild.name}*.`, ctx.msg, { mentions: [target] })
  }
}
export default plugin
