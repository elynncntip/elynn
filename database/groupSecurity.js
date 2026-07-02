//---------------------[ DATABASE: GROUPSECURITY ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/group-security.json`
const TMP = `${FILE}.tmp`

export const GROUP_SECURITY_KEYS = Object.freeze([
  'antiPromotion',
  'antiTag',
  'antiSticker',
  'antiImage',
  'antiVideo',
  'antiAudio',
  'antiBug'
])

const DEFAULTS = Object.freeze(Object.fromEntries(GROUP_SECURITY_KEYS.map(key => [key, false])))

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null

function normalizeJid(jid) {
  const raw = String(jid || '').trim()
  if (!raw) return raw
  const parts = raw.split('@')
  if (parts.length < 2) return raw
  return `${parts[0].split(':')[0]}@${parts[1].split(':')[0]}`
}

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = {}
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    const base = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    const normalized = {}
    for (const [key, value] of Object.entries(base)) {
      normalized[normalizeJid(key)] = { ...(value || {}) }
    }
    cache = normalized
  } catch {
    cache = {}
  }
  return cache
}

function save(data) {
  writeFileSync(TMP, JSON.stringify(data, null, 2))
  renameSync(TMP, FILE)
  cache = data
}

export function getGroupSecurity(jid) {
  const id = normalizeJid(jid)
  const data = load()
  return { ...DEFAULTS, ...(data[id] || {}) }
}

export function isGroupSecurityEnabled(jid, key) {
  if (!jid || !GROUP_SECURITY_KEYS.includes(key)) return false
  return getGroupSecurity(jid)[key] === true
}

export function setGroupSecurity(jid, key, value) {
  if (!jid) throw new Error('JID grup wajib diisi')
  if (!GROUP_SECURITY_KEYS.includes(key)) throw new Error(`Security key tidak dikenal: ${key}`)
  const id = normalizeJid(jid)
  const data = load()
  data[id] = {
    ...DEFAULTS,
    ...(data[id] || {}),
    [key]: value === true,
    updatedAt: Date.now()
  }
  save(data)
  return { ...data[id] }
}

export function resetGroupSecurity(jid) {
  const id = normalizeJid(jid)
  const data = load()
  delete data[id]
  save(data)
  return { ...DEFAULTS }
}

export default {
  GROUP_SECURITY_KEYS,
  getGroupSecurity,
  isGroupSecurityEnabled,
  setGroupSecurity,
  resetGroupSecurity
}
