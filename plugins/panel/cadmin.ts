//---------------------[ PLUGIN: PANEL / CADMIN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createUser, PANEL_CONFIG } from '../../lib/panel.js'
import { sendPanelPm } from '../../lib/_panelHelper.ts'

const plugin: PluginDef = {
  command: 'cadmin',
  aliases: ['createadmin'],
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, sender, prefix } = ctx

    const username = text.trim()
    if (!username) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ᴀᴅᴍɪɴ ʙᴀʀᴜ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}cadmin kingelynn\``, msg)
      return
    }

    const password = username + Math.floor(Math.random() * 9999).toString()
    const email = `${username}@elynn.xyz`
    const sentMsg = await sock.sendMessage(jid, { text: '`[■□□□□□□□□□] 10% ᴍᴇᴍᴘʀᴏꜱᴇꜱ ᴅᴀᴛᴀ...`' }, { quoted: msg })

    try {
      await sock.sendMessage(jid, { text: '`[■■■■■□□□□□] 50% ᴍᴇᴍʙᴜᴀᴛ ᴀᴋᴜɴ ᴀᴅᴍɪɴ...`', edit: sentMsg.key })
      await createUser(username, password, email, true)

      await sock.sendMessage(jid, { text: '`[■■■■■■■■■■] 100% ʙᴇʀʜᴀꜱɪʟ!`\n> ✅ ᴀᴋᴜɴ ᴀᴅᴍɪɴ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.', edit: sentMsg.key })

      let body = `╭─[ ✦ ᴅᴇᴛᴀɪʟꜱ ᴀᴅᴍɪɴ ]\n`
      body += `│ ⬡ ᴅᴏᴍᴀɪɴ   : \`${PANEL_CONFIG.url}\`\n`
      body += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${username}\`\n`
      body += `│ ⬡ ᴘᴀꜱꜱᴡᴏʀᴅ : \`${password}\`\n`
      body += `│ ⬡ ᴀᴋꜱᴇꜱ    : \`ʀᴏᴏᴛ_ᴀᴅᴍɪɴ 👑\`\n`
      body += `╰─⬣`

      await sendPanelPm({
        sock, to: sender,
        title: '乂 𝗔𝗗𝗠𝗜𝗡 𝗣𝗔𝗡𝗘𝗟 𝗔𝗖𝗖𝗢𝗨𝗡𝗧',
        body,
        buttons: [
          { label: '📋 𝗦𝗔𝗟𝗜𝗡 𝗣𝗔𝗦𝗦𝗪𝗢𝗥𝗗', value: password, type: 'copy' },
          { label: '👤 𝗦𝗔𝗟𝗜𝗡 𝗨𝗦𝗘𝗥𝗡𝗔𝗠𝗘', value: username, type: 'copy' },
          { label: '🌐 𝗟𝗢𝗚𝗜𝗡 𝗣𝗔𝗡𝗘𝗟', value: PANEL_CONFIG.url, type: 'url' }
        ]
      })

    } catch (e: any) {
      await sock.sendMessage(jid, { text: `> ❌ ɢᴀɢᴀʟ: \`${e.message}\``, edit: sentMsg.key })
    }
  }
}

export default plugin
