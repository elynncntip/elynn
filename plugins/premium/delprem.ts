//---------------------[ PLUGIN: PREMIUM / DELPREM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { removePremium } from '../../database/premium.js'

const plugin: PluginDef = {
  command: 'delprem', aliases: ['delpremium'], description: '𝗺𝗲𝗻𝗰𝗮𝗯𝘂𝘁 𝗽𝗿𝗲𝗺𝗶𝘂𝗺 𝘂𝘀𝗲𝗿', emoji: '🗑️', category: 'premium', isOwner: true,
  async run(ctx: PluginCtx) {
    const targetRaw = await ctx.getTargetJid()
    const number = String(ctx.args[0] || '').replace(/\D/g, '')
    const target = targetRaw ? await ctx.normalizeLid(targetRaw) : (/^\d{7,15}$/.test(number) ? `${number}@s.whatsapp.net` : '')
    if (!target) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}delprem @user\`.`, ctx.msg)
    const removed = removePremium(target)
    await ctx.sock.sendMessage(ctx.jid, { text: removed ? `> ✅ ᴘʀᴇᴍɪᴜᴍ @${target.split('@')[0]} ᴅɪᴄᴀʙᴜᴛ.` : `> ⬣ @${target.split('@')[0]} ᴛɪᴅᴀᴋ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴘʀᴇᴍɪᴜᴍ.`, mentions: [target] }, { quoted: ctx.msg })
  }
}
export default plugin
