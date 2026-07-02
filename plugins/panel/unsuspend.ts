//---------------------[ PLUGIN: PANEL / UNSUSPEND ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { unsuspendServer, listServers } from '../../lib/panel.js'

const _waitingUnsuspend = new Map<string, boolean>()

const plugin: PluginDef = {
  command: 'panelunsuspend',
  aliases: ['unsuspend'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, sender } = ctx

    const sentList = await sock.sendMessage(jid, { text: '`[■■■□□□□□□□] 30% ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ꜱᴇʀᴠᴇʀ...`' }, { quoted: msg })

    try {
      const servers = await listServers()
      const suspended = servers.filter(s => s.suspended)

      if (!suspended.length) {
        await sock.sendMessage(jid, { text: `> ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇʀᴠᴇʀ ʏᴀɴɢ ꜱᴇᴅᴀɴɢ ᴅɪꜱᴜꜱᴘᴇɴᴅ.`, edit: sentList.key })
        return
      }

      let txt = `╭─[ ✅ ᴜɴꜱᴜꜱᴘᴇɴᴅ ꜱᴇʀᴠᴇʀ ]\n`
      txt += `│ ʙᴀʟᴀꜱ ᴅᴇɴɢᴀɴ *ɴᴏᴍᴏʀ ɪᴅ* ꜱᴇʀᴠᴇʀ.\n│\n`
      for (const s of suspended) {
        txt += `│ [${s.id}] ${s.name}\n`
      }
      txt += `╰─⬣`

      await sock.sendMessage(jid, { text: txt, edit: sentList.key })
      _waitingUnsuspend.set(`${jid}|${sender}`, true)

    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentList.key })
    }
  },

  onAllMessages: true,
  messageTypes: ['conversation', 'extendedTextMessage'],

  async runAll(ctx: PluginCtx) {
    const { sock, jid, msg, text, sender } = ctx
    const key = `${jid}|${sender}`
    if (!_waitingUnsuspend.has(key)) return

    const id = text?.trim()
    if (!id || isNaN(Number(id))) return

    _waitingUnsuspend.delete(key)

    const sentMsg = await sock.sendMessage(jid, { text: `\`[■■■■■□□□□□] 50% ᴍᴇᴍʙᴜᴋᴀ ꜱᴜꜱᴘᴇɴꜱɪ ɪᴅ ${id}...\`` }, { quoted: msg })

    try {
      await unsuspendServer(id)
      await sock.sendMessage(jid, { text: `> ✅ ꜱᴇʀᴠᴇʀ ɪᴅ \`${id}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪᴀᴋᴛɪꜰᴋᴀɴ ᴋᴇᴍʙᴀʟɪ.`, edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
