//---------------------[ PLUGIN: GAME / SUIT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { createSession, getSession, setGroupMessage, expireSession } from '../../database/suit.js'
import { createHmac, randomUUID } from 'crypto'

function toBoldSans(value: string): string {
  return [...String(value)].map(char => {
    const code = char.codePointAt(0) || 0
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D5D4 + code - 65)
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D5EE + code - 97)
    return char
  }).join('')
}

function compactJid(jid: string): string {
  const value = String(jid || '')
  if (value.endsWith('@s.whatsapp.net')) return `u${value.slice(0, -15)}`
  if (value.endsWith('@g.us')) return `g${value.slice(0, -5)}`
  if (value.endsWith('@lid')) return `l${value.slice(0, -4)}`
  return `x${Buffer.from(value).toString('base64url')}`
}

function encodePayload(ctx: PluginCtx, value: Record<string, any>): string {
  const packed = {
    i: String(value.id || ''),
    a: compactJid(value.challenger),
    b: compactJid(value.target),
    g: compactJid(value.groupJid),
    t: Number(value.createdAt || 0).toString(36)
  }
  const raw = JSON.stringify(packed)
  const key = `${ctx.config.botName}|${(ctx.config.ownerNumber || []).join(',')}`
  const sig = createHmac('sha256', key).update(raw).digest('base64url').slice(0, 12)
  return `${Buffer.from(raw).toString('base64url')}.${sig}`
}

async function editStatus(sock: any, jid: string, key: any, text: string, mentions: string[] = []) {
  if (key) {
    try {
      await sock.sendMessage(jid, { text, mentions, edit: key })
      return
    } catch {}
  }
  try { await sock.sendMessage(jid, { text, mentions }) } catch {}
}

const plugin: PluginDef = {
  command: 'suit',
  aliases: ['suitpvp'],
  description: '𝘁𝗮𝗻𝘁𝗮𝗻𝗴 𝗺𝗲𝗺𝗯𝗲𝗿 𝗯𝗲𝗿𝗺𝗮𝗶𝗻 𝗯𝗮𝘁𝘂 𝗴𝘂𝗻𝘁𝗶𝗻𝗴 𝗸𝗲𝗿𝘁𝗮𝘀',
  emoji: '✊',
  category: 'game',
  isGroup: true,
  cooldown: 5_000,

  async run(ctx) {
    const { sock, jid, sender, msg, prefix } = ctx
    const challenger = await ctx.normalizeLid(sender)
    const targetRaw = await ctx.getTargetJid()
    if (!targetRaw) return ctx.reply(sock, jid, `> ⬣ ᴛᴀɢ ᴛᴀʀɢᴇᴛ. ᴄᴏɴᴛᴏʜ: \`${prefix}suit @member\``, msg)
    const target = await ctx.normalizeLid(targetRaw)
    if (challenger === target) return ctx.reply(sock, jid, '> ⬣ ᴋᴀᴍᴜ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴍᴇɴᴀɴᴛᴀɴɢ ᴅɪʀɪ ꜱᴇɴᴅɪʀɪ.', msg)

    const metadata = ctx.groupMetadata || await sock.groupMetadata(jid)
    const participants = metadata.participants || []
    const targetParticipant = await ctx.findGroupParticipant(participants, target)
    if (!targetParticipant) return ctx.reply(sock, jid, '> ⬣ ᴛᴀʀɢᴇᴛ ꜱᴜᴅᴀʜ ᴛɪᴅᴀᴋ ʙᴇʀᴀᴅᴀ ᴅɪ ɢʀᴜᴘ ɪɴɪ.', msg)

    const createdAt = Date.now()
    const id = `ꜱ-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`
    const expiresAt = createdAt + 2 * 60 * 1000
    const session = createSession({ id, challenger, target, groupJid: jid, createdAt, expiresAt })
    if (!session) return ctx.reply(sock, jid, '> ⬣ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ ᴘᴇᴍᴀɪɴ ᴍᴀꜱɪʜ ᴘᴜɴʏᴀ ꜱᴇꜱɪ ꜱᴜɪᴛ ᴀᴋᴛɪꜰ.', msg)

    const statusText = `*✊ ${toBoldSans('SUIT PVP')}*\n@${target.split('@')[0]} ᴅɪᴛᴀɴᴛᴀɴɢ @${challenger.split('@')[0]}.\nꜱᴛᴀᴛᴜꜱ: *ᴍᴇɴᴜɴɢɢᴜ ʀᴇꜱᴘᴏɴꜱ* · 2 ᴍᴇɴɪᴛ\n> ɪᴅ ${id}`

    let statusMessage: any
    try {
      statusMessage = await sock.sendMessage(jid, {
        text: statusText,
        mentions: [challenger, target]
      }, { quoted: msg })
      setGroupMessage(id, statusMessage.key)
    } catch (error) {
      expireSession(id)
      throw error
    }

    const payload = { id, challenger, target, groupJid: jid, createdAt }
    const token = encodePayload(ctx, payload)
    const button = new Button(sock)
    button
      .setTitle('✊ 𝗥𝗘𝗦𝗣𝗢𝗡𝗦 𝗦𝗨𝗜𝗧')
      .setBody(`ᴋʜᴜꜱᴜꜱ @${target.split('@')[0]}. ᴘɪʟɪʜ ᴛᴇʀɪᴍᴀ ᴀᴛᴀᴜ ᴛᴏʟᴀᴋ.`)
      .setFooter(id)
      .setContextInfo({ mentionedJid: [target] })
      .addReply('✅ 𝗧𝗲𝗿𝗶𝗺𝗮', `${prefix}suitrespon terima ${token}`)
      .addReply('❌ 𝗧𝗼𝗹𝗮𝗸', `${prefix}suitrespon tolak ${token}`)

    try {
      await button.send(jid, { quoted: statusMessage })
    } catch (error) {
      const expired = expireSession(id)
      await editStatus(sock, jid, expired?.groupMessageKey, `> ❌ suit \`${id}\` dibatalkan karena tombol gagal dikirim.`)
      throw error
    }

    setTimeout(async () => {
      const current = getSession(id)
      if (!current || current.status !== 'pending') return
      const expired = expireSession(id)
      await editStatus(sock, jid, expired?.groupMessageKey, `> ⏳ suit \`${id}\` kedaluwarsa karena tidak direspons.`)
    }, 2 * 60 * 1000 + 1000)
  }
}

export default plugin
