//---------------------[ PLUGIN: SUBDO / DELSUBDO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import { clearPendingSubdoAction, deleteCloudflareRecord, findTrackedSubdomain, formatCloudflareError, getPendingSubdoAction, removeTrackedSubdomain, setPendingSubdoAction } from '../../database/subdo.js'

const plugin: PluginDef = {
  command: 'delsubdo', aliases: ['deletesubdo'], description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝘀𝘂𝗯𝗱𝗼𝗺𝗮𝗶𝗻 𝗖𝗹𝗼𝘂𝗱𝗳𝗹𝗮𝗿𝗲', emoji: '🗑️', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ꜱᴜʙᴅᴏᴍᴀɪɴ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const fqdn = String(ctx.args[0] || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
    const confirmation = String(ctx.args[1] || '').toLowerCase()
    if (!fqdn) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}delsubdo panel.example.com\`.`, ctx.msg)
    const found = findTrackedSubdomain(fqdn)
    if (!found) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʀᴇᴄᴏʀᴅ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ᴛʀᴀᴄᴋɪɴɢ `subdo.json`.', ctx.msg)
    try {
      if (confirmation === 'confirm') {
        const pending = getPendingSubdoAction(sender)
        if (!pending || pending.type !== 'delete-subdo' || pending.fqdn !== fqdn) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ꜱᴜᴅᴀʜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ.', ctx.msg)
        await deleteCloudflareRecord(found.domain, found.record.recordId)
        removeTrackedSubdomain(found.domain.domain, fqdn)
        clearPendingSubdoAction(sender)
        return ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴅɴꜱ ʀᴇᴄᴏʀᴅ *${fqdn}* ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ.`, ctx.msg)
      }
      setPendingSubdoAction(sender, { type: 'delete-subdo', fqdn })
      const button = new Button(ctx.sock)
      button.setTitle('⚠️ 𝗛𝗔𝗣𝗨𝗦 𝗦𝗨𝗕𝗗𝗢').setBody(`ᴅɴꜱ *${fqdn}* ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴅᴀʀɪ ᴄʟᴏᴜᴅꜰʟᴀʀᴇ.`).setFooter(ctx.config.botName)
        .addReply('🗑️ 𝗛𝗮𝗽𝘂𝘀 𝗥𝗲𝗰𝗼𝗿𝗱', `${ctx.prefix}delsubdo ${fqdn} confirm`)
        .addReply('✖ 𝗕𝗮𝘁𝗮𝗹', `${ctx.prefix}listsubdo`)
      await button.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ꜱᴜʙᴅᴏᴍᴀɪɴ: ${formatCloudflareError(error)}`, ctx.msg)
    }
  }
}
export default plugin
