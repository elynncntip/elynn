//---------------------[ PLUGIN: TOOLS / CEKID ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'cekid',
  aliases: ['idwa', 'cekjid'],
  description: '𝗖𝗘𝗞 𝗝𝗜𝗗 𝗔𝗧𝗔𝗨 𝗟𝗜𝗗 𝗔𝗞𝗨𝗡 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣',
  emoji: '🪪',
  category: 'tools',

  async run(ctx) {
    const { sock, jid, msg, text, sender, fakeEventCombo } = ctx

    // 1. Ambil target dari reply atau mention utama via system
    let rawTarget = await ctx.getTargetJid(msg)

    // 2. Kalau ga ada reply/mention, cek apakah user ngetik nomor manual di teks
    if (!rawTarget && text) {
      const cleanNumber = text.replace(/[^0-9]/g, '')
      if (cleanNumber.length >= 9) {
        rawTarget = `${cleanNumber}@s.whatsapp.net`
      }
    }

    // 3. Kalau masih ga ada juga, fallback ke nomor yang ngetik perintah (akun sendiri)
    const sourceLabel = rawTarget ? 'ᴛᴀʀɢᴇᴛ ʏᴀɴɢ ʟᴜ ᴘɪʟɪʜ' : 'ᴀᴋᴜɴ ʟᴜ ꜱᴇɴᴅɪʀɪ'
    if (!rawTarget) {
      rawTarget = sender
    }

    // 4. Proses paksa normalisasi ke format @lid
    let target = await ctx.normalizeLid(rawTarget)

    // Fallback jika normalizeLid gagal/tidak disupport oleh lib bot kamu, pakai JID aslinya
    if (!target) {
      target = rawTarget
    }

    if (!target) {
      await ctx.reply(sock, jid, '> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴɢᴇʙᴀᴄᴀ ɪᴅ ᴛᴀʀɢᴇᴛɴʏᴀ. ᴄᴏʙᴀ ʀᴇᴘʟʏ, ᴍᴇɴᴛɪᴏɴ, ᴀᴛᴀᴜ ᴋᴇᴛɪᴋ ɴᴏᴍᴏʀɴʏᴀ ᴅᴇɴɢᴀɴ ʙᴇɴᴀʀ.', msg)
      return
    }

    const button = new Button(sock)
    button
      .setTitle('🪪 <b>𝗖𝗘𝗞 𝗜𝗗 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣</b>')
      .setBody(`ɪɴɪ ɪᴅ ᴜɴᴛᴜᴋ ${sourceLabel}:\n\n\`${target}\`\n\nᴛɪɴɢɢᴀʟ ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ʙɪᴀʀ ɢᴀ ᴘᴇʀʟᴜ ꜱᴇʟᴇᴄᴛ ᴛᴇᴋꜱ ᴍᴀɴᴜᴀʟ.`)
      .setFooter('ᴊɪᴅ / ʟɪᴅ ꜱᴜᴅᴀʜ ᴅɪɴᴏʀᴍᴀʟɪꜱᴀꜱɪ')
      .addCopy('📋 𝗖𝗢𝗣𝗬 𝗜𝗗', target)

    await button.send(jid, { quoted: fakeEventCombo || msg })
  }
}

export default plugin
