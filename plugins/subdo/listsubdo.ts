//---------------------[ PLUGIN: SUBDO / LISTSUBDO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import { configuredDomains, listTrackedSubdomains } from '../../database/subdo.js'

const PAGE_SIZE = 10

const plugin: PluginDef = {
  command: 'listsubdo', aliases: ['subdolist'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝘀𝘂𝗯𝗱𝗼𝗺𝗮𝗶𝗻 𝗖𝗹𝗼𝘂𝗱𝗳𝗹𝗮𝗿𝗲 𝘆𝗮𝗻𝗴 𝗱𝗶𝗯𝘂𝗮𝘁 𝗯𝗼𝘁', emoji: '📋', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ꜱᴜʙᴅᴏᴍᴀɪɴ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const records = listTrackedSubdomains()
    if (!records.length) {
      const domains = configuredDomains().map(item => item.domain).join(', ') || '-'
      return ctx.reply(ctx.sock, ctx.jid, `> 🌐 ʙᴇʟᴜᴍ ᴀᴅᴀ ʀᴇᴄᴏʀᴅ ʙᴜᴀᴛᴀɴ ʙᴏᴛ.\n> ⬡ ᴅᴏᴍᴀɪɴ: ${domains}`, ctx.msg)
    }

    const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE))
    const requested = Math.max(1, Number.parseInt(String(ctx.args[0] || '1'), 10) || 1)
    const page = Math.min(totalPages, requested)
    const items = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    const button = new Button(ctx.sock)
    button.setTitle('💎 𝗟𝗜𝗦𝗧 𝗦𝗨𝗕𝗗𝗢')
      .setBody(`ᴛᴏᴛᴀʟ: *${records.length} ʀᴇᴄᴏʀᴅ* • ʜᴀʟᴀᴍᴀɴ *${page}/${totalPages}*\nᴘɪʟɪʜ ʀᴇᴄᴏʀᴅ ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴋᴀ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ʜᴀᴘᴜꜱ.`)
      .setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗦𝘂𝗯𝗱𝗼𝗺𝗮𝗶𝗻').makeSection('𝗖𝗹𝗼𝘂𝗱𝗳𝗹𝗮𝗿𝗲 𝗗𝗡𝗦 𝗥𝗲𝗰𝗼𝗿𝗱𝘀')
    for (const item of items) {
      const creator = String(item.creator || '').split('@')[0] || '-'
      button.makeRow(item.fqdn, `${item.type} ➜ ${item.target}`, `𝗼𝗹𝗲𝗵 ${creator}`, `${ctx.prefix}delsubdo ${item.fqdn}`)
    }
    if (page > 1) button.addReply('⬅ 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `${ctx.prefix}listsubdo ${page - 1}`)
    if (page < totalPages) button.addReply('𝗕𝗲𝗿𝗶𝗸𝘂𝘁𝗻𝘆𝗮 ➡', `${ctx.prefix}listsubdo ${page + 1}`)
    await button.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
