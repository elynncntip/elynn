//---------------------[ PLUGIN: GROUP / ANTIBUG ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g
const BIDI_RE = /[\u202A-\u202E\u2066-\u2069]/g

function unwrap(message: any) {
  let value = message
  let depth = 0
  while (value && depth < 12) {
    if (value.ephemeralMessage?.message) value = value.ephemeralMessage.message
    else if (value.viewOnceMessage?.message) value = value.viewOnceMessage.message
    else if (value.viewOnceMessageV2?.message) value = value.viewOnceMessageV2.message
    else if (value.viewOnceMessageV2Extension?.message) value = value.viewOnceMessageV2Extension.message
    else if (value.documentWithCaptionMessage?.message) value = value.documentWithCaptionMessage.message
    else break
    depth++
  }
  return { value, depth }
}

function collectText(value: any, depth = 0, out: string[] = []) {
  if (depth > 8 || value == null) return out
  if (typeof value === 'string') {
    out.push(value)
    return out
  }
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) return out
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 500)) collectText(item, depth + 1, out)
    return out
  }
  if (typeof value === 'object') {
    for (const child of Object.values(value)) collectText(child, depth + 1, out)
  }
  return out
}

function maxRepeatedRun(text: string) {
  let max = 0
  let current = 0
  let previous = ''
  for (const char of text) {
    if (char === previous) current++
    else { previous = char; current = 1 }
    if (current > max) max = current
  }
  return max
}

function repeatedChunk(text: string) {
  const compact = text.replace(/\s+/g, ' ').trim()
  for (const size of [2, 3, 4, 8, 16, 32]) {
    if (compact.length < size * 80) continue
    const chunk = compact.slice(0, size)
    if (chunk && compact.startsWith(chunk.repeat(Math.floor(compact.length / size)).slice(0, compact.length))) return true
  }
  const words = compact.split(' ')
  if (words.length > 600) {
    const counts = new Map<string, number>()
    for (const word of words) counts.set(word, (counts.get(word) || 0) + 1)
    if ([...counts.values()].some(count => count > 500)) return true
  }
  return false
}

function analyze(message: any) {
  const reasons: string[] = []
  let serialized = ''
  try { serialized = JSON.stringify(message) } catch { reasons.push('struktur pesan tidak dapat diserialisasi') }
  const { depth } = unwrap(message)
  const texts = collectText(message)
  const text = texts.join('\n')
  const zeroWidth = (text.match(ZERO_WIDTH_RE) || []).length
  const controls = (text.match(CONTROL_RE) || []).length
  const bidi = (text.match(BIDI_RE) || []).length
  const run = maxRepeatedRun(text)
  const mentionMatches = serialized.match(/@(?:s\.whatsapp\.net|lid|g\.us)/g) || []
  const nativeButtons = serialized.match(/buttonParamsJson/g) || []

  if (serialized.length > 256_000) reasons.push(`payload sangat besar (${serialized.length} byte)`)
  if (text.length > 60_000) reasons.push(`teks ekstrem (${text.length} karakter)`)
  if (run > 2_000) reasons.push(`repetisi satu karakter ${run} kali`)
  if (repeatedChunk(text)) reasons.push('pola karakter/kata berulang ekstrem')
  if (zeroWidth > 800) reasons.push(`karakter zero-width berlebihan (${zeroWidth})`)
  if (bidi > 80) reasons.push(`kontrol arah teks berlebihan (${bidi})`)
  if (controls > 500) reasons.push(`karakter kontrol berlebihan (${controls})`)
  if (text.length > 1_000 && (zeroWidth + controls) / text.length > 0.35) reasons.push('rasio karakter tak terlihat/kontrol tidak wajar')
  if (mentionMatches.length > 150) reasons.push(`struktur mention ekstrem (${mentionMatches.length})`)
  if (nativeButtons.length > 100) reasons.push(`struktur native-flow berlebihan (${nativeButtons.length})`)
  if (depth >= 8) reasons.push(`wrapper pesan terlalu dalam (${depth})`)
  if (/"(?:__proto__|prototype|constructor)"\s*:/i.test(serialized)) reasons.push('key parser sensitif terdeteksi')

  return { dangerous: reasons.length > 0, reasons, size: serialized.length, textLength: text.length }
}

