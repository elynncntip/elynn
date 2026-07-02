//---------------------[ PLUGIN: GROUP / DEMOTEALL ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'demoteall',
  aliases: ['copotsemua'],
  description: '𝗰𝗼𝗽𝗼𝘁 𝘀𝗲𝗹𝘂𝗿𝘂𝗵 𝗮𝗱𝗺𝗶𝗻',
  emoji: '🔽',
  category: 'group',
  isGroup: true,
  isOwner: true,
  isBotAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo } = ctx
    await ctx.reactLoading()
    const meta = await sock.groupMetadata(jid)
    const admins = meta.participants.filter(p => p.admin === 'admin').map(p => p.id)

    if (admins.length === 0) {
      const richErr = new AIRich(sock)
      richErr.addTip('ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴀᴅᴍɪɴ ʙɪᴀꜱᴀ ʏᴀɴɢ ᴅᴀᴘᴀᴛ ᴅɪᴄᴏᴘᴏᴛ.')
      return await richErr.send(jid, { quoted: fakeEventCombo })
    }

    await sock.groupParticipantsUpdate(jid, admins, 'demote')

    const rich = new AIRich(sock)
    rich.addText(`**ᴅᴇᴍᴏᴛᴇ ᴍᴀꜱꜱᴀʟ**\n\nꜱᴇʙᴀɴʏᴀᴋ ${admins.length} ᴀᴅᴍɪɴ ᴛᴇʟᴀʜ ᴅɪᴄᴏᴘᴏᴛ ᴊᴀʙᴀᴛᴀɴɴʏᴀ ᴏʟᴇʜ ꜱɪꜱᴛᴇᴍ ꜱᴇᴄᴀʀᴀ ᴘᴀᴋꜱᴀ.`)
    await rich.send(jid, { quoted: fakeEventCombo })
    await ctx.reactDone()
  }
}
export default plugin
