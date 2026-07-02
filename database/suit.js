//---------------------[ DATABASE: SUIT ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/suit.json`
const ACTIVE = new Set(['pending', 'choosing'])

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

function loadDB() {
  if (!existsSync(DB_PATH)) {
    writeFileSync(DB_PATH, JSON.stringify({ sessions: {} }, null, 2))
    return { sessions: {} }
  }
  try {
    const data = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    if (!data || typeof data !== 'object') return { sessions: {} }
    if (!data.sessions || typeof data.sessions !== 'object') data.sessions = {}
    return data
  } catch {
    return { sessions: {} }
  }
}

function saveDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
}

function cleanExpired(data, now = Date.now()) {
  let changed = false
  const retention = 30 * 24 * 60 * 60 * 1000
  for (const [id, session] of Object.entries(data.sessions)) {
    if (ACTIVE.has(session.status) && Number(session.expiresAt || 0) <= now) {
      session.status = 'expired'
      session.finishedAt = now
      changed = true
    }
    const endedAt = Number(session.finishedAt || session.updatedAt || 0)
    if (!ACTIVE.has(session.status) && endedAt > 0 && now - endedAt > retention) {
      delete data.sessions[id]
      changed = true
    }
  }
  if (changed) saveDB(data)
  return data
}

export function createSession(session) {
  const data = cleanExpired(loadDB())
  if (Object.values(data.sessions).some(s => ACTIVE.has(s.status) && (s.challenger === session.challenger || s.target === session.challenger || s.challenger === session.target || s.target === session.target))) {
    return null
  }
  data.sessions[session.id] = {
    ...session,
    status: 'pending',
    choices: {},
    createdAt: session.createdAt || Date.now(),
    updatedAt: Date.now()
  }
  saveDB(data)
  return data.sessions[session.id]
}

export function getSession(id) {
  const data = cleanExpired(loadDB())
  return data.sessions[id] || null
}

export function findActiveByUser(jid) {
  const data = cleanExpired(loadDB())
  return Object.values(data.sessions).find(s => ACTIVE.has(s.status) && (s.challenger === jid || s.target === jid)) || null
}

export function setGroupMessage(id, key) {
  const data = loadDB()
  const session = data.sessions[id]
  if (!session) return null
  session.groupMessageKey = key
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function setChoiceMessage(id, player, key) {
  const data = loadDB()
  const session = data.sessions[id]
  if (!session || ![session.challenger, session.target].includes(player)) return null
  session.choiceMessageKeys = { ...(session.choiceMessageKeys || {}), [player]: key }
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function acceptSession(id, actor) {
  const data = cleanExpired(loadDB())
  const session = data.sessions[id]
  if (!session || session.status !== 'pending' || session.target !== actor) return null
  session.status = 'choosing'
  session.acceptedAt = Date.now()
  session.expiresAt = Date.now() + 3 * 60 * 1000
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function rejectSession(id, actor) {
  const data = cleanExpired(loadDB())
  const session = data.sessions[id]
  if (!session || session.status !== 'pending' || session.target !== actor) return null
  session.status = 'rejected'
  session.finishedAt = Date.now()
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function expireSession(id) {
  const data = loadDB()
  const session = data.sessions[id]
  if (!session || !ACTIVE.has(session.status)) return null
  session.status = 'expired'
  session.finishedAt = Date.now()
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function choose(id, actor, choice) {
  const data = cleanExpired(loadDB())
  const session = data.sessions[id]
  if (!session || session.status !== 'choosing') return { ok: false, reason: 'inactive', session: session || null }
  if (![session.challenger, session.target].includes(actor)) return { ok: false, reason: 'not-player', session }
  if (session.choices?.[actor]) return { ok: false, reason: 'already', session }
  session.choices = { ...(session.choices || {}), [actor]: choice }
  session.updatedAt = Date.now()
  saveDB(data)
  return { ok: true, complete: !!(session.choices[session.challenger] && session.choices[session.target]), session }
}

export function finishSession(id, result) {
  const data = loadDB()
  const session = data.sessions[id]
  if (!session || session.status !== 'choosing') return null
  session.status = 'finished'
  session.result = result
  session.finishedAt = Date.now()
  session.updatedAt = Date.now()
  saveDB(data)
  return session
}

export function listSessions() {
  return Object.values(cleanExpired(loadDB()).sessions)
}

export default { createSession, getSession, findActiveByUser, setGroupMessage, setChoiceMessage, acceptSession, rejectSession, expireSession, choose, finishSession, listSessions }
