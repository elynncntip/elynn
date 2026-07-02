//---------------------[ DATABASE: MULTI SESSION ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'

const FILE = path.resolve('database/sessions.json')
const EMPTY = { sessions: [] }

function load() {
  try {
    const value = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return { sessions: Array.isArray(value?.sessions) ? value.sessions : [] }
  } catch { return structuredClone(EMPTY) }
}
function save(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const tmp = `${FILE}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, FILE)
}
function cleanPhone(value) { return String(value || '').replace(/\D/g, '').replace(/^0/, '62') }

export function listSessions() { return load().sessions }
export function getSession(phoneOrName) {
  const q = String(phoneOrName || '').trim().toLowerCase()
  const phone = cleanPhone(q)
  return load().sessions.find(s => s.phone === phone || String(s.customName || '').toLowerCase() === q) || null
}
export function upsertSession(input) {
  const data = load(); const phone = cleanPhone(input.phone)
  if (!phone) throw new Error('Nomor session tidak valid')
  const index = data.sessions.findIndex(s => s.phone === phone)
  const current = index >= 0 ? data.sessions[index] : { phone, createdAt: new Date().toISOString() }
  const next = { ...current, ...input, phone, updatedAt: new Date().toISOString() }
  if (index >= 0) data.sessions[index] = next; else data.sessions.push(next)
  save(data); return next
}
export function removeSession(phoneOrName) {
  const found = getSession(phoneOrName); if (!found) return null
  const data = load(); data.sessions = data.sessions.filter(s => s.phone !== found.phone); save(data); return found
}
export function renameSession(phoneOrName, customName) {
  const name = String(customName || '').trim()
  if (!name) throw new Error('Nama session tidak boleh kosong')
  const duplicate = load().sessions.find(s => String(s.customName || '').toLowerCase() === name.toLowerCase() && s.phone !== cleanPhone(phoneOrName))
  if (duplicate) throw new Error('Nama session sudah digunakan')
  const found = getSession(phoneOrName); if (!found) throw new Error('Session tidak ditemukan')
  return upsertSession({ ...found, customName: name })
}
export default { listSessions, getSession, upsertSession, removeSession, renameSession }
