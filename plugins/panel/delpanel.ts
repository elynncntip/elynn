//---------------------[ PLUGIN: PANEL / DELPANEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { deleteServer } from '../../lib/panel.js'

const plugin: PluginDef = {
  command: 'delpanel',
  aliases: ['delserver'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ɪᴅ ꜱᴇʀᴠᴇʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʜᴀᴘᴜꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}delpanel 15\``, msg)
      return
    }

    const serverId = text.trim()
    const sentMsg = await sock.sendMessage(jid, { text: '`[■■■□□□□□□□] 30% ᴍᴇɴɢʜᴀᴘᴜꜱ ꜱᴇʀᴠᴇʀ...`' }, { quoted: msg })

    try {
      await deleteServer(serverId)
      await sock.sendMessage(jid, { text: `> ✅ ꜱᴇʀᴠᴇʀ ᴅᴇɴɢᴀɴ ɪᴅ \`${serverId}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ ꜱᴇᴄᴀʀᴀ ᴘᴇʀᴍᴀɴᴇɴ.`, edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢʜᴀᴘᴜꜱ ꜱᴇʀᴠᴇʀ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
