//---------------------[ PLUGIN: PANEL / DELUSER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { deleteUser } from '../../lib/panel.js'

const plugin: PluginDef = {
  command: 'deluser',
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɪᴅ ᴜꜱᴇʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʜᴀᴘᴜꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}deluser 10\``, msg)
      return
    }

    const userId = text.trim()
    const sentMsg = await sock.sendMessage(jid, { text: '`[■■■□□□□□□□] 30% ᴍᴇɴɢʜᴀᴘᴜꜱ ᴜꜱᴇʀ ᴅᴀɴ ꜱᴇʀᴠᴇʀ ᴛᴇʀᴋᴀɪᴛ...`' }, { quoted: msg })

    try {
      await deleteUser(userId)
      await sock.sendMessage(jid, { text: `> ✅ ᴜꜱᴇʀ ᴅᴇɴɢᴀɴ ɪᴅ \`${userId}\` ᴅᴀɴ ꜱᴇᴍᴜᴀ ꜱᴇʀᴠᴇʀ ᴅɪ ᴅᴀʟᴀᴍɴʏᴀ ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ ᴘᴇʀᴍᴀɴᴇɴ.`, edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ᴜꜱᴇʀ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
