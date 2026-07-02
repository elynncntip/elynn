//---------------------[ PLUGIN: TOOLS / CEKIDGC ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'cekidgc',
  aliases: ['idgc', 'cekgcid'],
  menuCommand: 'idgc',
  description: '𝗖𝗘𝗞 𝗝𝗜𝗗 𝗚𝗥𝗨𝗣 𝗧𝗘𝗠𝗣𝗔𝗧 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗗𝗜𝗣𝗔𝗞𝗔𝗜',
  emoji: '👥',
  category: 'tools',

  async run(ctx) {
    const { sock, jid, msg, fakeEventCombo } = ctx

    if (!ctx.isGroup(jid)) {
      await ctx.reply(sock, jid, '> ⬣ ᴄᴏᴍᴍᴀɴᴅ ɪɴɪ ᴄᴜᴍᴀ ʙɪꜱᴀ ᴅɪᴘᴀᴋᴀɪ ᴅᴀʀɪ ᴅᴀʟᴀᴍ ɢʀᴜᴘɴʏᴀ, ʙᴜᴋᴀɴ ᴅɪ ᴘᴄ.', msg)
      return
    }

    const groupJid = await ctx.normalizeLid(jid)
    if (!groupJid || !groupJid.endsWith('@g.us')) {
      await ctx.reply(sock, jid, '> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴɢᴇʙᴀᴄᴀ ɪᴅ ɢʀᴜᴘ ɪɴɪ. ᴄᴏʙᴀ ᴜʟᴀɴɢɪ ʙᴇʙᴇʀᴀᴘᴀ ꜱᴀᴀᴛ ʟᴀɢɪ.', msg)
      return
    }

    const button = new Button(sock)
    button
      .setTitle('👥 𝗖𝗘𝗞 𝗜𝗗 𝗚𝗥𝗨𝗣')
      .setBody(`ɪɴɪ ᴊɪᴅ ɢʀᴜᴘ ʏᴀɴɢ ʟᴀɢɪ ʟᴜ ʙᴜᴋᴀ:\n\n\`${groupJid}\`\n\nᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ʙᴜᴀᴛ ʟᴀɴɢꜱᴜɴɢ ᴄᴏᴘʏ.`)
      .setFooter('ɪᴅ ɢʀᴜᴘ ᴅɪᴀᴍʙɪʟ ᴅᴀʀɪ ᴄʜᴀᴛ ɪɴɪ')
      .addCopy('📋 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗚𝗥𝗨𝗣', groupJid)

    await button.send(jid, { quoted: fakeEventCombo || msg })
  }
}

export default plugin
