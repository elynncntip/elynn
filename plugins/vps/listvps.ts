//---------------------[ PLUGIN: VPS / LISTVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import { formatDigitalOceanError, listDroplets, publicIpv4 } from '../../database/vps.js'

const PAGE_SIZE = 10

const plugin: PluginDef = {
  command: 'listvps', aliases: ['vpslist'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗱𝗮𝗳𝘁𝗮𝗿 𝗩𝗣𝗦 𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻', emoji: '🖥️', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ᴠᴘꜱ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    try {
      const droplets = await listDroplets()
      if (!droplets.length) return ctx.reply(ctx.sock, ctx.jid, '> 🖥️ ʙᴇʟᴜᴍ ᴀᴅᴀ ᴅʀᴏᴘʟᴇᴛ ᴘᴀᴅᴀ ᴀᴋᴜɴ ᴅɪɢɪᴛᴀʟᴏᴄᴇᴀɴ.', ctx.msg)
      const totalPages = Math.max(1, Math.ceil(droplets.length / PAGE_SIZE))
      const requested = Math.max(1, Number.parseInt(String(ctx.args[0] || '1'), 10) || 1)
      const page = Math.min(totalPages, requested)
      const items = droplets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      const button = new Button(ctx.sock)
      button.setTitle('💎 𝗟𝗜𝗦𝗧 𝗩𝗣𝗦').setBody(`ᴛᴏᴛᴀʟ: *${droplets.length} ᴅʀᴏᴘʟᴇᴛ* • ʜᴀʟᴀᴍᴀɴ *${page}/${totalPages}*\nᴘɪʟɪʜ ᴠᴘꜱ ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴋᴀ ᴍᴇɴᴜ ᴅᴏᴡɴɢʀᴀᴅᴇ.`).setFooter(ctx.config.botName)
        .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗩𝗣𝗦').makeSection('𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻 𝗗𝗿𝗼𝗽𝗹𝗲𝘁𝘀')
      for (const item of items) {
        button.makeRow(`${item.name} • ${item.status}`, `𝗜𝗗 ${item.id}`, `${publicIpv4(item) || '𝗜𝗣 𝗯𝗲𝗹𝘂𝗺 𝘁𝗲𝗿𝘀𝗲𝗱𝗶𝗮'} • ${item.size_slug}`, `${ctx.prefix}downgradevps ${item.id}`)
      }
      if (page > 1) button.addReply('⬅ 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `${ctx.prefix}listvps ${page - 1}`)
      if (page < totalPages) button.addReply('𝗕𝗲𝗿𝗶𝗸𝘂𝘁𝗻𝘆𝗮 ➡', `${ctx.prefix}listvps ${page + 1}`)
      await button.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴠᴘꜱ: ${formatDigitalOceanError(error)}`, ctx.msg)
    }
  }
}
export default plugin
