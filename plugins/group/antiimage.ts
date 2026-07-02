//---------------------[ PLUGIN: GROUP / ANTIIMAGE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const command: PluginDef = {
  command: 'antiimage',
  aliases: ['antigambar', 'antifoto', 'antiimageon', 'antiimageoff'],
  description: '𝗯𝗹𝗼𝗸𝗶𝗿 𝗽𝗲𝘀𝗮𝗻 𝗴𝗮𝗺𝗯𝗮𝗿 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🖼️',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antiimageon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antiimageoff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiImage', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ɪᴍᴀɢᴇ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪɪᴍᴀɢᴇ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪɪᴍᴀɢᴇ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiImage
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`🖼️ *ᴀɴᴛɪ ɪᴍᴀɢᴇ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ɢᴀᴍʙᴀʀ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴅᴀɴ ᴘᴇɴɢɪʀɪᴍ ᴅɪʙᴇʀɪ ᴘᴇʀɪɴɢᴀᴛᴀɴ. ᴄᴏᴄᴏᴋ ᴜɴᴛᴜᴋ ɢʀᴜᴘ ᴅɪꜱᴋᴜꜱɪ ᴛᴇᴋꜱ ᴍᴜʀɴɪ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antiimage${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  messageTypes: ['imageMessage'],
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiImage',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶𝗶𝗺𝗮𝗴𝗲',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `🖼️ *ᴀɴᴛɪɪᴍᴀɢᴇ*\n\nᴘᴇꜱᴀɴ ɢᴀᴍʙᴀʀ ᴅᴀʀɪ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ.`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
