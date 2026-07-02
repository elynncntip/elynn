//---------------------[ PLUGIN: GROUP / ANTIVIDEO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const command: PluginDef = {
  command: 'antivideo',
  aliases: ['antivid', 'antivideoon', 'antivideooff'],
  description: '𝗯𝗹𝗼𝗸𝗶𝗿 𝗽𝗲𝘀𝗮𝗻 𝘃𝗶𝗱𝗲𝗼 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🎬',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antivideoon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antivideooff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiVideo', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ᴠɪᴅᴇᴏ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪᴠɪᴅᴇᴏ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪᴠɪᴅᴇᴏ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiVideo
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`🎬 *ᴀɴᴛɪ ᴠɪᴅᴇᴏ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ᴠɪᴅᴇᴏ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴅᴀɴ ᴘᴇɴɢɪʀɪᴍ ᴅɪʙᴇʀɪ ᴘᴇʀɪɴɢᴀᴛᴀɴ. ᴄᴏᴄᴏᴋ ᴜɴᴛᴜᴋ ɢʀᴜᴘ ᴅɪꜱᴋᴜꜱɪ ᴛᴇᴋꜱ ᴍᴜʀɴɪ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antivideo${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  messageTypes: ['videoMessage'],
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiVideo',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶𝘃𝗶𝗱𝗲𝗼',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `🎬 *ᴀɴᴛɪᴠɪᴅᴇᴏ*\n\nᴘᴇꜱᴀɴ ᴠɪᴅᴇᴏ ᴅᴀʀɪ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ.`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
