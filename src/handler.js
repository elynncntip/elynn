//---------------------[ SRC: HANDLER ] -----------------------\\

import {
  config,
  isGroup,
  isAdmin,
  isBotAdmin,
  sameJid,
  getJidCandidates,
  getBotJidCandidates,
  isParticipantAdmin,
  normalizePhoneNumber
} from '../settings/settings.js'

const JID_ALIAS_CACHE_TTL = 10 * 60 * 1000
const jidAliasCache = new Map()

export async function reply(sock, jid, text, quoted = null, opts = {}) {
  const { sendOptions = {}, ...contentOptions } = opts || {}
  const options = { ...(quoted ? { quoted } : {}), ...sendOptions }
  return sock.sendMessage(jid, { text, ...contentOptions }, options)
}

export async function sendImage(sock, jid, source, caption = '', quoted = null) {
  const isUrl = typeof source === 'string' && source.startsWith('http')
  const content = isUrl
    ? { image: { url: source }, caption }
    : { image: source, caption }
  const options = quoted ? { quoted } : {}
  return sock.sendMessage(jid, content, options)
}

export async function sendVideo(sock, jid, source, caption = '', quoted = null) {
  const isUrl = typeof source === 'string' && source.startsWith('http')
  const content = isUrl
    ? { video: { url: source }, caption }
    : { video: source, caption }
  const options = quoted ? { quoted } : {}
  return sock.sendMessage(jid, content, options)
}

export async function sendAudio(sock, jid, source, ptt = false) {
  const isUrl = typeof source === 'string' && source.startsWith('http')
  const content = isUrl
    ? { audio: { url: source }, ptt, mimetype: 'audio/mp4' }
    : { audio: source, ptt, mimetype: 'audio/mp4' }
  return sock.sendMessage(jid, content)
}

export async function react(sock, msg, emoji) {
  return sock.sendMessage(msg.key.remoteJid, {
    react: { text: emoji, key: msg.key }
  })
}

export async function typing(sock, jid, duration = 2000) {
  await sock.sendPresenceUpdate('composing', jid)
  await new Promise(r => setTimeout(r, duration))
  await sock.sendPresenceUpdate('paused', jid)
}

export async function markRead(sock, msg) {
  await sock.readMessages([msg.key])
}

function parseNativeFlowResponse(m) {
  const paramsJson = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (!paramsJson) return ''
  try {
    const parsed = JSON.parse(paramsJson)
    return parsed.id || parsed.button_id || parsed.selected_id || parsed.row_id || ''
  } catch {
    return ''
  }
}

export function unwrapMessageContent(message) {
  let current = message || null
  let guard = 0

  while (current && guard++ < 8) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message
    else if (current.viewOnceMessageV2Extension?.message) current = current.viewOnceMessageV2Extension.message
    else if (current.documentWithCaptionMessage?.message) current = current.documentWithCaptionMessage.message
    else break
  }

  return current
}

export function getMessageText(msg) {
  const m = unwrapMessageContent(msg?.message)
  if (!m) return ''

  // ID tombol harus didahulukan dari teks tampilannya. Jika display text
  // dibaca lebih dulu, klik tombol hanya terlihat sebagai pesan "Terima"
  // dan tidak pernah masuk kembali ke alur command.
  return (
    parseNativeFlowResponse(m) ||
    m.templateButtonReplyMessage?.selectedId ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    m.templateButtonReplyMessage?.selectedDisplayText ||
    m.buttonsResponseMessage?.selectedDisplayText ||
    m.listResponseMessage?.title ||
    ''
  )
}

export function getSender(msg) {
  return (
    msg?.key?.participantAlt ||
    msg?.key?.participantPn ||
    msg?.key?.participant ||
    msg?.key?.remoteJidAlt ||
    msg?.key?.remoteJidPn ||
    msg?.key?.remoteJid ||
    msg?.participantAlt ||
    msg?.participantPn ||
    msg?.participant ||
    null
  )
}

function getCachedAliases(jid) {
  const cached = jidAliasCache.get(jid)
  if (!cached) return null
  if (Date.now() - cached.time > JID_ALIAS_CACHE_TTL) {
    jidAliasCache.delete(jid)
    return null
  }
  return cached.aliases
}

function cacheAliases(aliases) {
  const unique = [...new Set(getJidCandidates(aliases))]
  if (!unique.length) return unique
  const entry = { aliases: unique, time: Date.now() }
  for (const jid of unique) jidAliasCache.set(jid, entry)
  return unique
}

export async function normalizeLid(sock, jid) {
  const normalized = getJidCandidates(jid)[0] || jid
  if (!normalized || !normalized.endsWith('@lid')) return normalized

  const cached = getCachedAliases(normalized)
  const cachedPn = cached?.find(value => value.endsWith('@s.whatsapp.net'))
  if (cachedPn) return cachedPn

  try {
    const pn = await sock?.signalRepository?.lidMapping?.getPNForLID(normalized)
    if (pn) {
      cacheAliases([normalized, pn])
      return getJidCandidates(pn)[0] || pn
    }
  } catch (err) {
    console.error('[LID NORMALIZE ERROR]', err?.message || err)
  }
  return normalized
}

export async function normalizeJidList(sock, jids = []) {
  return Promise.all(jids.map(j => normalizeLid(sock, j)))
}

export function getMessageIdentityCandidates(msg, fallback = null) {
  return getJidCandidates([
    fallback,
    msg?.key?.participant,
    msg?.key?.participantAlt,
    msg?.key?.participantPn,
    msg?.key?.remoteJidAlt,
    msg?.key?.remoteJidPn,
    msg?.participant,
    msg?.participantAlt,
    msg?.participantPn
  ])
}

