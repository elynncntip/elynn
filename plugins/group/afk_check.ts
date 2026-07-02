//---------------------[ PLUGIN: GROUP / AFK CHECK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  onAllMessages: true,
  category: 'group',

  async run(ctx) {
    const { sock, jid, fakeEventCombo, sender, msg, cmd } = ctx
    if (!jid.endsWith('@g.us')) return
    if (cmd === 'afk' || cmd === 'away') return

    const user = await ctx.getUser(sender)
    if (user && user.afkTime) {
      const selisih = Date.now() - user.afkTime
      let sisa = selisih

      const msAbad = 3153600000000
      const msTahun = 31536000000
      const msHari = 86400000
      const msJam = 3600000
      const msMenit = 60000
      const msDetik = 1000

      const abad = Math.floor(sisa / msAbad)
      sisa %= msAbad
      const tahun = Math.floor(sisa / msTahun)
      sisa %= msTahun
      const hari = Math.floor(sisa / msHari)
      sisa %= msHari
      const jam = Math.floor(sisa / msJam)
      sisa %= msJam
      const menit = Math.floor(sisa / msMenit)
      sisa %= msMenit
      const detik = Math.floor(sisa / msDetik)
      const milidetik = sisa % msDetik

      let durasi = ''
      if (abad > 0) durasi += `${abad} ᴀʙᴀᴅ `
      if (tahun > 0) durasi += `${tahun} ᴛᴀʜᴜɴ `
      if (hari > 0) durasi += `${hari} ʜᴀʀɪ `
      if (jam > 0) durasi += `${jam} ᴊᴀᴍ `
      if (menit > 0) durasi += `${menit} ᴍᴇɴɪᴛ `
      if (detik > 0) durasi += `${detik} ᴅᴇᴛɪᴋ `
      durasi += `${milidetik} ᴍɪʟɪᴅᴇᴛɪᴋ`

      await ctx.updateUser(sender, { afkTime: 0, afkReason: '' })

      const rich = new AIRich(sock)
      rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠')
      rich.addText(`**ᴍᴏᴅᴇ ᴀꜰᴋ ɴᴏɴᴀᴋᴛɪꜰ**\n\n@${sender.split('@')[0]} ᴛᴇʟᴀʜ ᴋᴇᴍʙᴀʟɪ ᴅᴀʀɪ ᴀꜰᴋ.\n\n**ᴅᴇᴛᴀɪʟ ᴜᴘᴛɪᴍᴇ**\nッ ᴀʟᴀꜱᴀɴ : ${user.afkReason || 'ꜱɪʙᴜᴋ'}\nッ ᴅᴜʀᴀꜱɪ : ${durasi}`)
      await rich.send(jid, { quoted: fakeEventCombo, mentions: [sender] })
      return
    }

    const jids = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || []
    const normalizedJids = await Promise.all(jids.map(j => ctx.normalizeLid(j)))
    for (const target of normalizedJids) {
      if (target === sender) continue
      const targetUser = await ctx.getUser(target)
      if (targetUser && targetUser.afkTime) {
        const rich = new AIRich(sock)
        rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠')
        rich.addText(`**ᴍᴇᴍʙᴇʀ ꜱᴇᴅᴀɴɢ ᴀꜰᴋ**\n\nᴊᴀɴɢᴀɴ ᴛᴀɢ @${target.split('@')[0]} ᴅᴜʟᴜ.\nッ ᴀʟᴀꜱᴀɴ : ${targetUser.afkReason || '<b>ꜱɪʙᴜᴋ</b>'}`)
        await rich.send(jid, { quoted: fakeEventCombo, mentions: [target] })
      }
    }
  }
}

export default plugin