const command: PluginDef = {
  command: 'antibug',
  aliases: ['anticrash', 'antiexploit', 'antibugon', 'antibugoff'],
  description: '𝗱𝗲𝘁𝗲𝗸𝘀𝗶 𝗽𝗮𝘆𝗹𝗼𝗮𝗱 𝗱𝗲𝘀𝘁𝗿𝘂𝗸𝘁𝗶𝗳 𝗱𝗮𝗻 𝗽𝗲𝘀𝗮𝗻 𝗰𝗿𝗮𝘀𝗵',
  emoji: '☣️',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antibugon' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antibugoff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiBug', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ʙᴜɢ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪʙᴜɢ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪʙᴜɢ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiBug
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`☣️ *ᴀɴᴛɪ ʙᴜɢ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ᴍᴇɴᴅᴇᴛᴇᴋꜱɪ ᴘᴀʏʟᴏᴀᴅ ᴀᴛᴀᴜ ᴛᴇᴋꜱ ᴇᴋꜱᴛʀᴇᴍ, ʀᴇᴘᴇᴛɪꜱɪ ʙᴇʀʟᴇʙɪʜᴀɴ, ᴋᴀʀᴀᴋᴛᴇʀ ᴋᴏɴᴛʀᴏʟ, ᴢᴇʀᴏ-ᴡɪᴅᴛʜ, ᴍᴇɴᴛɪᴏɴ ᴍᴀʟꜰᴏʀᴍᴇᴅ, ɴᴀᴛɪᴠᴇ-ꜰʟᴏᴡ ᴛᴀᴋ ᴡᴀᴊᴀʀ, ᴡʀᴀᴘᴘᴇʀ ᴛᴇʀʟᴀʟᴜ ᴅᴀʟᴀᴍ, ᴅᴀɴ ᴋᴇʏ ᴘᴀʀꜱᴇʀ ꜱᴇɴꜱɪᴛɪꜰ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antibug${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiBug',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶 𝗽𝗮𝘆𝗹𝗼𝗮𝗱 𝗱𝗲𝘀𝘁𝗿𝘂𝗸𝘁𝗶𝗳',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled || ctx.isOwnerMsg) return
    const result = analyze(ctx.msg?.message)
    if (!result.dangerous) return

    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    const participants = ctx.groupParticipants || []
    const actionJid = await ctx.getGroupParticipantActionJid(participants, sender)
    let kicked = false

    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    if (!ctx.isSenderAdmin && actionJid) {
      try {
        await ctx.sock.groupParticipantsUpdate(ctx.jid, [actionJid], 'remove')
        kicked = true
      } catch {}
    }

    const admins = participants.filter((p: any) => p?.admin === 'admin' || p?.admin === 'superadmin')
    const adminMentions = ctx.getParticipantMentionJids(admins).slice(0, 20)
    const mentions = [...new Set([sender, ...adminMentions])]
    await ctx.sock.sendMessage(ctx.jid, {
      text: `☣️ *ᴀɴᴛɪ ʙᴜɢ ᴀʟᴇʀᴛ*\n\nᴘᴇɴɢɪʀɪᴍ: @${sender.split('@')[0]}\nᴛɪɴᴅᴀᴋᴀɴ: ᴘᴇꜱᴀɴ ᴅɪʜᴀᴘᴜꜱ${kicked ? ' + ᴀᴋᴜɴ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ' : ctx.isSenderAdmin ? ' (ᴀᴅᴍɪɴ ᴛɪᴅᴀᴋ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ)' : ''}\nᴜᴋᴜʀᴀɴ: ${result.size} ʙʏᴛᴇ\nᴘᴏʟᴀ: ${result.reasons.join('; ')}\n\nᴀᴅᴍɪɴ ᴅɪᴍɪɴᴛᴀ ᴍᴇɴɪɴᴊᴀᴜ ᴋᴇᴊᴀᴅɪᴀɴ ɪɴɪ.`,
      mentions
    })
  }
}

export default [command, listener]
