//---------------------[ PLUGIN: GROUP / IZIN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'izin',
  aliases: ['request', 'mintaizin'],
  description: '𝗺𝗲𝗺𝗶𝗻𝘁𝗮 𝗶𝘇𝗶𝗻 𝗸𝗲 𝗮𝗱𝗺𝗶𝗻',
  emoji: '✋',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, args, sender, prefix, msg } = ctx
    const alasanIzin = args.join(' ')

    if (!alasanIzin) {
      return ctx.reply(sock, jid, '「 ᴇʀʀᴏʀ 」 ꜱᴇʀᴛᴀᴋᴀɴ ᴀʟᴀꜱᴀɴ ɪᴢɪɴ ʏᴀɴɢ ᴊᴇʟᴀꜱ.', msg)
    }

    await ctx.reactLoading()

    const metadataGrup = await sock.groupMetadata(jid)
    const daftarAdmin = metadataGrup.participants.filter(pengguna => pengguna.admin)
    const idAdmin = daftarAdmin.map(admin => admin.id)

    let fotoProfil = 'https://i.pravatar.cc/300'
    try {
      fotoProfil = await sock.profilePictureUrl(sender, 'image')
    } catch {}

    const tombolLegacy = new ButtonV2(sock)
    tombolLegacy.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠 𝗥𝗘𝗤𝗨𝗘𝗦𝗧')
    tombolLegacy.setSubtitle('𝗽𝗲𝗿𝗺𝗼𝗵𝗼𝗻𝗮𝗻 𝗶𝘇𝗶𝗻 𝗺𝗲𝗺𝗯𝗲𝗿')
    tombolLegacy.setBody(`**ᴘᴇʀᴍᴏʜᴏɴᴀɴ ɪᴢɪɴ**\n\nッ ᴘᴇᴍᴏʜᴏɴ : @${sender.split('@')[0]}\nッ ᴀʟᴀꜱᴀɴ : ${alasanIzin}\n\nꜱɪʟᴀᴋᴀɴ ᴀᴅᴍɪɴ ᴍᴇᴍɪʟɪʜ ᴋᴇᴘᴜᴛᴜꜱᴀɴ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ ᴜɴᴛᴜᴋ ᴍᴇɴᴇʀɪᴍᴀ ᴀᴛᴀᴜ ᴍᴇɴᴏʟᴀᴋ ᴘᴇʀᴍᴏʜᴏɴᴀɴ.`)
    tombolLegacy.setFooter('ᴇʟʏɴɴ ᴀɪ')
    tombolLegacy.setThumbnail(fotoProfil)

    tombolLegacy.addButton('✅ 𝘁𝗲𝗿𝗶𝗺𝗮', `${prefix}terima ${sender}`)
    tombolLegacy.addButton('❌ 𝘁𝗼𝗹𝗮𝗸', `${prefix}tolak ${sender}`)

    await tombolLegacy.send(jid, { quoted: fakeEventCombo, mentions: [sender, ...idAdmin] })
    await ctx.reactDone()
  }
}

export default plugin
