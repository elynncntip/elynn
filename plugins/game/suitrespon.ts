//---------------------[ PLUGIN: GAME / SUITRESPON ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { acceptSession, rejectSession, getSession, expireSession, setChoiceMessage } from '../../database/suit.js'
import { createHmac } from 'crypto'

function expandJid(value: string): string {
  const token = String(value || '')
  if (token.startsWith('u')) return `${token.slice(1)}@s.whatsapp.net`
  if (token.startsWith('g')) return `${token.slice(1)}@g.us`
  if (token.startsWith('l')) return `${token.slice(1)}@lid`
  if (token.startsWith('x')) {
    try { return Buffer.from(token.slice(1), 'base64url').toString('utf8') } catch { return '' }
  }
  return ''
}

function compactJid(jid: string): string {
  const value = String(jid || '')
  if (value.endsWith('@s.whatsapp.net')) return `u${value.slice(0, -15)}`
  if (value.endsWith('@g.us')) return `g${value.slice(0, -5)}`
  if (value.endsWith('@lid')) return `l${value.slice(0, -4)}`
  return `x${Buffer.from(value).toString('base64url')}`
}

function decodePayload(ctx: PluginCtx, token: string): any | null {
  try {
    const separator = token.lastIndexOf('.')
    if (separator < 1) return null
    const raw = Buffer.from(token.slice(0, separator), 'base64url').toString('utf8')
    const provided = token.slice(separator + 1)
    const key = `${ctx.config.botName}|${(ctx.config.ownerNumber || []).join(',')}`
    const expected = createHmac('sha256', key).update(raw).digest('base64url').slice(0, 12)
    if (provided !== expected) return null
    const packed = JSON.parse(raw)
    const value = {
      id: String(packed.i || ''),
      challenger: expandJid(packed.a),
      target: expandJid(packed.b),
      groupJid: expandJid(packed.g),
      createdAt: Number.parseInt(String(packed.t || ''), 36),
      role: packed.p === 'c' || packed.p === 't' ? packed.p : ''
    }
    if (!value.id || !value.challenger || !value.target || !value.groupJid || !Number.isFinite(value.createdAt)) return null
    return value
  } catch { return null }
}

function encodePayload(ctx: PluginCtx, value: Record<string, any>): string {
  const packed: Record<string, any> = {
    i: String(value.id || ''),
    a: compactJid(value.challenger),
    b: compactJid(value.target),
    g: compactJid(value.groupJid),
    t: Number(value.createdAt || 0).toString(36)
  }
  if (value.role === 'c' || value.role === 't') packed.p = value.role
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

async function getActorAliases(ctx: PluginCtx): Promise<Set<string>> {
  const sources: any[] = [ctx.sender]
  if (ctx.msg?.key?.fromMe) {
    sources.push(ctx.jid, ctx.sock?.user, ctx.sock?.authState?.creds?.me, ctx.sock?.authState?.creds?.account)
  }
  const aliases = new Set<string>()
  for (const source of sources) {
    if (!source) continue
    for (const jid of await ctx.resolveJidAliases(source)) aliases.add(jid)
  }
  return aliases
}

async function denyQuietly(ctx: PluginCtx) {
  try { await ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }) } catch {}
  if (!ctx.isGroup(ctx.jid)) await ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛᴏᴍʙᴏʟ ꜱᴜɪᴛ ɪɴɪ ʙᴜᴋᴀɴ ᴜɴᴛᴜᴋ ᴋᴀᴍᴜ.', ctx.msg)
}

