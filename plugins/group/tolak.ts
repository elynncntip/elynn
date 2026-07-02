//---------------------[ PLUGIN: GROUP / TOLAK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'tolak',
  aliases: ['reject', 'tolakizin'],
  description: '𝗺𝗲𝗻𝗼𝗹𝗮𝗸 𝗶𝘇𝗶𝗻 𝗺𝗲𝗺𝗯𝗲𝗿',
  emoji: '❌',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, sender, msg } = ctx
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
    const rawTarget = ctx.quoted ? ctx.quotedSender : (mentioned || args[0])

    if (!rawTarget) {
      return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴛᴀʀɢᴇᴛ ʏᴀɴɢ ɪᴢɪɴɴʏᴀ ᴀᴋᴀɴ ᴅɪᴛᴏʟᴀᴋ.', msg)
    }

    await ctx.reactLoading()

    const targetRaw = rawTarget.includes('@') ? rawTarget : `${rawTarget}@s.whatsapp.net`
    const targetValid = await ctx.normalizeLid(targetRaw)

    const richTolak = new AIRich(sock)
    richTolak.addText(`**ɪᴢɪɴ ᴅɪᴛᴏʟᴀᴋ**\n\nッ ᴛᴀʀɢᴇᴛ : @${targetValid.split('@')[0]}\nッ ᴇᴋꜱᴇᴋᴜᴛᴏʀ : @${sender.split('@')[0]}\n\nᴘᴇʀᴍᴏʜᴏɴᴀɴ ɪᴢɪɴ ᴛᴇʟᴀʜ ᴅɪᴛᴏʟᴀᴋ ꜱᴇᴄᴀʀᴀ ᴛᴇɢᴀꜱ ᴏʟᴇʜ ᴀᴅᴍɪɴ ɢʀᴜᴘ.`)
    richTolak.addTip('ʜᴀʀᴀᴘ ᴘᴀᴛᴜʜɪ ᴋᴇᴘᴜᴛᴜꜱᴀɴ ᴀᴅᴍɪɴ ᴅᴀɴ ᴛɪᴅᴀᴋ ᴍᴇɴɢᴜʟᴀɴɢɪ ꜱᴘᴀᴍ ᴘᴇʀᴍᴏʜᴏɴᴀɴ.')

    await richTolak.send(jid, { quoted: fakeEventCombo, mentions: [targetValid, sender] })
    await ctx.reactDone()
  }
}

export default plugin
