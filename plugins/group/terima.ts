//---------------------[ PLUGIN: GROUP / TERIMA ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'terima',
  aliases: ['accept', 'terimaizin'],
  description: '𝗺𝗲𝗻𝗲𝗿𝗶𝗺𝗮 𝗶𝘇𝗶𝗻 𝗺𝗲𝗺𝗯𝗲𝗿',
  emoji: '✅',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, sender, msg } = ctx
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
    const rawTarget = ctx.quoted ? ctx.quotedSender : (mentioned || args[0])

    if (!rawTarget) {
      return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ ʏᴀɴɢ ɪᴢɪɴɴʏᴀ ᴀᴋᴀɴ ᴅɪᴛᴇʀɪᴍᴀ.', msg)
    }

    await ctx.reactLoading()

    const targetRaw = rawTarget.includes('@') ? rawTarget : `${rawTarget}@s.whatsapp.net`
    const targetValid = await ctx.normalizeLid(targetRaw)

    const richTerima = new AIRich(sock)
    richTerima.addText(`**ɪᴢɪɴ ᴅɪᴛᴇʀɪᴍᴀ**\n\nッ ᴛᴀʀɢᴇᴛ : @${targetValid.split('@')[0]}\nッ ᴇᴋꜱᴇᴋᴜᴛᴏʀ : @${sender.split('@')[0]}\n\nᴘᴇʀᴍᴏʜᴏɴᴀɴ ɪᴢɪɴ ᴛᴇʟᴀʜ ᴅɪꜱᴇᴛᴜᴊᴜɪ ᴅᴀɴ ᴅɪꜱᴀʜᴋᴀɴ ᴏʟᴇʜ ᴀᴅᴍɪɴ ɢʀᴜᴘ.`)
    richTerima.addTip('ᴋᴇᴘᴜᴛᴜꜱᴀɴ ɪɴɪ ʙᴇʀꜱɪꜰᴀᴛ ꜰɪɴᴀʟ ᴅᴀɴ ᴛᴇʟᴀʜ ᴅɪᴄᴀᴛᴀᴛ ꜱɪꜱᴛᴇᴍ.')

    await richTerima.send(jid, { quoted: fakeEventCombo, mentions: [targetValid, sender] })
    await ctx.reactDone()
  }
}

export default plugin
