//---------------------[ PLUGIN: GROUP / ANTILUAR ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSettings, setGroupSetting } from '../../database/groupSettings.js'

const command: PluginDef = {
  command: 'antiluar',
  aliases: ['antiforeign', 'antiluaron', 'antiluaroff'],
  description: '𝗸𝗲𝗹𝘂𝗮𝗿𝗸𝗮𝗻 𝗻𝗼𝗺𝗼𝗿 𝗹𝘂𝗮𝗿 𝗜𝗻𝗱𝗼𝗻𝗲𝘀𝗶𝗮 𝗱𝗮𝗿𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🌍',
  category: 'group',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antiluaron' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antiluaroff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSetting(ctx.jid, 'antiluar', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ɴᴏᴍᴏʀ ʟᴜᴀʀ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪʟᴜᴀʀ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪʟᴜᴀʀ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = !!getGroupSettings(ctx.jid).antiluar
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody('🌍 *ᴀɴᴛɪ ɴᴏᴍᴏʀ ʟᴜᴀʀ*')
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴍᴇᴍʙᴇʀ ᴅᴇɴɢᴀɴ ɴᴏᴍᴏʀ ꜱᴇʟᴀɪɴ +62 ᴀᴋᴀɴ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ ᴋᴇᴛɪᴋᴀ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ ᴍᴇɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ᴅɪ ɢʀᴜᴘ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antiluar${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  isGroup: true,
  isBotAdmin: true,
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶 𝗻𝗼𝗺𝗼𝗿 𝗹𝘂𝗮𝗿 𝗜𝗻𝗱𝗼𝗻𝗲𝘀𝗶𝗮',

  async run(ctx: PluginCtx) {
    if (!getGroupSettings(ctx.jid).antiluar) return
    if (ctx.msg?.key?.fromMe || ctx.isSenderAdmin || ctx.isOwnerMsg) return

    const sender = await ctx.normalizeLid(ctx.sender)
    const aliases = await ctx.resolveJidAliases(sender)
    const phoneJid = aliases.find((jid: string) => jid.endsWith('@s.whatsapp.net')) || sender
    const digits = phoneJid.split('@')[0].replace(/\D/g, '')
    if (!digits || digits.startsWith('62')) return

    const actionJid = await ctx.getGroupParticipantActionJid(ctx.groupParticipants || [], sender)
    if (!actionJid) return

    try {
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [actionJid], 'remove')
      await ctx.sock.sendMessage(ctx.jid, {
        text: `🌍 *ᴀɴᴛɪ ɴᴏᴍᴏʀ ʟᴜᴀʀ*\n\n@${digits} ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ ᴋᴀʀᴇɴᴀ ʙᴜᴋᴀɴ ɴᴏᴍᴏʀ ɪɴᴅᴏɴᴇꜱɪᴀ (+62).`,
        mentions: [sender]
      })
    } catch (error: any) {
      console.error('[ANTILUAR]', error?.message || error)
    }
  }
}

export default [command, listener]
