//---------------------[ PLUGIN: PANEL / ADDGCSELLER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addSeller } from '../../lib/seller.ts'

const plugin: PluginDef = {
  command: 'addgcseller',
  category: 'panel',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, reply } = ctx

    if (!msg.key.remoteJid?.endsWith('@g.us')) {
      await reply(sock, jid, `> ⬣ ᴘᴇʀɪɴᴛᴀʜ ɪɴɪ ʜᴀɴʏᴀ ᴅᴀᴘᴀᴛ ᴅɪɢᴜɴᴀᴋᴀɴ ᴅɪ ᴅᴀʟᴀᴍ ɢʀᴜᴘ.`, msg)
      return
    }

    const groupMetadata = await sock.groupMetadata(jid)
    const participants = groupMetadata.participants
    let count = 0

    for (const p of participants) {
      addSeller(p.id)
      count++
    }

    await reply(sock, jid, `> ✅ ʙᴇʀʜᴀꜱɪʟ ᴍᴇɴᴀᴍʙᴀʜᴋᴀɴ \`${count}\` ᴍᴇᴍʙᴇʀ ɢʀᴜᴘ ꜱᴇʙᴀɢᴀɪ ꜱᴇʟʟᴇʀ ᴘᴀɴᴇʟ.`, msg)
  }
}

export default plugin
