//---------------------[ PLUGIN: GROUP / SIDER ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'sider',
  aliases: ['nyimak'],
  description: '𝘁𝗮𝗴 𝗺𝗲𝗺𝗯𝗲𝗿 𝗽𝗮𝘀𝗶𝗳',
  emoji: '👻',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, msg } = ctx
    const meta = await sock.groupMetadata(jid)
    const pasif = meta.participants.filter(p => !p.admin)
    if (!pasif.length) return ctx.reply(sock, jid, '「 ɪɴꜰᴏ 」 ꜱᴇᴍᴜᴀ ᴍᴇᴍʙᴇʀ ᴅɪ ꜱɪɴɪ ᴀᴅᴀʟᴀʜ ᴀᴅᴍɪɴ.', msg)

    const pasifIds = await Promise.all(pasif.map(p => ctx.normalizeLid(p.id)))

    let text = `**ᴅᴀꜰᴛᴀʀ ᴘᴇᴍʙᴀᴄᴀ ɢᴇʟᴀᴘ**\n\nʜᴀʀᴀᴘ ᴀᴋᴛɪꜰ ᴅᴀɴ ʀᴀᴍᴀɪᴋᴀɴ ɢʀᴜᴘ ɪɴɪ:\n`
    pasifIds.forEach(id => { text += `ッ @${id.split('@')[0]}\n` })

    const rich = new AIRich(sock)
    rich.addText(text)
    await rich.send(jid, { quoted: fakeEventCombo, mentions: pasifIds })
  }
}
export default plugin
