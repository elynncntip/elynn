//---------------------[ DATABASE: GROUPSETTINGS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/group-settings.json`
const TMP = `${FILE}.tmp`

const DEFAULTS = Object.freeze({
  antilink: false,
  antiporno: false,
  autoreactstc: false
})

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null
let revision = 0

function normalizeJid(jid) {
  const raw = String(jid || '').trim()
  if (!raw) return raw
  const parts = raw.split('@')
  if (parts.length < 2) return raw
  return `${parts[0].split(':')[0]}@${parts[1].split(':')[0]}`
}

function loadFromDisk() {
  if (!existsSync(FILE)) return {}
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const normalized = {}
    for (const [key, value] of Object.entries(parsed)) normalized[normalizeJid(key)] = { ...(value || {}) }
    return normalized
  } catch {
    return {}
  }
}

function load() {
  if (!cache) cache = loadFromDisk()
  return cache
}

function persist(data) {
  // Cache diperbarui lebih dulu agar listener lain dalam event-loop yang sama
  // langsung membaca nilai terbaru, lalu file disimpan atomik via temp+rename.
  cache = data
  revision++
  writeFileSync(TMP, JSON.stringify(data, null, 2))
  renameSync(TMP, FILE)
}

export function getGroupSettings(jid) {
  const id = normalizeJid(jid)
  return { ...DEFAULTS, ...(load()[id] || {}) }
}

export function isGroupSettingEnabled(jid, key, defaultValue = false) {
  const settings = getGroupSettings(jid)
  return Object.prototype.hasOwnProperty.call(settings, key) ? settings[key] === true : defaultValue === true
}

export function setGroupSetting(jid, key, value) {
  const id = normalizeJid(jid)
  const data = { ...load() }
  data[id] = {
    ...DEFAULTS,
    ...(data[id] || {}),
    [key]: value,
    updatedAt: Date.now()
  }
  persist(data)
  return { ...data[id] }
}

export function getGroupSettingsRevision() {
  load()
  return revision
}

export function reloadGroupSettings() {
  cache = loadFromDisk()
  revision++
  return cache
}

export default { getGroupSettings, isGroupSettingEnabled, setGroupSetting, getGroupSettingsRevision, reloadGroupSettings }
