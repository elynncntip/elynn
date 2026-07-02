//---------------------[ PLUGIN: VPS / DELVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import { clearPendingVpsAction, deleteDroplet, formatDigitalOceanError, getDroplet, getPendingVpsAction, setPendingVpsAction } from '../../database/vps.js'

const plugin: PluginDef = {
  command: 'delvps', aliases: ['deletevps'], description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗩𝗣𝗦 𝗱𝗲𝗻𝗴𝗮𝗻 𝗸𝗼𝗻𝗳𝗶𝗿𝗺𝗮𝘀𝗶', emoji: '🗑️', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ᴠᴘꜱ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const id = String(ctx.args[0] || '').replace(/\D/g, '')
    const confirmation = String(ctx.args[1] || '').toLowerCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}delvps <id>\`.`, ctx.msg)
    try {
      if (confirmation === 'confirm') {
        const pending = getPendingVpsAction(sender)
        if (!pending || pending.type !== 'delete' || String(pending.id) !== id) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ꜱᴜᴅᴀʜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ. ᴜʟᴀɴɢɪ ᴄᴏᴍᴍᴀɴᴅ.', ctx.msg)
        await deleteDroplet(id)
        clearPendingVpsAction(sender)
        return ctx.reply(ctx.sock, ctx.jid, `> ✅ ᴅʀᴏᴘʟᴇᴛ ɪᴅ *${id}* ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ ᴘᴇʀᴍᴀɴᴇɴ.`, ctx.msg)
      }
      const droplet = await getDroplet(id)
      if (!droplet) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴅʀᴏᴘʟᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', ctx.msg)
      setPendingVpsAction(sender, { type: 'delete', id })
      const button = new Button(ctx.sock)
      button.setTitle('⚠️ 𝗞𝗢𝗡𝗙𝗜𝗥𝗠𝗔𝗦𝗜 𝗛𝗔𝗣𝗨𝗦').setBody(`ᴅʀᴏᴘʟᴇᴛ *${droplet.name}* (ɪᴅ ${id}) ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴘᴇʀᴍᴀɴᴇɴ. ᴅᴀᴛᴀ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴘᴜʟɪʜᴋᴀɴ.`).setFooter(ctx.config.botName)
        .addReply('🗑️ 𝗛𝗮𝗽𝘂𝘀 𝗣𝗲𝗿𝗺𝗮𝗻𝗲𝗻', `${ctx.prefix}delvps ${id} confirm`)
        .addReply('✖ 𝗕𝗮𝘁𝗮𝗹', `${ctx.prefix}listvps`)
      await button.send(ctx.jid, { quoted: ctx.msg })
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ᴠᴘꜱ: ${formatDigitalOceanError(error)}`, ctx.msg)
    }
  }
}
export default plugin
