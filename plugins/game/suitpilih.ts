//---------------------[ PLUGIN: GAME / SUITPILIH ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { choose, finishSession, getSession } from '../../database/suit.js'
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
    if (!value.id || !value.challenger || !value.target || !value.groupJid || !value.role || !Number.isFinite(value.createdAt)) return null
    return value
  } catch { return null }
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

async function editStatus(sock: any, jid: string, key: any, text: string, mentions: string[] = []) {
  if (key) {
    try {
      await sock.sendMessage(jid, { text, mentions, edit: key })
      return
    } catch {}
  }
  try { await sock.sendMessage(jid, { text, mentions }) } catch {}
}

const ICON: Record<string, string> = { batu: '🪨', gunting: '✂️', kertas: '📄' }
function winnerOf(a: string, b: string): 0 | 1 | 2 {
  if (a === b) return 0
  return (a === 'batu' && b === 'gunting') || (a === 'gunting' && b === 'kertas') || (a === 'kertas' && b === 'batu') ? 1 : 2
}

const plugin: PluginDef = {
  command: 'suitpilih',
  aliases: ['suitchoice'],
  description: '𝗺𝗲𝗺𝗽𝗿𝗼𝘀𝗲𝘀 𝗽𝗶𝗹𝗶𝗵𝗮𝗻 𝗯𝗮𝘁𝘂 𝗴𝘂𝗻𝘁𝗶𝗻𝗴 𝗸𝗲𝗿𝘁𝗮𝘀',
  emoji: '✊',
  category: 'game',
  hidden: true,
  isPrivate: true,

  async run(ctx) {
    const choice = String(ctx.args[0] || '').toLowerCase()
    const payload = decodePayload(ctx, String(ctx.args[1] || ''))
    if (!payload || !ICON[choice]) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴘɪʟɪʜᴀɴ ꜱᴜɪᴛ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', ctx.msg)

    const sessionBefore = getSession(payload.id)
    if (
      !sessionBefore ||
      sessionBefore.status !== 'choosing' ||
      sessionBefore.challenger !== payload.challenger ||
      sessionBefore.target !== payload.target ||
      sessionBefore.groupJid !== payload.groupJid
    ) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴇꜱɪ ꜱᴜɪᴛ ꜱᴜᴅᴀʜ ʙᴇʀᴀᴋʜɪʀ ᴀᴛᴀᴜ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', ctx.msg)
    }

    const player = payload.role === 'c' ? sessionBefore.challenger : sessionBefore.target
    const actorAliases = await getActorAliases(ctx)
    const playerAliases = await ctx.resolveJidAliases(player)
    if (!playerAliases.some((jid: string) => actorAliases.has(jid))) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛᴏᴍʙᴏʟ ᴘɪʟɪʜᴀɴ ɪɴɪ ʙᴜᴋᴀɴ ᴍɪʟɪᴋᴍᴜ.', ctx.msg)
    }

    const result = choose(payload.id, player, choice)
    if (!result.ok) {
      if (result.reason === 'already') {
        try { await ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }) } catch {}
        return
      }
      return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴇꜱɪ ꜱᴜɪᴛ ꜱᴜᴅᴀʜ ʙᴇʀᴀᴋʜɪʀ ᴀᴛᴀᴜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ.', ctx.msg)
    }

    const ownChoiceKey = result.session?.choiceMessageKeys?.[player]
    await editStatus(
      ctx.sock,
      player,
      ownChoiceKey,
      `*✊ PILIHAN TERSIMPAN*\nPilihanmu: ${ICON[choice]} *${choice}*\nStatus: ${result.complete ? '*memproses hasil*' : '*menunggu lawan*'}\n> Suit ${payload.id}`
    )
    if (!result.complete) return

    const session = result.session
    const first = session.choices[session.challenger]
    const second = session.choices[session.target]
    const outcome = winnerOf(first, second)
    let winner: string | null = null
    if (outcome === 1) winner = session.challenger
    if (outcome === 2) winner = session.target

    // Status diselesaikan lebih dulu supaya klik ganda tidak dapat memproses
    // reward atau hasil untuk kedua kalinya.
    const finished = finishSession(session.id, { winner, challengerChoice: first, targetChoice: second })
    if (!finished) return

    if (winner) {
      try {
        await ctx.addGold(winner, 75)
        await ctx.addExp(winner, 25)
      } catch {}
    }

    const resultText = winner
      ? `*✊ SUIT SELESAI*\n@${session.challenger.split('@')[0]} ${ICON[first]} vs ${ICON[second]} @${session.target.split('@')[0]}\n🏆 Pemenang: @${winner.split('@')[0]}\n> +25 EXP · +75 Gold · ${session.id}`
      : `*✊ SUIT SERI*\n@${session.challenger.split('@')[0]} ${ICON[first]} vs ${ICON[second]} @${session.target.split('@')[0]}\nHasil: *seri*\n> Mulai \`${ctx.prefix}suit @member\` untuk bermain lagi.`

    await editStatus(
      ctx.sock,
      session.groupJid,
      finished.groupMessageKey,
      resultText,
      [session.challenger, session.target, ...(winner ? [winner] : [])]
    )

    for (const currentPlayer of [session.challenger, session.target]) {
      const key = finished.choiceMessageKeys?.[currentPlayer]
      const status = !winner ? '🤝 Hasil seri.' : winner === currentPlayer ? '🏆 Kamu menang! +25 EXP, +75 Gold.' : '💥 Kamu kalah.'
      const own = session.choices[currentPlayer]
      const opponent = currentPlayer === session.challenger ? session.target : session.challenger
      const opponentChoice = session.choices[opponent]
      await editStatus(
        ctx.sock,
        currentPlayer,
        key,
        `*✊ SUIT SELESAI*\n${ICON[own]} *${own}* vs ${ICON[opponentChoice]} *${opponentChoice}*\n${status}\n> ${session.id}`
      )
    }
  }
}

export default plugin
