//---------------------[ PLUGIN: GROUP / ANTITAG ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const MAX_MENTIONS = 5

function extractMentions(message: any): string[] {
  const found = new Set<string>()
  const walk = (value: any, depth = 0) => {
    if (!value || depth > 7) return
    if (Array.isArray(value)) {
      for (const item of value) walk(item, depth + 1)
      return
    }
    if (typeof value !== 'object') return
    if (Array.isArray(value.mentionedJid)) {
      for (const jid of value.mentionedJid) if (typeof jid === 'string') found.add(jid)
    }
    for (const child of Object.values(value)) walk(child, depth + 1)
  }
  walk(message)
  return [...found]
}

const command: PluginDef = {
  command: 'antitag',
  aliases: ['antimention', 'antimassmention', 'antitagon', 'antitagoff'],
  description: '𝗯𝗹𝗼𝗸𝗶𝗿 𝗺𝗲𝗻𝘁𝗶𝗼𝗻 𝗺𝗮𝘀𝘀𝗮𝗹 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '🏷️',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antitagon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antitagoff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiTag', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ᴛᴀɢ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪᴛᴀɢ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪᴛᴀɢ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiTag
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`🏷️ *ᴀɴᴛɪ ᴛᴀɢ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴍᴇɴᴛɪᴏɴ ᴍᴀꜱꜱᴀʟ, @ᴇᴠᴇʀʏᴏɴᴇ, @ᴀʟʟ, ᴀᴛᴀᴜ ᴛᴀɢ ʙᴇʀʟᴇʙɪʜᴀɴ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antitag${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiTag',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶 𝘁𝗮𝗴 𝗺𝗮𝘀𝘀𝗮𝗹',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    const mentions = extractMentions(ctx.msg?.message)
    const text = String(ctx.body || ctx.text || '').toLowerCase()
    const massKeyword = /@(everyone|all|semua|member)/i.test(text)
    if (mentions.length <= MAX_MENTIONS && !massKeyword) return

    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `🏷️ *ᴀɴᴛɪ ᴛᴀɢ*\n\nᴘᴇꜱᴀɴ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ ᴋᴀʀᴇɴᴀ ᴍᴇɴᴛɪᴏɴ ᴍᴀꜱꜱᴀʟ (${mentions.length || 'ᴋᴇʏᴡᴏʀᴅ ᴍᴀꜱꜱ-ᴛᴀɢ'}).`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
