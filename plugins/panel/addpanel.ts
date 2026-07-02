//---------------------[ PLUGIN: PANEL / ADDPANEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createServer, PANEL_CONFIG } from '../../lib/panel.js'
import { isSeller } from '../../lib/seller.ts'
import { sendPanelPm } from '../../lib/_panelHelper.ts'

const plugin: PluginDef = {
  command: 'addpanel',
  category: 'panel',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, sender, prefix } = ctx

    if (!isSeller(sender)) {
      await reply(sock, jid, `> ❌ ᴀɴᴅᴀ ʙᴜᴋᴀɴ ꜱᴇʟʟᴇʀ ᴘᴀɴᴇʟ. ᴀᴋꜱᴇꜱ ᴅɪᴛᴏʟᴀᴋ.`, msg)
      return
    }

    const args = text.trim().split(' ')
    if (args.length < 3) {
      let fmt = `> 乂 ᴀᴅᴅ ᴘᴀɴᴇʟ ᴋᴇ ᴜꜱᴇʀ ᴇxɪꜱᴛɪɴɢ\n`
      fmt += `> ⬡ ꜰᴏʀᴍᴀᴛ : \`${prefix}addpanel <id_user> <ram_gb> <nama_server>\`\n`
      fmt += `> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}addpanel 15 4 elynn2\``
      await reply(sock, jid, fmt, msg)
      return
    }

    const userId = parseInt(args[0])
    const ramGb = parseInt(args[1])
    const serverName = args.slice(2).join(' ')
    const ramMb = ramGb === 0 ? 0 : ramGb * 1024
    const cpu = ramGb === 0 ? 0 : ramGb * 50

    const sentMsg = await sock.sendMessage(jid, { text: `> ⏳ \`ᴍᴇɴᴀᴍʙᴀʜᴋᴀɴ ꜱᴇʀᴠᴇʀ ᴋᴇ ᴜꜱᴇʀ ɪᴅ ${userId}...\`` }, { quoted: msg })

    try {
      const server = await createServer(serverName, userId, ramMb, ramMb, cpu)
      await sock.sendMessage(jid, { text: `> ✅ ꜱᴇʀᴠᴇʀ \`${serverName}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ. ᴅᴇᴛᴀɪʟ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘᴍ.`, edit: sentMsg.key })

      let body = `╭─[ ✦ ᴀᴅᴅ ᴘᴀɴᴇʟ ꜱᴜᴄᴄᴇꜱꜱ ]\n`
      body += `│ ⬡ ᴅᴏᴍᴀɪɴ      : \`${PANEL_CONFIG.url}\`\n`
      body += `│ ⬡ ꜱᴇʀᴠᴇʀ ɪᴅ   : \`${server.id}\`\n`
      body += `│ ⬡ ɴᴀᴍᴀ         : \`${serverName}\`\n`
      body += `│ ⬡ ᴜꜱᴇʀ ɪᴅ     : \`${userId}\`\n`
      body += `│ ⬡ ʀᴀᴍ          : \`${ramGb === 0 ? 'ᴜɴʟɪᴍɪᴛᴇᴅ ♾️' : ramGb + ' ɢʙ'}\`\n`
      body += `╰─⬣`

      await sendPanelPm({
        sock, to: sender,
        title: '乂 𝗔𝗗𝗗 𝗣𝗔𝗡𝗘𝗟',
        body,
        buttons: [
          { label: '🌐 𝗟𝗢𝗚𝗜𝗡 𝗣𝗔𝗡𝗘𝗟', value: PANEL_CONFIG.url, type: 'url' }
        ]
      })

    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
