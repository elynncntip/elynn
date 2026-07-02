//---------------------[ PLUGIN: RPG / GUILDDECLINE ] -----------------------\\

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
  command: 'guilddecline',
  aliases: ['tolakguild'],
  description: '𝗺𝗲𝗻𝗼𝗹𝗮𝗸 𝘂𝗻𝗱𝗮𝗻𝗴𝗮𝗻 𝗴𝘂𝗶𝗹𝗱',
  emoji: '❌',
  category: 'rpg',
  hidden: true,
  isPrivate: true,

  async run(ctx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    const target = await ctx.normalizeLid(ctx.sender)
    const before = getInvite(id)
    const result = respondInvite(id, target, false)
    if (!result.ok) {
      if (before?.messageKey && before.target === target) {
        await editStatus(ctx.sock, ctx.jid, before.messageKey, '> ⬣ undangan tidak valid, bukan milikmu, atau sudah berakhir.')
        return
      }
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴜɴᴅᴀɴɢᴀɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ʙᴜᴋᴀɴ ᴍɪʟɪᴋᴍᴜ, ᴀᴛᴀᴜ ꜱᴜᴅᴀʜ ʙᴇʀᴀᴋʜɪʀ.', ctx.msg)
    }
    await editStatus(ctx.sock, ctx.jid, result.invite?.messageKey, `*🏰 UNDANGAN DITOLAK*\nKamu menolak undangan guild.\n> ID ${id}`)
  }
}
export default plugin
