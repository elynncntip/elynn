//---------------------[ DATABASE: BOT RENTALS ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const FILE = path.resolve('database/data/bot-rentals.json')
const EMPTY = { rentals: [] }

function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return { rentals: Array.isArray(parsed?.rentals) ? parsed.rentals : [] }
  } catch {
    return structuredClone(EMPTY)
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const temp = `${FILE}.tmp`
  fs.writeFileSync(temp, JSON.stringify(data, null, 2))
  fs.renameSync(temp, FILE)
}

function normalizeJid(value) {
  return String(value || '').trim()
}

function normalizeUnit(value) {
  const unit = String(value || '').trim().toLowerCase()
  const aliases = {
    h: 'hour', hr: 'hour', jam: 'hour', hours: 'hour', hour: 'hour',
    d: 'day', hari: 'day', day: 'day', days: 'day',
    w: 'week', minggu: 'week', pekan: 'week', week: 'week', weeks: 'week',
    mo: 'month', bulan: 'month', month: 'month', months: 'month',
    y: 'year', thn: 'year', tahun: 'year', year: 'year', years: 'year',
    abad: 'century', century: 'century', centuries: 'century',
    masehi: 'millennium', milenium: 'millennium', millennium: 'millennium',
    permanent: 'permanent', permanen: 'permanent', selamanya: 'permanent', seterusnya: 'permanent', forever: 'permanent'
  }
  return aliases[unit] || unit
}

export function parseRentalDuration(input) {
  const text = String(input || '').trim().toLowerCase()
  if (!text) throw new Error('Durasi sewa tidak boleh kosong.')

  if (['permanent', 'permanen', 'selamanya', 'seterusnya', 'forever'].includes(text)) {
    return { durationMs: null, label: 'seterusnya', permanent: true }
  }

  const compact = text.replace(/\s+/g, '')
  const match = compact.match(/^(\d+(?:\.\d+)?)([a-z]+)$/i) || text.match(/^(\d+(?:\.\d+)?)\s+(.+)$/i)
  if (!match) {
    throw new Error('Format durasi tidak valid. Contoh: 12jam, 7hari, 1bulan, 1tahun, 1abad, atau seterusnya.')
  }

  const amount = Number(match[1])
  const unit = normalizeUnit(match[2])
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Jumlah durasi harus lebih dari 0.')

  const day = 24 * 60 * 60 * 1000
  const factors = {
    hour: 60 * 60 * 1000,
    day,
    week: 7 * day,
    month: 30.4375 * day,
    year: 365.25 * day,
    century: 100 * 365.25 * day,
    millennium: 1000 * 365.25 * day
  }
  const factor = factors[unit]
  if (!factor) throw new Error('Unit durasi tidak didukung. Gunakan jam/hari/minggu/bulan/tahun/abad/masehi/seterusnya.')

  const durationMs = Math.round(amount * factor)
  if (!Number.isSafeInteger(durationMs) || durationMs <= 0) throw new Error('Durasi terlalu besar.')

  const unitLabels = {
    hour: 'jam', day: 'hari', week: 'minggu', month: 'bulan', year: 'tahun', century: 'abad', millennium: 'masehi'
  }
  return { durationMs, label: `${amount} ${unitLabels[unit]}`, permanent: false }
}

export function listRentals(options = {}) {
  const now = Date.now()
  const data = load()
  let changed = false
  for (const rental of data.rentals) {
    if (rental.status === 'active' && rental.expiresAt && rental.expiresAt <= now) {
      rental.status = 'expired'
      rental.expiredAt = now
      changed = true
    }
  }
  if (changed) save(data)

  let rows = data.rentals
  if (options.activeOnly) rows = rows.filter(item => item.status === 'active')
  if (options.createdBy) rows = rows.filter(item => item.createdBy === normalizeJid(options.createdBy))
  if (options.botJid) rows = rows.filter(item => item.botJid === normalizeJid(options.botJid))
  return structuredClone(rows)
}

export function getRental(idOrGroup) {
  const query = String(idOrGroup || '').trim().toLowerCase()
  if (!query) return null
  return listRentals().find(item =>
    String(item.id || '').toLowerCase() === query ||
    String(item.groupJid || '').toLowerCase() === query ||
    String(item.groupName || '').toLowerCase() === query
  ) || null
}

export function getActiveRentalByGroup(groupJid, botJid = '') {
  const group = normalizeJid(groupJid)
  const bot = normalizeJid(botJid)
  return listRentals({ activeOnly: true }).find(item =>
    item.groupJid === group && (!bot || !item.botJid || item.botJid === bot)
  ) || null
}

export function upsertRental(input) {
  const groupJid = normalizeJid(input.groupJid)
  if (!groupJid.endsWith('@g.us')) throw new Error('JID grup sewa tidak valid.')
  const data = load()
  const existingIndex = data.rentals.findIndex(item => item.groupJid === groupJid && item.status === 'active')
  const current = existingIndex >= 0 ? data.rentals[existingIndex] : {
    id: crypto.randomBytes(4).toString('hex'),
    createdAt: Date.now()
  }
  const next = {
    ...current,
    ...input,
    groupJid,
    status: 'active',
    updatedAt: Date.now()
  }
  if (existingIndex >= 0) data.rentals[existingIndex] = next
  else data.rentals.push(next)
  save(data)
  return structuredClone(next)
}

export function markRentalWelcomed(idOrGroup) {
  const found = getRental(idOrGroup)
  if (!found) return null
  const data = load()
  const index = data.rentals.findIndex(item => item.id === found.id)
  data.rentals[index] = { ...data.rentals[index], welcomedAt: Date.now(), updatedAt: Date.now() }
  save(data)
  return structuredClone(data.rentals[index])
}

export function removeRental(idOrGroup, reason = 'deleted') {
  const found = getRental(idOrGroup)
  if (!found) return null
  const data = load()
  const index = data.rentals.findIndex(item => item.id === found.id)
  data.rentals[index] = {
    ...data.rentals[index],
    status: reason,
    removedAt: Date.now(),
    updatedAt: Date.now()
  }
  save(data)
  return structuredClone(data.rentals[index])
}

export function dueRentals() {
  return listRentals().filter(item => item.status === 'expired' && !item.leftAt)
}

export function markRentalLeft(idOrGroup) {
  const found = getRental(idOrGroup)
  if (!found) return null
  const data = load()
  const index = data.rentals.findIndex(item => item.id === found.id)
  data.rentals[index] = { ...data.rentals[index], leftAt: Date.now(), updatedAt: Date.now() }
  save(data)
  return structuredClone(data.rentals[index])
}

export function formatRentalRemaining(rental) {
  if (!rental) return '-'
  if (!rental.expiresAt) return 'seterusnya'
  const ms = rental.expiresAt - Date.now()
  if (ms <= 0) return 'berakhir'
  const days = Math.floor(ms / 86_400_000)
  const hours = Math.floor((ms % 86_400_000) / 3_600_000)
  const minutes = Math.floor((ms % 3_600_000) / 60_000)
  if (days > 0) return `${days} hari ${hours} jam`
  if (hours > 0) return `${hours} jam ${minutes} menit`
  return `${Math.max(1, minutes)} menit`
}

export default {
  parseRentalDuration,
  listRentals,
  getRental,
  getActiveRentalByGroup,
  upsertRental,
  markRentalWelcomed,
  removeRental,
  dueRentals,
  markRentalLeft,
  formatRentalRemaining
}
