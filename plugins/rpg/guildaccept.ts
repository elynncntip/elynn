//---------------------[ PLUGIN: RPG / GUILDACCEPT ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getInvite, respondInvite } from '../../database/guild.js'

async function editStatus(sock: any, jid: string, key: any, text: string) {
  if (key) {
    try {
      await sock.sendMessage(jid, { text, edit: key })
      return
    } catch {}
  }
  try { await sock.sendMessage(jid, { text }) } catch {}
}

const plugin: PluginDef = {
  command: 'guildjoin',
  aliases: ['guildaccept', 'terimaguild'],
  description: '𝗺𝗲𝗻𝗲𝗿𝗶𝗺𝗮 𝘂𝗻𝗱𝗮𝗻𝗴𝗮𝗻 𝗴𝘂𝗶𝗹𝗱',
  emoji: '✅',
  category: 'rpg',
  isPrivate: true,

  async run(ctx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɪᴅ ᴜɴᴅᴀɴɢᴀɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', ctx.msg)
    const target = await ctx.normalizeLid(ctx.sender)
    const before = getInvite(id)
    const result = respondInvite(id, target, true)
    if (!result.ok) {
      const reason = result.reason === 'expired' ? 'undangan sudah kedaluwarsa.' : result.reason === 'joined' ? 'kamu sudah berada dalam guild.' : result.reason === 'full' ? 'guild sudah penuh.' : result.reason === 'missing' ? 'guild atau owner undangan sudah berubah.' : 'undangan tidak valid atau bukan milikmu.'
      if (before?.messageKey && before.target === target) {
        await editStatus(ctx.sock, ctx.jid, before.messageKey, `> ⬣ ${reason}`)
        return
      }
      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ${reason}`, ctx.msg)
    }
    const text = `*🏰 ᴜɴᴅᴀɴɢᴀɴ ᴅɪᴛᴇʀɪᴍᴀ*\nᴋᴀᴍᴜ ʀᴇꜱᴍɪ ʙᴇʀɢᴀʙᴜɴɢ ᴅᴇɴɢᴀɴ *${result.guild.name}*.\n> ɪᴅ ${id}`
    await editStatus(ctx.sock, ctx.jid, result.invite?.messageKey, text)
    try { await ctx.sock.sendMessage(result.guild.owner, { text: `> 🏰 @${target.split('@')[0]} ʙᴇʀɢᴀʙᴜɴɢ ᴅᴇɴɢᴀɴ *${result.guild.name}*.`, mentions: [target] }) } catch {}
  }
}
export default plugin
