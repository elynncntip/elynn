//---------------------[ PLUGIN: PANEL / 10GB ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createUser, createServer, PANEL_CONFIG } from '../../lib/panel.js'
import { isSeller } from '../../lib/seller.ts'
import { sendPanelPm } from '../../lib/_panelHelper.ts'

const plugin: PluginDef = {
  command: '10gb',
  category: 'panel',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, sender, prefix } = ctx

    if (!isSeller(sender)) {
      await reply(sock, jid, `> ❌ ᴀɴᴅᴀ ʙᴜᴋᴀɴ ꜱᴇʟʟᴇʀ ᴘᴀɴᴇʟ. ᴀᴋꜱᴇꜱ ᴅɪᴛᴏʟᴀᴋ.`, msg)
      return
    }

    const username = text.trim()
    if (!username) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}10gb elynn\``, msg)
      return
    }

    const sentMsg = await sock.sendMessage(jid, { text: '`[■□□□□□□□□□] 10% ᴍᴇᴍᴘʀᴏꜱᴇꜱ ᴅᴀᴛᴀ...`' }, { quoted: msg })
    const password = username + Math.floor(Math.random() * 9999).toString()
    const email = `${username}@elynn.xyz`

    try {
      await sock.sendMessage(jid, { text: '`[■■■■■□□□□□] 50% ᴍᴇᴍʙᴜᴀᴛ ᴜꜱᴇʀ...`', edit: sentMsg.key })
      const user = await createUser(username, password, email, false)

      await sock.sendMessage(jid, { text: '`[■■■■■■■■□□] 80% ᴍᴇᴍʙᴜᴀᴛ ꜱᴇʀᴠᴇʀ...`', edit: sentMsg.key })
      await createServer(username, user.id, 10240, 10240, 500)

      await sock.sendMessage(jid, { text: '`[■■■■■■■■■■] 100% ʙᴇʀʜᴀꜱɪʟ!`\n> ✅ ᴅᴀᴛᴀ ᴘᴀɴᴇʟ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.', edit: sentMsg.key })

      let body = `╭─[ ✦ ᴅᴇᴛᴀɪʟꜱ ᴘᴀɴᴇʟ ]\n`
      body += `│ ⬡ ᴅᴏᴍᴀɪɴ   : \`${PANEL_CONFIG.url}\`\n`
      body += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${username}\`\n`
      body += `│ ⬡ ᴘᴀꜱꜱᴡᴏʀᴅ : \`${password}\`\n`
      body += `│ ⬡ ᴘᴀᴋᴇᴛ    : \`10 𝗚𝗕\`\n`
      body += `╰─⬣\n\n`
      body += `╭─[ ✦ ᴛᴇʀᴍꜱ ᴏꜰ ꜱᴇʀᴠɪᴄᴇ ]\n`
      body += `│ ⬡ ᴅɪʟᴀʀᴀɴɢ ᴍɪɴɪɴɢ / ᴅᴅᴏꜱ\n`
      body += `│ ⬡ ᴅɪʟᴀʀᴀɴɢ ᴍᴇʟᴀɴɢɢᴀʀ ᴛᴏꜱ\n`
      body += `│ ⬡ ɢᴀʀᴀɴꜱɪ ᴅɪꜱᴇꜱᴜᴀɪᴋᴀɴ ᴋᴇꜱᴇᴘᴀᴋᴀᴛᴀɴ\n`
      body += `╰─⬣`

      await sendPanelPm({
        sock, to: sender,
        title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗔𝗡𝗘𝗟 [𝟭𝟬 𝗚𝗕]',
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
