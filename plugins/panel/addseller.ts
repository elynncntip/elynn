//---------------------[ PLUGIN: PANEL / ADDSELLER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addSeller } from '../../lib/seller.ts'

const plugin: PluginDef = {
  command: 'addseller',
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix } = ctx

    let target = msg.message?.extendedTextMessage?.contextInfo?.participant || text?.replace(/\D/g, '') + '@s.whatsapp.net'

    if (!target || target === '@s.whatsapp.net') {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴛᴀɢ ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍᴏʀ ᴛᴀʀɢᴇᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}addseller @user\``, msg)
      return
    }

    addSeller(target)
    await reply(sock, jid, `> ✅ ʙᴇʀʜᴀꜱɪʟ ᴍᴇɴᴀᴍʙᴀʜᴋᴀɴ ᴀᴋꜱᴇꜱ ꜱᴇʟʟᴇʀ ᴋᴇᴘᴀᴅᴀ @${target.split('@')[0]}.`, msg)
  }
}

export default plugin
