//---------------------[ PLUGIN: GROUP / INFOGC ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'infogroup',
  aliases: ['gcinfo'],
  description: '𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗱𝗮𝗻 𝘀𝘁𝗮𝘁𝗶𝘀𝘁𝗶𝗸 𝗴𝗿𝘂𝗽',
  emoji: '📋',
  category: 'group',
  isGroup: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo, config } = ctx
    await ctx.reactLoading()
    const meta = await sock.groupMetadata(jid)
    const admins = meta.participants.filter(p => p.admin)
    const superadmin = meta.participants.find(p => p.admin === 'superadmin')
    const ownerParticipant = meta.owner
      ? await ctx.findGroupParticipant(meta.participants, meta.owner)
      : null
    const creatorParticipant = ownerParticipant || superadmin
    const creatorRaw = creatorParticipant?.phoneNumber
      || creatorParticipant?.pn
      || creatorParticipant?.participantPn
      || meta.owner
      || creatorParticipant?.id
      || null
    const creatorJid = creatorRaw ? await ctx.normalizeLid(creatorRaw) : null
    const creatorPn = creatorJid?.endsWith('@s.whatsapp.net') ? creatorJid : null
    const creatorLabel = creatorPn
      ? `@${creatorPn.split('@')[0]}`
      : 'ɴᴏᴍᴏʀ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ'
    const created = new Date((meta.creation ?? 0) * 1000).toLocaleDateString('id-ID')

    const rich = new AIRich(sock)
    if (creatorPn) rich.setContextInfo({ mentionedJid: [creatorPn] })
    rich.setTitle(`${config.botName}`)
    rich.addText(`**ɪɴꜰᴏ ɢʀᴜᴘ ᴍᴇᴛᴀᴅᴀᴛᴀ**\n\n『 ${meta.subject} 』`)
    rich.addTable([
      ['ꜱᴛᴀᴛɪꜱᴛɪᴋ', 'ᴅᴇᴛᴀɪʟ'],
      ['ᴛᴏᴛᴀʟ ᴍᴇᴍʙᴇʀ', `${meta.participants.length} ᴀᴋᴜɴ`],
      ['ᴊᴜᴍʟᴀʜ ᴀᴅᴍɪɴ', `${admins.length} ᴀᴋᴜɴ`],
      ['ᴘᴇᴍʙᴜᴀᴛ', creatorLabel],
      ['ᴅɪʙᴜᴀᴛ ᴘᴀᴅᴀ', created],
      ['ᴀᴋꜱᴇꜱ ᴘᴇꜱᴀɴ', meta.announce ? 'ʜᴀɴʏᴀ ᴀᴅᴍɪɴ' : 'ꜱᴇᴍᴜᴀ ᴍᴇᴍʙᴇʀ'],
      ['ᴇᴅɪᴛ ɪɴꜰᴏ', meta.restrict ? 'ʜᴀɴʏᴀ ᴀᴅᴍɪɴ' : 'ꜱᴇᴍᴜᴀ ᴍᴇᴍʙᴇʀ']
    ])
    if (meta.desc) rich.addText(`**ᴅᴇꜱᴋʀɪᴘꜱɪ**\n${meta.desc}`)
    await rich.send(jid, { quoted: fakeEventCombo })
    await ctx.reactDone()
  }
}
export default plugin
