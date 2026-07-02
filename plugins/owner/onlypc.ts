//---------------------[ PLUGIN: OWNER / ONLYPC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getChatScope, setChatScope } from '../../database/botmode.js'

const plugin: PluginDef = {
  command: 'onlypc', aliases: ['pconly'], description: '𝗺𝗲𝗺𝗯𝗮𝘁𝗮𝘀𝗶 𝗯𝗼𝘁 𝗮𝗴𝗮𝗿 𝗵𝗮𝗻𝘆𝗮 𝗺𝗲𝗿𝗲𝘀𝗽𝗼𝗻𝘀 𝗱𝗶 𝗽𝗿𝗶𝘃𝗮𝘁𝗲 𝗰𝗵𝗮𝘁', emoji: '💬', category: 'owner', isOwner: true,
  async run(ctx: PluginCtx) {
    const value = String(ctx.args[0] || '').toLowerCase()
    if (value === 'on') { setChatScope('private'); return ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴏɴʟʏᴘᴄ `ᴀᴋᴛɪꜰ` — ʙᴏᴛ ʜᴀɴʏᴀ ᴍᴇʀᴇꜱᴘᴏɴ ᴅɪ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.', ctx.msg) }
    if (value === 'off') { if (getChatScope() === 'private') setChatScope('all'); return ctx.reply(ctx.sock, ctx.jid, '> ❌ ᴏɴʟʏᴘᴄ `ɴᴏɴᴀᴋᴛɪꜰ` — ʙᴏᴛ ᴋᴇᴍʙᴀʟɪ ᴍᴇʀᴇꜱᴘᴏɴ ᴅɪ ɢʀᴜᴘ ᴅᴀɴ ᴘᴄ.', ctx.msg) }
    const active = getChatScope() === 'private'
    const btn = new Button(ctx.sock)
    btn.setTitle('💬 𝗢𝗡𝗟𝗬 𝗣𝗥𝗜𝗩𝗔𝗧𝗘').setBody(`ꜱᴛᴀᴛᴜꜱ: *${active ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*

ᴊɪᴋᴀ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ɴᴏɴ-ᴏᴡɴᴇʀ ᴅɪ ɢʀᴜᴘ ᴀᴋᴀɴ ᴅɪᴀʙᴀɪᴋᴀɴ.
ᴍᴇɴɢᴀᴋᴛɪꜰᴋᴀɴ ᴏɴʟʏᴘᴄ ᴏᴛᴏᴍᴀᴛɪꜱ ᴍᴇɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ ᴏɴʟʏɢᴄ.`).setFooter(ctx.config.botName).addReply(active ? '❌ 𝗻𝗼𝗻𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻' : '✅ 𝗮𝗸𝘁𝗶𝗳𝗸𝗮𝗻', `${ctx.prefix}onlypc ${active ? 'off' : 'on'}`)
    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}
export default plugin