export async function resolveJidAliases(sock, value) {
  const initial = getJidCandidates(value)
  const result = new Set(initial)

  for (const jid of initial) {
    const cached = getCachedAliases(jid)
    if (cached) {
      for (const alias of cached) result.add(alias)
      continue
    }

    try {
      if (jid.endsWith('@lid')) {
        const pn = await sock?.signalRepository?.lidMapping?.getPNForLID(jid)
        if (pn) {
          const aliases = cacheAliases([jid, pn])
          aliases.forEach(alias => result.add(alias))
        }
      } else if (jid.endsWith('@s.whatsapp.net')) {
        const lid = await sock?.signalRepository?.lidMapping?.getLIDForPN(jid)
        if (lid) {
          const aliases = cacheAliases([jid, lid])
          aliases.forEach(alias => result.add(alias))
        }
      }
    } catch {
      // Mapping tidak selalu tersedia; field participant.phoneNumber/participantAlt tetap dipakai.
    }
  }

  return [...result]
}

export async function resolveSenderPn(sock, msg) {
  const candidates = getMessageIdentityCandidates(msg, getSender(msg))
  const directPn = candidates.find(jid => jid.endsWith('@s.whatsapp.net'))
  if (directPn) return directPn

  const rawSender = candidates[0]
  if (!rawSender) return rawSender
  return normalizeLid(sock, rawSender)
}

export async function isOwner(sock, msg) {
  const sender = await resolveSenderPn(sock, msg)
  if (!sender) return false
  const number = normalizePhoneNumber(sender)
  return config.ownerNumber.map(normalizePhoneNumber).includes(number)
}

export function toRupiah(num) {
  return `Rp ${num.toLocaleString('id-ID')}`
}

export function expBar(current, max, length = 10) {
  const filled = Math.round((current / max) * length)
  return '█'.repeat(filled) + '░'.repeat(length - filled)
}

export function getParticipantMentionJid(participant) {
  const candidates = getJidCandidates([
    participant?.phoneNumber,
    participant?.pn,
    participant?.participantPn,
    participant?.id,
    participant?.lid,
    participant
  ])
  return candidates.find(jid => jid.endsWith('@s.whatsapp.net')) || candidates[0] || null
}

export function getParticipantMentionJids(participants = []) {
  return [...new Set(
    participants
      .map(getParticipantMentionJid)
      .filter(jid => typeof jid === 'string' && jid.length > 0)
  )]
}

export async function findGroupParticipant(sock, participants, target) {
  if (!Array.isArray(participants) || !participants.length || !target) return null

  const directTargets = getJidCandidates(target)
  const direct = participants.find(participant => sameJid(participant, directTargets))
  if (direct) return direct

  const targetAliases = await resolveJidAliases(sock, directTargets)
  const byTargetAlias = participants.find(participant => sameJid(participant, targetAliases))
  if (byTargetAlias) return byTargetAlias

  for (const participant of participants) {
    const participantAliases = await resolveJidAliases(sock, participant)
    if (sameJid(participantAliases, targetAliases)) return participant
  }

  return null
}

export async function isGroupParticipantAdmin(sock, participants, target) {
  const participant = await findGroupParticipant(sock, participants, target)
  return !!participant && isParticipantAdmin(participant)
}

export async function getGroupParticipantActionJid(sock, participants, target) {
  const participant = await findGroupParticipant(sock, participants, target)
  if (participant) {
    return getJidCandidates([
      participant.id,
      participant.lid,
      participant.phoneNumber,
      participant.pn
    ])[0] || null
  }
  return getJidCandidates(target)[0] || null
}

export async function getGroupAdminInfo(sock, jid, sender, msg = null) {
  if (!isGroup(jid)) return null
  try {
    const metadata = await sock.groupMetadata(jid)
    const participants = metadata.participants || []

    const senderCandidates = getMessageIdentityCandidates(msg, sender)
    const botCandidates = getBotJidCandidates(sock)

    let senderAdmin = isAdmin(participants, senderCandidates)
    let botAdmin = isBotAdmin(participants, sock)

    if (!senderAdmin) {
      senderAdmin = await isGroupParticipantAdmin(sock, participants, senderCandidates)
    }
    if (!botAdmin) {
      botAdmin = await isGroupParticipantAdmin(sock, participants, botCandidates)
    }

    return {
      metadata,
      participants,
      isSenderAdmin: senderAdmin,
      isBotAdmin: botAdmin,
      senderAliases: await resolveJidAliases(sock, senderCandidates),
      botAliases: await resolveJidAliases(sock, botCandidates)
    }
  } catch (err) {
    console.error('[GROUP ADMIN INFO ERROR]', err?.message || err)
    return null
  }
}

function collectContextInfo(message) {
  const unwrapped = unwrapMessageContent(message)
  if (!unwrapped || typeof unwrapped !== 'object') return []

  const contexts = []
  for (const value of Object.values(unwrapped)) {
    if (value?.contextInfo) contexts.push(value.contextInfo)
  }
  return contexts
}

export async function getTargetJid(sock, msg) {
  const allCtx = collectContextInfo(msg?.message)
  const mentioned = allCtx.flatMap(ctx => ctx?.mentionedJid || [])
  if (mentioned.length > 0) return normalizeLid(sock, mentioned[0])

  const quotedParticipant = allCtx
    .map(ctx => ctx?.participantAlt || ctx?.participantPn || ctx?.participant)
    .find(Boolean)
  if (quotedParticipant) return normalizeLid(sock, quotedParticipant)

  return null
}
