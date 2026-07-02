//---------------------[ DATABASE: MENFESS ] -----------------------\\

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync
} from 'fs'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/menfess.json`

const EMPTY_PRIVATE_SETTINGS = () => ({
  enabled: true,
  banned: []
})

const EMPTY_DB = () => ({
  version: 2,
  counter: 0,
  groups: {},
  privateMessages: [],
  privateSettings: EMPTY_PRIVATE_SETTINGS(),
  privateStats: {
    totalSent: 0,
    dailyCounts: {},
    senderCounts: {}
  }
})

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
}

function normalizeId(id) {
  return String(id || '').trim().replace(/^#/, '').toUpperCase()
}

function makeGroupState() {
  return {
    enabled: true,
    banned: [],
    totalSent: 0,
    dailyCounts: {},
    senderCounts: {},
    messages: []
  }
}

function sanitizeGroupState(value) {
  const base = makeGroupState()
  const source = value && typeof value === 'object' ? value : {}
  return {
    ...base,
    ...source,
    enabled: source.enabled !== false,
    banned: Array.isArray(source.banned) ? [...new Set(source.banned.filter(Boolean))] : [],
    dailyCounts: source.dailyCounts && typeof source.dailyCounts === 'object' ? source.dailyCounts : {},
    senderCounts: source.senderCounts && typeof source.senderCounts === 'object' ? source.senderCounts : {},
    messages: Array.isArray(source.messages) ? source.messages : []
  }
}

function sanitizePrivateSettings(value) {
  const source = value && typeof value === 'object' ? value : {}
  return {
    enabled: source.enabled !== false,
    banned: Array.isArray(source.banned) ? [...new Set(source.banned.filter(Boolean))] : []
  }
}

function sanitizePrivateStats(value) {
  const source = value && typeof value === 'object' ? value : {}
  return {
    totalSent: Number(source.totalSent || 0),
    dailyCounts: source.dailyCounts && typeof source.dailyCounts === 'object' ? source.dailyCounts : {},
    senderCounts: source.senderCounts && typeof source.senderCounts === 'object' ? source.senderCounts : {}
  }
}

function migrate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_DB()

  if (raw.groups && typeof raw.groups === 'object') {
    const db = {
      ...EMPTY_DB(),
      ...raw,
      version: 2,
      groups: {},
      privateMessages: Array.isArray(raw.privateMessages) ? raw.privateMessages : [],
      privateSettings: sanitizePrivateSettings(raw.privateSettings),
      privateStats: sanitizePrivateStats(raw.privateStats)
    }
    for (const [jid, state] of Object.entries(raw.groups)) {
      db.groups[jid] = sanitizeGroupState(state)
    }
    return db
  }

  // Mendukung bentuk lama: { [groupJid]: { enabled, banned, messages } }
  const db = EMPTY_DB()
  for (const [key, value] of Object.entries(raw)) {
    if (key.endsWith('@g.us')) db.groups[key] = sanitizeGroupState(value)
  }
  return db
}

export function loadMenfessDB() {
  ensureDataDir()
  if (!existsSync(DB_PATH)) {
    const fresh = EMPTY_DB()
    saveMenfessDB(fresh)
    return fresh
  }

  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return migrate(parsed)
  } catch (error) {
    const backupPath = `${DB_PATH}.broken-${Date.now()}`
    try { renameSync(DB_PATH, backupPath) } catch {}
    const fresh = EMPTY_DB()
    saveMenfessDB(fresh)
    console.error('[MENFESS DB] Database rusak, dibuat ulang:', error?.message || error)
    return fresh
  }
}

export function saveMenfessDB(data) {
  ensureDataDir()
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8')
}

function withDB(mutator) {
  const db = loadMenfessDB()
  const result = mutator(db)
  saveMenfessDB(db)
  return result
}

function nextId(db) {
  db.counter = Number.isFinite(Number(db.counter)) ? Number(db.counter) + 1 : 1
  return `M${db.counter.toString(36).toUpperCase().padStart(4, '0')}`
}

function ensureGroup(db, groupJid) {
  if (!db.groups[groupJid]) db.groups[groupJid] = makeGroupState()
  db.groups[groupJid] = sanitizeGroupState(db.groups[groupJid])
  return db.groups[groupJid]
}

function ensurePrivate(db) {
  db.privateMessages = Array.isArray(db.privateMessages) ? db.privateMessages : []
  db.privateSettings = sanitizePrivateSettings(db.privateSettings)
  db.privateStats = sanitizePrivateStats(db.privateStats)
  return db
}

// ---------------------------------------------------------------------------
// Sistem private menfess (fitur utama)
// ---------------------------------------------------------------------------

export function isPrivateMenfessEnabled() {
  const db = ensurePrivate(loadMenfessDB())
  return db.privateSettings.enabled !== false
}

export function setPrivateMenfessEnabled(enabled) {
  return withDB((db) => {
    ensurePrivate(db)
    db.privateSettings.enabled = Boolean(enabled)
    return db.privateSettings.enabled
  })
}

export function isPrivateMenfessBanned(userJid) {
  const db = ensurePrivate(loadMenfessDB())
  return db.privateSettings.banned.includes(userJid)
}

export function banPrivateMenfessUser(userJid) {
  return withDB((db) => {
    ensurePrivate(db)
    if (!db.privateSettings.banned.includes(userJid)) db.privateSettings.banned.push(userJid)
    return [...db.privateSettings.banned]
  })
}

export function unbanPrivateMenfessUser(userJid) {
  return withDB((db) => {
    ensurePrivate(db)
    db.privateSettings.banned = db.privateSettings.banned.filter((jid) => jid !== userJid)
    return [...db.privateSettings.banned]
  })
}

export function createPrivateMenfess({ senderJid, targetJid, text, timestamp = Date.now(), dayKey }) {
  return withDB((db) => {
    ensurePrivate(db)
    const message = {
      id: nextId(db),
      senderJid,
      targetJid,
      text,
      timestamp,
      replies: []
    }
    db.privateMessages.push(message)
    db.privateStats.totalSent = Number(db.privateStats.totalSent || 0) + 1
    db.privateStats.dailyCounts[dayKey] = Number(db.privateStats.dailyCounts[dayKey] || 0) + 1
    db.privateStats.senderCounts[senderJid] = Number(db.privateStats.senderCounts[senderJid] || 0) + 1
    return structuredClone(message)
  })
}

export function getPrivateMenfessById(id) {
  const wanted = normalizeId(id)
  const db = ensurePrivate(loadMenfessDB())
  const message = db.privateMessages.find((item) => normalizeId(item.id) === wanted)
  return message ? structuredClone(message) : null
}

export function listPrivateMenfessForUser(userJid, limit = 10) {
  const db = ensurePrivate(loadMenfessDB())
  return db.privateMessages
    .filter((item) => item.senderJid === userJid || item.targetJid === userJid)
    .slice()
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, Math.max(1, limit))
    .map((item) => structuredClone(item))
}

export function addPrivateMenfessReply({ id, senderJid, text, timestamp = Date.now() }) {
  return withDB((db) => {
    ensurePrivate(db)
    const wanted = normalizeId(id)
    const message = db.privateMessages.find((item) => normalizeId(item.id) === wanted)
    if (!message) return null
    const reply = { senderJid, text, timestamp }
    if (!Array.isArray(message.replies)) message.replies = []
    message.replies.push(reply)
    return { message: structuredClone(message), reply: structuredClone(reply) }
  })
}

export function deletePrivateMenfess(id) {
  return withDB((db) => {
    ensurePrivate(db)
    const wanted = normalizeId(id)
    const index = db.privateMessages.findIndex((item) => normalizeId(item.id) === wanted)
    if (index < 0) return null
    const [removed] = db.privateMessages.splice(index, 1)
    return structuredClone(removed)
  })
}

export function getPrivateMenfessStats(userJid, dayKey) {
  const db = ensurePrivate(loadMenfessDB())
  const involved = db.privateMessages.filter(
    (item) => item.senderJid === userJid || item.targetJid === userJid
  )

  let repliesSent = 0
  for (const item of involved) {
    for (const reply of Array.isArray(item.replies) ? item.replies : []) {
      if (reply.senderJid === userJid) repliesSent += 1
    }
  }

  return {
    sent: db.privateMessages.filter((item) => item.senderJid === userJid).length,
    received: db.privateMessages.filter((item) => item.targetJid === userJid).length,
    sentToday: db.privateMessages.filter(
      (item) => item.senderJid === userJid && toJakartaDayKey(item.timestamp) === dayKey
    ).length,
    repliesSent,
    activeConversations: involved.length
  }
}

export function getPrivateSystemStats(dayKey) {
  const db = ensurePrivate(loadMenfessDB())
  const senderCounts = db.privateStats.senderCounts || {}
  const topCount = Math.max(0, ...Object.values(senderCounts).map((value) => Number(value || 0)))
  return {
    enabled: db.privateSettings.enabled !== false,
    totalSent: Number(db.privateStats.totalSent || 0),
    todaySent: Number(db.privateStats.dailyCounts?.[dayKey] || 0),
    activeMessages: db.privateMessages.length,
    bannedUsers: db.privateSettings.banned.length,
    topSenderCount: topCount
  }
}

function toJakartaDayKey(timestamp = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(timestamp))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

// ---------------------------------------------------------------------------
// API grup lama dipertahankan agar database tetap kompatibel dengan data lama.
// Plugin menfess terbaru tidak lagi memakai mode grup.
// ---------------------------------------------------------------------------

export function getGroupMenfess(groupJid) {
  return withDB((db) => ({ ...ensureGroup(db, groupJid) }))
}

export function isGroupMenfessEnabled(groupJid) {
  const db = loadMenfessDB()
  return ensureGroup(db, groupJid).enabled !== false
}

export function setGroupMenfessEnabled(groupJid, enabled) {
  return withDB((db) => {
    const group = ensureGroup(db, groupJid)
    group.enabled = Boolean(enabled)
    return group.enabled
  })
}

export function isMenfessBanned(groupJid, userJid) {
  const db = loadMenfessDB()
  return ensureGroup(db, groupJid).banned.includes(userJid)
}

export function banMenfessUser(groupJid, userJid) {
  return withDB((db) => {
    const group = ensureGroup(db, groupJid)
    if (!group.banned.includes(userJid)) group.banned.push(userJid)
    return [...group.banned]
  })
}

export function unbanMenfessUser(groupJid, userJid) {
  return withDB((db) => {
    const group = ensureGroup(db, groupJid)
    group.banned = group.banned.filter((jid) => jid !== userJid)
    return [...group.banned]
  })
}

export function createGroupMenfess({ groupJid, senderJid, text, timestamp = Date.now(), dayKey }) {
  return withDB((db) => {
    const group = ensureGroup(db, groupJid)
    const message = {
      id: nextId(db),
      senderJid,
      text,
      timestamp,
      replies: []
    }
    group.messages.push(message)
    group.totalSent = Number(group.totalSent || 0) + 1
    group.dailyCounts[dayKey] = Number(group.dailyCounts[dayKey] || 0) + 1
    group.senderCounts[senderJid] = Number(group.senderCounts[senderJid] || 0) + 1
    return structuredClone(message)
  })
}

export function getGroupMenfessById(groupJid, id) {
  const wanted = normalizeId(id)
  const db = loadMenfessDB()
  const message = ensureGroup(db, groupJid).messages.find((item) => normalizeId(item.id) === wanted)
  return message ? structuredClone(message) : null
}

export function listGroupMenfess(groupJid, limit = 10) {
  const db = loadMenfessDB()
  return ensureGroup(db, groupJid).messages
    .slice()
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, Math.max(1, limit))
    .map((item) => structuredClone(item))
}

export function addGroupMenfessReply({ groupJid, id, senderJid, text, timestamp = Date.now() }) {
  return withDB((db) => {
    const wanted = normalizeId(id)
    const message = ensureGroup(db, groupJid).messages.find((item) => normalizeId(item.id) === wanted)
    if (!message) return null
    const reply = { senderJid, text, timestamp }
    if (!Array.isArray(message.replies)) message.replies = []
    message.replies.push(reply)
    return { message: structuredClone(message), reply: structuredClone(reply) }
  })
}

export function deleteGroupMenfess(groupJid, id) {
  return withDB((db) => {
    const wanted = normalizeId(id)
    const group = ensureGroup(db, groupJid)
    const index = group.messages.findIndex((item) => normalizeId(item.id) === wanted)
    if (index < 0) return null
    const [removed] = group.messages.splice(index, 1)
    return structuredClone(removed)
  })
}

export function getGroupMenfessStats(groupJid, dayKey) {
  const db = loadMenfessDB()
  const group = ensureGroup(db, groupJid)
  const topCount = Math.max(0, ...Object.values(group.senderCounts).map((value) => Number(value || 0)))
  return {
    enabled: group.enabled !== false,
    totalSent: Number(group.totalSent || 0),
    todaySent: Number(group.dailyCounts[dayKey] || 0),
    activeMessages: group.messages.length,
    bannedUsers: group.banned.length,
    topSenderCount: topCount
  }
}

export default {
  loadMenfessDB,
  saveMenfessDB,
  isPrivateMenfessEnabled,
  setPrivateMenfessEnabled,
  isPrivateMenfessBanned,
  banPrivateMenfessUser,
  unbanPrivateMenfessUser,
  createPrivateMenfess,
  getPrivateMenfessById,
  listPrivateMenfessForUser,
  addPrivateMenfessReply,
  deletePrivateMenfess,
  getPrivateMenfessStats,
  getPrivateSystemStats,
  getGroupMenfess,
  isGroupMenfessEnabled,
  setGroupMenfessEnabled,
  isMenfessBanned,
  banMenfessUser,
  unbanMenfessUser,
  createGroupMenfess,
  getGroupMenfessById,
  listGroupMenfess,
  addGroupMenfessReply,
  deleteGroupMenfess,
  getGroupMenfessStats
}