const plugin: PluginDef = {
  command: 'suitrespon',
  aliases: ['suitresponse'],
  description: '𝗺𝗲𝗺𝗽𝗿𝗼𝘀𝗲𝘀 𝘁𝗼𝗺𝗯𝗼𝗹 𝘁𝗲𝗿𝗶𝗺𝗮 𝗮𝘁𝗮𝘂 𝘁𝗼𝗹𝗮𝗸 𝘀𝘂𝗶𝘁',
  emoji: '🎮',
  category: 'game',
  hidden: true,

  async run(ctx) {
    const action = String(ctx.args[0] || '').toLowerCase()
    const token = String(ctx.args[1] || '')
    const payload = decodePayload(ctx, token)
    if (!payload || !['terima', 'tolak'].includes(action)) return denyQuietly(ctx)

    const actorAliases = await getActorAliases(ctx)
    const targetAliases = await ctx.resolveJidAliases(payload.target)
    if (!targetAliases.some((jid: string) => actorAliases.has(jid))) return denyQuietly(ctx)
    if (ctx.jid !== payload.groupJid) return denyQuietly(ctx)

    const session = getSession(payload.id)
    if (!session || session.target !== payload.target || session.challenger !== payload.challenger || session.groupJid !== payload.groupJid) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴇꜱɪ ꜱᴜɪᴛ ꜱᴜᴅᴀʜ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', ctx.msg)
    }
    if (session.status !== 'pending') {
      try { await ctx.sock.sendMessage(ctx.jid, { react: { text: '⚠️', key: ctx.msg.key } }) } catch {}
      return
    }

    const metadata = await ctx.sock.groupMetadata(payload.groupJid)
    const targetStillHere = await ctx.findGroupParticipant(metadata.participants || [], session.target)
    if (!targetStillHere) {
      const expired = expireSession(payload.id)
      await editStatus(ctx.sock, payload.groupJid, expired?.groupMessageKey, '> ⬣ suit dibatalkan: target sudah keluar dari grup.')
      return
    }

    if (action === 'tolak') {
      const rejected = rejectSession(payload.id, session.target)
      await editStatus(
        ctx.sock,
        payload.groupJid,
        rejected?.groupMessageKey,
        `> ❌ @${session.target.split('@')[0]} menolak tantangan suit.`,
        [session.target]
      )
      return
    }

    const accepted = acceptSession(payload.id, session.target)
    if (!accepted) return
    await editStatus(
      ctx.sock,
      payload.groupJid,
      accepted.groupMessageKey,
      `*✊ SUIT DIPROSES*\n@${accepted.challenger.split('@')[0]} vs @${accepted.target.split('@')[0]}\nStatus: *menunggu pilihan kedua pemain*\n> Cek private chat bot · ${accepted.id}`,
      [accepted.challenger, accepted.target]
    )

    const sendChoice = async (player: string, opponent: string, role: 'c' | 't') => {
      const status = await ctx.sock.sendMessage(player, {
        text: `*✊ ᴘɪʟɪʜ ꜱᴇɴᴊᴀᴛᴀ*\nʟᴀᴡᴀɴ: @${opponent.split('@')[0]}\nꜱᴛᴀᴛᴜꜱ: *ʙᴇʟᴜᴍ ᴍᴇᴍɪʟɪʜ*\n> ꜱᴜɪᴛ ${accepted.id}`,
        mentions: [opponent]
      })
      setChoiceMessage(accepted.id, player, status.key)

      const choiceToken = encodePayload(ctx, {
        id: accepted.id,
        challenger: accepted.challenger,
        target: accepted.target,
        groupJid: accepted.groupJid,
        createdAt: accepted.createdAt,
        role
      })

      const btn = new Button(ctx.sock)
      btn
        .setTitle('✊ 𝗣𝗜𝗟𝗜𝗛 𝗦𝗘𝗡𝗝𝗔𝗧𝗔')
        .setBody('ᴘɪʟɪʜ ꜱᴀᴛᴜ. ᴘɪʟɪʜᴀɴ ᴅɪʀᴀʜᴀꜱɪᴀᴋᴀɴ ꜱᴀᴍᴘᴀɪ ᴋᴇᴅᴜᴀɴʏᴀ ꜱᴇʟᴇꜱᴀɪ.')
        .setFooter(accepted.id)
        .addReply('🪨 𝗕𝗮𝘁𝘂', `${ctx.prefix}suitpilih batu ${choiceToken}`)
        .addReply('✂️ 𝗚𝘂𝗻𝘁𝗶𝗻𝗴', `${ctx.prefix}suitpilih gunting ${choiceToken}`)
        .addReply('📄 𝗞𝗲𝗿𝘁𝗮𝘀', `${ctx.prefix}suitpilih kertas ${choiceToken}`)
      await btn.send(player, { quoted: status })
    }

    try {
      await sendChoice(accepted.challenger, accepted.target, 'c')
      await sendChoice(accepted.target, accepted.challenger, 't')
    } catch {
      const expired = expireSession(accepted.id)
      await editStatus(ctx.sock, payload.groupJid, expired?.groupMessageKey, '> ⬣ suit dibatalkan: bot gagal mengirim pilihan ke private chat.')
      for (const player of [expired?.challenger, expired?.target].filter(Boolean) as string[]) {
        await editStatus(ctx.sock, player, expired?.choiceMessageKeys?.[player], `> ❌ suit \`${accepted.id}\` dibatalkan.`)
      }
      return
    }

    setTimeout(async () => {
      const current = getSession(accepted.id)
      if (!current || current.status !== 'choosing') return
      const expired = expireSession(accepted.id)
      await editStatus(ctx.sock, expired?.groupJid, expired?.groupMessageKey, `> ⏳ suit \`${expired?.id}\` berakhir karena pilihan tidak lengkap.`)
      for (const player of [expired?.challenger, expired?.target].filter(Boolean) as string[]) {
        await editStatus(ctx.sock, player, expired?.choiceMessageKeys?.[player], `> ⏳ suit \`${expired?.id}\` berakhir karena pilihan tidak lengkap.`)
      }
    }, 3 * 60 * 1000 + 1000)
  }
}

export default plugin
