//---------------------[ PLUGIN: GROUP / ANTIAUDIO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const command: PluginDef = {
  command: 'antiaudio',
  aliases: ['antivn', 'antivoice', 'antiaudioon', 'antiaudiooff'],
  description: '𝗯𝗹𝗼𝗸𝗶𝗿 𝗽𝗲𝘀𝗮𝗻 𝗮𝘂𝗱𝗶𝗼/𝘃𝗼𝗶𝗰𝗲 𝗻𝗼𝘁𝗲 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🎙️',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antiaudioon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antiaudiooff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiAudio', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ᴀᴜᴅɪᴏ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪᴀᴜᴅɪᴏ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪᴀᴜᴅɪᴏ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiAudio
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`🎙️ *ᴀɴᴛɪ ᴀᴜᴅɪᴏ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ᴀᴜᴅɪᴏ ᴀᴛᴀᴜ ᴠᴏɪᴄᴇ ɴᴏᴛᴇ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ ᴅᴀɴ ᴘᴇɴɢɪʀɪᴍ ᴅɪʙᴇʀɪ ᴘᴇʀɪɴɢᴀᴛᴀɴ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antiaudio${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  messageTypes: ['audioMessage'],
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiAudio',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶𝗮𝘂𝗱𝗶𝗼',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `🎙️ *ᴀɴᴛɪᴀᴜᴅɪᴏ*\n\nᴘᴇꜱᴀɴ ᴀᴜᴅɪᴏ/ᴠᴏɪᴄᴇ ɴᴏᴛᴇ ᴅᴀʀɪ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ.`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
