//---------------------[ PLUGIN: PANEL / LISTUSER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { listUsers } from '../../lib/panel.js'

const plugin: PluginDef = {
  command: 'listuser',
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, reply } = ctx

    const sentMsg = await sock.sendMessage(jid, { text: '`[■■■■■□□□□□] 50% ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴜꜱᴇʀ...`' }, { quoted: msg })

    try {
      const users = await listUsers()

      if (users.length === 0) {
        await sock.sendMessage(jid, { text: `> ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴜꜱᴇʀ ʏᴀɴɢ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅɪ ᴘᴀɴᴇʟ ꜱᴀᴀᴛ ɪɴɪ.`, edit: sentMsg.key })
        return
      }

      let txt = `> 乂 ʟɪꜱᴛ ᴜꜱᴇʀ ᴘᴀɴᴇʟ\n\n`
      users.forEach(u => {
        txt += `╭─[ ✦ ${u.username.toUpperCase()} ]\n`
        txt += `│ ⬡ ɪᴅ : \`${u.id}\`\n`
        txt += `│ ⬡ ᴇᴍᴀɪʟ : \`${u.email}\`\n`
        txt += `│ ⬡ ᴀᴅᴍɪɴ : \`${u.root_admin ? 'ʏᴇꜱ 👑' : 'ɴᴏ 👤'}\`\n`
        txt += `╰─⬣\n\n`
      })

      await sock.sendMessage(jid, { text: txt.trim(), edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
