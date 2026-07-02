//---------------------[ SCRAPE: NEKOPOI ] -----------------------\\

import axios from 'axios'

const API_BASE = 'https://api-xemoz-official.my.id/api/library/anime/nekopoi'
const SEARCH_TTL_MS = 15 * 60_000
const VERIFY_TTL_MS = 12 * 60 * 60_000

const client = axios.create({
  baseURL: API_BASE,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
    'User-Agent': 'ElynnBot/1.2'
  }
})

const searchSessions = new Map()
const adultSessions = new Map()

const BLOCKED_TERMS = [
  'loli',
  'lolicon',
  'shota',
  'shotacon',
  'underage',
  'minor',
  'child',
  'children',
  'kid',
  'kids',
  'schoolgirl',
  'school boy',
  'schoolgirl',
  'schoolboy',
  'middle school',
  'elementary school',
  'high school',
  'student',
  'teen',
  'under 18',
  'young girl',
  'young boy',
  'little sister',
  'little brother',
  'daughter',
  'son ',
  'imouto',
  'otouto',
  'bocil',
  'anak kecil',
  'rape',
  'forced',
  'blackmail',
  'incest',
  'gore'
]

const cleanupTimer = setInterval(() => {
  const now = Date.now()

  for (const [key, value] of searchSessions) {
    if (!value || value.expiresAt <= now) searchSessions.delete(key)
  }

  for (const [key, expiresAt] of adultSessions) {
    if (!expiresAt || expiresAt <= now) adultSessions.delete(key)
  }
}, 10 * 60_000)
cleanupTimer.unref?.()

function normalizeText(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/\r/g, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n[\t ]+/g, '\n')
    .trim()
}

