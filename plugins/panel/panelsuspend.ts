//---------------------[ PLUGIN: PANEL / PANELSUSPEND ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { suspendServer, listServers } from '../../lib/panel.js'

const _waitingSuspend = new Map<string, { jid: string; sender: string }>()

const plugin: PluginDef = {
  command: 'panelsuspend',
  aliases: ['suspend'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, sender } = ctx

    const sentList = await sock.sendMessage(jid, { text: '`[■■■□□□□□□□] 30% ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ꜱᴇʀᴠᴇʀ...`' }, { quoted: msg })

    try {
      const servers = await listServers()
      if (!servers.length) {
        await sock.sendMessage(jid, { text: `> ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇʀᴠᴇʀ.`, edit: sentList.key })
        return
      }

      let txt = `╭─[ ⚠️ ꜱᴜꜱᴘᴇɴᴅ ꜱᴇʀᴠᴇʀ ]\n`
      txt += `│ ʙᴀʟᴀꜱ ᴅᴇɴɢᴀɴ *ɴᴏᴍᴏʀ ɪᴅ* ꜱᴇʀᴠᴇʀ ʏᴀɴɢ ᴅɪꜱᴜꜱᴘᴇɴᴅ.\n│\n`
      for (const s of servers) {
        const status = s.suspended ? '❌ suspended' : '✅ aktif'
        txt += `│ [${s.id}] ${s.name} — ${status}\n`
      }
      txt += `╰─⬣`

      await sock.sendMessage(jid, { text: txt, edit: sentList.key })


      _waitingSuspend.set(`${jid}|${sender}`, { jid, sender })

    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentList.key })
    }
  },


  onAllMessages: true,
  messageTypes: ['conversation', 'extendedTextMessage'],

  async runAll(ctx: PluginCtx) {
    const { sock, jid, msg, text, sender } = ctx
    const key = `${jid}|${sender}`
    if (!_waitingSuspend.has(key)) return

    const id = text?.trim()
    if (!id || isNaN(Number(id))) return

    _waitingSuspend.delete(key)

    const sentMsg = await sock.sendMessage(jid, { text: `\`[■■■■■□□□□□] 50% ᴍᴇᴍʙᴇᴋᴜᴋᴀɴ ꜱᴇʀᴠᴇʀ ɪᴅ ${id}...\`` }, { quoted: msg })

    try {
      await suspendServer(id)
      await sock.sendMessage(jid, { text: `> ✅ ꜱᴇʀᴠᴇʀ ɪᴅ \`${id}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪꜱᴜꜱᴘᴇɴᴅ.`, edit: sentMsg.key })
    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
