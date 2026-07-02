//---------------------[ PLUGIN: GROUP / ANTISTICKER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const command: PluginDef = {
  command: 'antisticker',
  aliases: ['antistiker', 'antistickeron', 'antistickeroff'],
  description: '𝗯𝗹𝗼𝗸𝗶𝗿 𝗽𝗲𝘀𝗮𝗻 𝘀𝘁𝗶𝗸𝗲𝗿 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🎴',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antistickeron' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antistickeroff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiSticker', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ꜱᴛɪᴄᴋᴇʀ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪꜱᴛɪᴄᴋᴇʀ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪꜱᴛɪᴄᴋᴇʀ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiSticker
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`🎴 *ᴀɴᴛɪ ꜱᴛɪᴄᴋᴇʀ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ꜱᴛɪᴋᴇʀ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴅᴀɴ ᴘᴇɴɢɪʀɪᴍ ᴅɪʙᴇʀɪ ᴘᴇʀɪɴɢᴀᴛᴀɴ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antisticker${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  messageTypes: ['stickerMessage'],
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiSticker',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶𝘀𝘁𝗶𝗰𝗸𝗲𝗿',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `🎴 *ᴀɴᴛɪꜱᴛɪᴄᴋᴇʀ*\n\nᴘᴇꜱᴀɴ ꜱᴛɪᴋᴇʀ ᴅᴀʀɪ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ.`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