function normalizeComparable(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

export function isBlockedNekopoiContent(...values) {
  const haystack = normalizeComparable(values.filter(Boolean).join(' '))
  return BLOCKED_TERMS.some(term => haystack.includes(term))
}

function normalizeHttpUrl(value) {
  try {
    const parsed = new URL(String(value || '').trim())
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return parsed.toString()
  } catch {
    return null
  }
}

function normalizeNekopoiUrl(value) {
  const url = normalizeHttpUrl(value)
  if (!url) throw new Error('URL Nekopoi tidak valid.')

  const parsed = new URL(url)
  const hostname = parsed.hostname.toLowerCase()
  if (hostname !== 'nekopoi.care' && !hostname.endsWith('.nekopoi.care')) {
    throw new Error('Detail hanya menerima URL dari domain nekopoi.care.')
  }

  return parsed.toString()
}

function requireSuccess(payload, fallbackMessage) {
  if (!payload?.success) {
    throw new Error(payload?.message || payload?.error || fallbackMessage)
  }
  return payload
}

export function verifyAdultSession(sessionKey) {
  adultSessions.set(String(sessionKey), Date.now() + VERIFY_TTL_MS)
  return VERIFY_TTL_MS
}

export function isAdultSessionVerified(sessionKey) {
  const key = String(sessionKey)
  const expiresAt = adultSessions.get(key) || 0
  if (expiresAt <= Date.now()) {
    adultSessions.delete(key)
    return false
  }
  return true
}

export function saveNekopoiSearch(sessionKey, results) {
  const cleanResults = Array.isArray(results) ? results : []
  searchSessions.set(String(sessionKey), {
    results: cleanResults,
    expiresAt: Date.now() + SEARCH_TTL_MS
  })
  return cleanResults
}

export function getNekopoiSearchResult(sessionKey, index) {
  const key = String(sessionKey)
  const session = searchSessions.get(key)

  if (!session || session.expiresAt <= Date.now()) {
    searchSessions.delete(key)
    return null
  }

  const numericIndex = Number(index)
  if (!Number.isInteger(numericIndex) || numericIndex < 1) return null
  return session.results[numericIndex - 1] || null
}

export async function fetchNekopoiCategories() {
  const { data } = await client.get('/category.php')
  const payload = requireSuccess(data, 'Gagal mengambil kategori Nekopoi.')

  return (Array.isArray(payload.data) ? payload.data : [])
    .map(item => ({
      name: normalizeText(item?.name),
      slug: normalizeText(item?.slug),
      endpoint: normalizeText(item?.endpoint)
    }))
    .filter(item => item.name && !isBlockedNekopoiContent(item.name, item.slug))
}

export async function fetchNekopoiGenres() {
  const { data } = await client.get('/genres.php')
  const payload = requireSuccess(data, 'Gagal mengambil genre Nekopoi.')

  return (Array.isArray(payload.data) ? payload.data : [])
    .map(item => ({
      name: normalizeText(item?.name),
      url: normalizeHttpUrl(item?.url)
    }))
    .filter(item => item.name && item.url && !isBlockedNekopoiContent(item.name, item.url))
}

export async function searchNekopoi(query) {
  const q = normalizeText(query)
  if (!q) throw new Error('Kata kunci pencarian tidak boleh kosong.')
  if (q.length > 100) throw new Error('Kata kunci terlalu panjang. Maksimal 100 karakter.')
  if (isBlockedNekopoiContent(q)) throw new Error('Kata kunci tersebut diblokir oleh filter keamanan.')

  const { data } = await client.get('/search.php', {
    params: { q }
  })
  const payload = requireSuccess(data, 'Pencarian Nekopoi gagal.')

  return (Array.isArray(payload.data) ? payload.data : [])
    .map(item => ({
      title: normalizeText(item?.title),
      url: normalizeHttpUrl(item?.url)
    }))
    .filter(item => item.title && item.url && !isBlockedNekopoiContent(item.title, item.url))
}

export async function fetchNekopoiDetail(value) {
  const url = normalizeNekopoiUrl(value)
  if (isBlockedNekopoiContent(url)) {
    throw new Error('Konten tersebut diblokir oleh filter keamanan.')
  }

  const { data } = await client.get('/detail.php', {
    params: { url }
  })
  const payload = requireSuccess(data, 'Gagal mengambil detail Nekopoi.')
  const item = payload.data || {}

  const title = normalizeText(item.title)
  if (!title) throw new Error('Judul konten tidak ditemukan.')
  if (isBlockedNekopoiContent(title, url)) {
    throw new Error('Konten tersebut diblokir oleh filter keamanan.')
  }

  return {
    title,
    poster: normalizeHttpUrl(item.poster),
    description: normalizeText(item.description),
    iframes: (Array.isArray(item.iframes) ? item.iframes : [])
      .map(normalizeHttpUrl)
      .filter(Boolean)
      .slice(0, 5),
    sourceUrl: url
  }
}

function parseScheduleEntries(raw) {
  const cleaned = normalizeText(raw)
    .replace(/\.nk-post-body[^\n]*/gi, ' ')
    .replace(/Home\s+Hentai\s+2D Animation\s+3D Hentai\s+JAV\s+JAV Cosplay\s+Hentai List\s+JAV List\s+Genre List\s+Jadwal New Hentai/gi, ' ')
    .replace(/\.:/g, '')
    .replace(/:\./g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const regex = /([^\n]+?\(Episode\s*\d+\))\s*\n+\s*Producer\s*\/\s*Label\s*:\s*([^\n]+)\s*\n+\s*Tanggal\s*Release\s*:\s*([^\n]+)\s*\n+\s*Sub\s*Indo\s*:\s*([^\n]+)/gi
  const entries = []
  let match

  while ((match = regex.exec(cleaned)) && entries.length < 20) {
    const entry = {
      title: normalizeText(match[1]),
      producer: normalizeText(match[2]),
      releaseDate: normalizeText(match[3]),
      subtitle: normalizeText(match[4])
    }

    if (!isBlockedNekopoiContent(entry.title)) entries.push(entry)
  }

  return { cleaned, entries }
}

export async function fetchNekopoiSchedule() {
  const { data } = await client.get('/schedule.php')
  const payload = requireSuccess(data, 'Gagal mengambil jadwal Nekopoi.')
  const rows = Array.isArray(payload.data) ? payload.data : []
  const raw = rows.map(item => item?.raw || '').filter(Boolean).join('\n')
  const parsed = parseScheduleEntries(raw)

  return {
    entries: parsed.entries,
    fallbackText: parsed.cleaned.slice(0, 7_500)
  }
}
