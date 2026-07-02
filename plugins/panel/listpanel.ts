//---------------------[ PLUGIN: PANEL / LISTPANEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { listServers } from '../../lib/panel.js'

const plugin: PluginDef = {
  command: 'listpanel',
  aliases: ['listserver'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, reply } = ctx

    const sentMsg = await sock.sendMessage(jid, { text: '`[■■■■■□□□□□] 50% ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ꜱᴇʀᴠᴇʀ...`' }, { quoted: msg })

    try {
      const servers = await listServers()

      if (servers.length === 0) {
        await sock.sendMessage(jid, { text: `> ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇʀᴠᴇʀ ʏᴀɴɢ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅɪ ᴘᴀɴᴇʟ ꜱᴀᴀᴛ ɪɴɪ.`, edit: sentMsg.key })
        return
      }

      let txt = `> 乂 ʟɪꜱᴛ ꜱᴇʀᴠᴇʀ ᴘᴀɴᴇʟ\n\n`
      servers.forEach(s => {
        txt += `╭─[ ✦ ${s.name.toUpperCase()} ]\n`
        txt += `│ ⬡ ɪᴅ : \`${s.id}\`\n`
        txt += `│ ⬡ ᴜꜱᴇʀ ɪᴅ : \`${s.user}\`\n`
        txt += `│ ⬡ ɴᴏᴅᴇ : \`${s.node}\`\n`
        txt += `│ ⬡ ᴍᴇᴍᴏʀʏ : \`${s.limits.memory === 0 ? 'ᴜɴʟɪᴍɪᴛᴇᴅ' : s.limits.memory + ' ᴍʙ'}\`\n`
        txt += `│ ⬡ ꜱᴜꜱᴘᴇɴᴅᴇᴅ : \`${s.suspended ? 'ʏᴇꜱ ❌' : 'ɴᴏ ✅'}\`\n`
        txt += `╰─⬣\n\n`
      })

      await sock.sendMessage(jid, { text: txt.trim(), edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
