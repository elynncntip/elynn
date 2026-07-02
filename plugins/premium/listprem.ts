//---------------------[ PLUGIN: PREMIUM / LISTPREM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { formatPremiumRemaining, listPremium } from '../../database/premium.js'

const plugin: PluginDef = {
  command: 'listprem', aliases: ['listpremium'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗱𝗮𝗳𝘁𝗮𝗿 𝘂𝘀𝗲𝗿 𝗽𝗿𝗲𝗺𝗶𝘂𝗺 𝗮𝗸𝘁𝗶𝗳', emoji: '📋', category: 'premium', isOwner: true,
  async run(ctx: PluginCtx) {
    const rows = listPremium()
    if (!rows.length) return ctx.reply(ctx.sock, ctx.jid, '> 💎 ʙᴇʟᴜᴍ ᴀᴅᴀ ᴜꜱᴇʀ ᴘʀᴇᴍɪᴜᴍ ᴀᴋᴛɪꜰ.', ctx.msg)
    const mentions = rows.map((x: any) => x.jid)
    const text = rows.map((x: any, i: number) => `${i + 1}. @${x.jid.split('@')[0]} — *${formatPremiumRemaining(x.expiresAt)}*`).join('\n')
    await ctx.sock.sendMessage(ctx.jid, { text: `> 乂 *ᴘʀᴇᴍɪᴜᴍ ᴍᴇᴍʙᴇʀꜱ*\n\n${text}`, mentions }, { quoted: ctx.msg })
  }
}
export default plugin
