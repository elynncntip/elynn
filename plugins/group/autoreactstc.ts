//---------------------[ PLUGIN: GROUP / AUTOREACTSTC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSettings, isGroupSettingEnabled, setGroupSetting } from '../../database/groupSettings.js'
import { getGroupSecurity } from '../../database/groupSecurity.js'


const pendingReactTimers = new Map<string, Map<string, ReturnType<typeof setTimeout>>>()

function cancelPendingReacts(jid: string) {
  const pending = pendingReactTimers.get(jid)
  if (!pending) return
  for (const timer of pending.values()) clearTimeout(timer)
  pendingReactTimers.delete(jid)
}

function scheduleStickerReact(ctx: PluginCtx) {
  const messageId = String((ctx.msg as any)?.key?.id || `${Date.now()}-${Math.random()}`)
  let pending = pendingReactTimers.get(ctx.jid)
  if (!pending) {
    pending = new Map()
    pendingReactTimers.set(ctx.jid, pending)
  }
  if (pending.has(messageId)) return

  const timer = setTimeout(async () => {
    const current = pendingReactTimers.get(ctx.jid)
    current?.delete(messageId)
    if (current && current.size === 0) pendingReactTimers.delete(ctx.jid)

    // Re-check state at execution time. A toggle OFF that runs after this
    // listener was scheduled can therefore cancel/suppress the reaction.
    if (!isGroupSettingEnabled(ctx.jid, 'autoreactstc', false)) return
    if (getGroupSecurity(ctx.jid).antiSticker) return
    try {
      await ctx.sock.sendMessage(ctx.jid, {
        react: { text: '❤️', key: ctx.msg.key }
      })
    } catch {}
  }, 300)

  ;(timer as any).unref?.()
  pending.set(messageId, timer)
}

const command: PluginDef = {
  command: 'autoreactstc',
  aliases: [
    'autoreactsticker',
    'reactstc',
    'autoreactstcon',
    'autoreactstcoff'
  ],
  description: '𝗺𝗲𝗻𝗴𝗮𝘁𝘂𝗿 𝗿𝗲𝗮𝗰𝘁 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀 𝗽𝗮𝗱𝗮 𝘀𝘁𝗶𝗸𝗲𝗿 𝗴𝗿𝘂𝗽',
  emoji: '💟',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'autoreactstcon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'autoreactstcoff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSetting(ctx.jid, 'autoreactstc', enabled)
      if (!enabled) cancelPendingReacts(ctx.jid)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `💟 *ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ ꜱᴛɪᴄᴋᴇʀ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'} ᴅɪ ɢʀᴜᴘ ɪɴɪ.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀᴜᴛᴏʀᴇᴀᴄᴛꜱᴛᴄ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀᴜᴛᴏʀᴇᴀᴄᴛꜱᴛᴄ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSettings(ctx.jid).autoreactstc === true
    const btn = new ButtonV2(ctx.sock)

    btn.setMedia({ headerType: 1 })
    btn.setTitle('𝗘𝗟𝗬𝗡𝗡 𝗔𝗜')
    btn.setSubtitle('𝗔𝗨𝗧𝗢 𝗥𝗘𝗔𝗖𝗧 𝗦𝗧𝗜𝗖𝗞𝗘𝗥')
    btn.setBody(`💟 *ᴀᴜᴛᴏ ʀᴇᴀᴄᴛ ꜱᴛɪᴄᴋᴇʀ*\nꜱᴛᴀᴛᴜꜱ: *${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}*`)
    btn.setFooter(
      enabled
        ? 'ꜱᴇᴛɪᴀᴘ ꜱᴛɪᴄᴋᴇʀ ʙᴀʀᴜ ᴅɪ ɢʀᴜᴘ ɪɴɪ ᴀᴋᴀɴ ᴅɪʙᴇʀɪ ʀᴇᴀᴄᴛ ❤️ ᴏʟᴇʜ ʙᴏᴛ. ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴜɴᴛᴜᴋ ᴍᴇᴍᴀᴛɪᴋᴀɴ.'
        : 'ʙᴏᴛ ᴛɪᴅᴀᴋ ᴀᴋᴀɴ ᴍᴇᴍʙᴇʀɪ ʀᴇᴀᴄᴛ ᴏᴛᴏᴍᴀᴛɪꜱ ᴘᴀᴅᴀ ꜱᴛɪᴄᴋᴇʀ. ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴀᴋᴛɪꜰᴋᴀɴ.'
    )
    btn.addPayload({
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2
      }
    })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}autoreactstc ${enabled ? 'off' : 'on'}`
    )

    await btn.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  messageTypes: ['stickerMessage'],
  isGroup: true,
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗿𝗲𝗮𝗰𝘁 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀 𝘀𝘁𝗶𝗰𝗸𝗲𝗿 𝗽𝗲𝗿 𝗴𝗿𝘂𝗽',

  async run(ctx: PluginCtx) {
    if (ctx.messageType !== 'stickerMessage') return
    if ((ctx.msg as any)?.key?.fromMe) return
    if (!isGroupSettingEnabled(ctx.jid, 'autoreactstc', false)) return
    if (getGroupSecurity(ctx.jid).antiSticker) return

    // Jangan await network call di queue chat. React dijadwalkan singkat dan
    // state dibaca ulang saat timer berjalan, sehingga tombol OFF dapat
    // membatalkan reaction yang sudah antre tetapi belum terkirim.
    scheduleStickerReact(ctx)
  }
}

export default [command, listener]
