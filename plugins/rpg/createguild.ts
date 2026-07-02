//---------------------[ PLUGIN: RPG / CREATEGUILD ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createGuild } from '../../database/guild.js'

function toSmallCaps(value: string): string {
  const a = 'abcdefghijklmnopqrstuvwxyz', b = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'
  const m = new Map([...a].map((c, i) => [c, [...b][i]])); return [...value].map(c => m.get(c.toLowerCase()) || c).join('')
}

const plugin: PluginDef = {
  command: 'guildcreate',
  aliases: ['createguild', 'buatguild'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗴𝘂𝗶𝗹𝗱 𝗥𝗣𝗚 𝗯𝗮𝗿𝘂',
  emoji: '🏰',
  category: 'rpg',
  cooldown: 5_000,

  async run(ctx) {
    const owner = await ctx.normalizeLid(ctx.sender)
    const name = ctx.text.trim()
    if (!name) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}guildcreate Penjaga Senja\``, ctx.msg)
    const result = createGuild(owner, name)
    if (!result.ok) {
      const reason = result.reason === 'already' ? 'kamu sudah bergabung dalam guild.' : result.reason === 'taken' ? 'nama guild sudah dipakai.' : 'nama guild minimal 3 karakter.'
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ${reason}`, ctx.msg)
    }
    await ctx.reply(ctx.sock, ctx.jid, `*🏰 ${result.guild.name}*\nɪᴅ: \`${result.guild.id}\`\nᴏᴡɴᴇʀ: @${owner.split('@')[0]}\n\n> ${toSmallCaps('undang anggota dengan')} \`${ctx.prefix}guildinvite @member\``, ctx.msg, { mentions: [owner] })
  }
}
export default plugin
