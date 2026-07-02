//---------------------[ PLUGIN: OWNER / ONLYGC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getChatScope, setChatScope } from '../../database/botmode.js'

const plugin: PluginDef = {
  command: 'onlygc', aliases: ['gconly'], description: '𝗺𝗲𝗺𝗯𝗮𝘁𝗮𝘀𝗶 𝗯𝗼𝘁 𝗮𝗴𝗮𝗿 𝗵𝗮𝗻𝘆𝗮 𝗺𝗲𝗿𝗲𝘀𝗽𝗼𝗻𝘀 𝗱𝗶 𝗴𝗿𝘂𝗽', emoji: '👥', category: 'owner', isOwner: true,
  async run(ctx: PluginCtx) {
    const value = String(ctx.args[0] || '').toLowerCase()
    if (value === 'on') { setChatScope('group'); return ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴏɴʟʏɢᴄ `ᴀᴋᴛɪꜰ` — ʙᴏᴛ ʜᴀɴʏᴀ ᴍᴇʀᴇꜱᴘᴏɴ ᴅɪ ɢʀᴜᴘ.', ctx.msg) }
    if (value === 'off') { if (getChatScope() === 'group') setChatScope('all'); return ctx.reply(ctx.sock, ctx.jid, '> ❌ ᴏɴʟʏɢᴄ `ɴᴏɴᴀᴋᴛɪꜰ` — ʙᴏᴛ ᴋᴇᴍʙᴀʟɪ ᴍᴇʀᴇꜱᴘᴏɴ ᴅɪ ɢʀᴜᴘ ᴅᴀɴ ᴘᴄ.', ctx.msg) }
    const active = getChatScope() === 'group'
    const btn = new Button(ctx.sock)
    btn.setTitle('👥 𝗢𝗡𝗟𝗬 𝗚𝗥𝗢𝗨𝗣').setBody(`ꜱᴛᴀᴛᴜꜱ: *${active ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*

ᴊɪᴋᴀ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ɴᴏɴ-ᴏᴡɴᴇʀ ᴅɪ ᴘᴄ ᴀᴋᴀɴ ᴅɪᴀʙᴀɪᴋᴀɴ.
ᴍᴇɴɢᴀᴋᴛɪꜰᴋᴀɴ ᴏɴʟʏɢᴄ ᴏᴛᴏᴍᴀᴛɪꜱ ᴍᴇɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ ᴏɴʟʏᴘᴄ.`).setFooter(ctx.config.botName).addReply(active ? '❌ 𝗻𝗼𝗻𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻' : '✅ 𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻', `${ctx.prefix}onlygc ${active ? 'off' : 'on'}`)
    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}
export default plugin
