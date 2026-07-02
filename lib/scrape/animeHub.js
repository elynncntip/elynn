//---------------------[ SCRAPE: ANIME HUB ] -----------------------\\

import axios from 'axios'
import crypto from 'node:crypto'

const API_BASE = 'https://api.siputzx.my.id/api'
const FLOW_TTL_MS = 30 * 60_000

const client = axios.create({
  baseURL: API_BASE,
  timeout: 45_000,
  headers: {
    Accept: 'application/json',
    'User-Agent': 'ElynnBot/1.2'
  }
})

const flows = globalThis.__elynnAnimeFlows || new Map()
globalThis.__elynnAnimeFlows = flows

const cleanupTimer = setInterval(() => {
  const now = Date.now()
  for (const [token, value] of flows) {
    if (!value || value.expiresAt <= now) flows.delete(token)
  }
}, 10 * 60_000)
cleanupTimer.unref?.()

export function cleanAnimeText(value) {
  return String(value || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/\r/g, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n[\t ]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function truncateAnimeText(value, max = 900) {
  const text = cleanAnimeText(value)
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 3)).trim()}...`
}

export function normalizeHttpUrl(value, base = '') {
  try {
    const parsed = base ? new URL(String(value || '').trim(), base) : new URL(String(value || '').trim())
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function titleFromUrl(value, fallback = 'Tanpa Judul') {
  try {
    const parsed = new URL(String(value || ''))
    const segment = parsed.pathname.split('/').filter(Boolean).pop() || ''
    const title = segment
      .replace(/^\d+-/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase())
      .trim()
    return title || fallback
  } catch {
    return fallback
  }
}

function requireSuccess(payload, fallbackMessage) {
  if (!payload || payload.status !== true) {
    throw new Error(payload?.message || payload?.error || fallbackMessage)
  }
  return payload.data
}

async function get(path, params, fallbackMessage) {
  const { data } = await client.get(path, { params })
  return requireSuccess(data, fallbackMessage)
}

export function saveAnimeFlow(ownerKey, type, data, meta = {}) {
  const token = crypto.randomBytes(5).toString('hex')
  flows.set(token, {
    ownerKey: String(ownerKey || ''),
    type: String(type || ''),
    data,
    meta,
    createdAt: Date.now(),
    expiresAt: Date.now() + FLOW_TTL_MS
  })
  return token
}

export function getAnimeFlow(token, ownerKey, expectedType = '') {
  const key = String(token || '')
  const flow = flows.get(key)
  if (!flow || flow.expiresAt <= Date.now()) {
    flows.delete(key)
    return null
  }
  if (ownerKey && flow.ownerKey !== String(ownerKey)) return null
  if (expectedType && flow.type !== String(expectedType)) return null
  return flow
}

export function replaceAnimeFlow(token, ownerKey, type, data, meta = {}) {
  const old = getAnimeFlow(token, ownerKey)
  if (!old) return null
  flows.set(String(token), {
    ownerKey: old.ownerKey,
    type: String(type || old.type),
    data,
    meta: { ...(old.meta || {}), ...meta },
    createdAt: old.createdAt,
    expiresAt: Date.now() + FLOW_TTL_MS
  })
  return getAnimeFlow(token, ownerKey)
}

export function selectFlowItem(token, ownerKey, index, expectedType = '') {
  const flow = getAnimeFlow(token, ownerKey, expectedType)
  if (!flow || !Array.isArray(flow.data)) return null
  const numeric = Number(index)
  if (!Number.isInteger(numeric) || numeric < 1) return null
  return flow.data[numeric - 1] || null
}

export async function searchAnimeQuotes(query) {
  const q = cleanAnimeText(query)
  if (!q) throw new Error('Kata kunci quote tidak boleh kosong.')
  const data = await get('/s/animequotes', { query: q }, 'Gagal mencari anime quote.')
  return (Array.isArray(data) ? data : []).map(item => ({
    link: normalizeHttpUrl(item?.link),
    image: normalizeHttpUrl(item?.gambar),
    character: cleanAnimeText(item?.karakter) || 'Unknown',
    anime: cleanAnimeText(item?.anime) || 'Unknown',
    episode: cleanAnimeText(item?.episode) || '-',
    quote: cleanAnimeText(item?.quotes)
  })).filter(item => item.quote)
}

export async function searchSamehadaku(query) {
  const q = cleanAnimeText(query)
  if (!q) throw new Error('Kata kunci anime tidak boleh kosong.')
  const data = await get('/anime/samehadaku/search', { query: q }, 'Pencarian Samehadaku gagal.')
  return (Array.isArray(data) ? data : []).map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
    id: String(item?.id || ''),
    thumbnail: normalizeHttpUrl(item?.thumbnail),
    description: cleanAnimeText(item?.description),
    genres: Array.isArray(item?.genre) ? item.genre.map(cleanAnimeText).filter(Boolean) : [],
    types: Array.isArray(item?.type) ? item.type.map(cleanAnimeText).filter(Boolean) : [],
    rating: cleanAnimeText(item?.star) || '-',
    views: cleanAnimeText(item?.views) || '-',
    link: normalizeHttpUrl(item?.link)
  })).filter(item => item.link)
}

export async function fetchSamehadakuLatest() {
  const data = await get('/anime/samehadaku/latest', undefined, 'Gagal mengambil anime terbaru.')
  const list = Array.isArray(data?.anime) ? data.anime : []
  return list.map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
    thumbnail: normalizeHttpUrl(item?.thumbnail),
    postedBy: cleanAnimeText(item?.postedBy) || '-',
    episode: cleanAnimeText(item?.episode) || '-',
    release: cleanAnimeText(item?.release) || '-',
    link: normalizeHttpUrl(item?.link)
  })).filter(item => item.link)
}

export async function fetchSamehadakuRelease() {
  const data = await get('/anime/samehadaku/release', undefined, 'Gagal mengambil jadwal rilis.')
  const rows = []
  for (const [day, items] of Object.entries(data || {})) {
    for (const item of Array.isArray(items) ? items : []) {
      rows.push({
        day: cleanAnimeText(day),
        title: cleanAnimeText(item?.title) || titleFromUrl(item?.url),
        url: normalizeHttpUrl(item?.url),
        image: normalizeHttpUrl(item?.featured_img_src),
        genres: cleanAnimeText(item?.genre),
        score: cleanAnimeText(item?.east_score) || '-',
        type: cleanAnimeText(item?.east_type) || '-',
        time: cleanAnimeText(item?.east_time) || '-'
      })
    }
  }
  return rows.filter(item => item.url)
}

export async function fetchSamehadakuDetail(link) {
  const url = normalizeHttpUrl(link)
  if (!url) throw new Error('URL Samehadaku tidak valid.')
  const data = await get('/anime/samehadaku/detail', { link: url }, 'Gagal mengambil detail anime.')
  return {
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    thumbnail: normalizeHttpUrl(data?.thumbnail),
    published: cleanAnimeText(data?.published),
    rating: cleanAnimeText(data?.rating) || '-',
    description: cleanAnimeText(data?.description),
    genres: Array.isArray(data?.genres) ? data.genres.map(cleanAnimeText).filter(Boolean) : [],
    episodes: (Array.isArray(data?.episodes) ? data.episodes : []).map(item => ({
      title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
      date: cleanAnimeText(item?.date) || '-',
      link: normalizeHttpUrl(item?.link)
    })).filter(item => item.link),
    sourceUrl: url
  }
}

export async function fetchSamehadakuDownload(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL episode Samehadaku tidak valid.')
  const data = await get('/anime/samehadaku/download', { url }, 'Gagal mengambil server episode.')
  return {
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    link: normalizeHttpUrl(data?.link) || url,
    downloads: (Array.isArray(data?.downloads) ? data.downloads : []).map(item => ({
      name: cleanAnimeText(item?.name) || 'Server',
      link: normalizeHttpUrl(item?.link)
    })).filter(item => item.link)
  }
}

export async function searchKomikindo(query) {
  const q = cleanAnimeText(query)
  if (!q) throw new Error('Kata kunci komik tidak boleh kosong.')
  const data = await get('/anime/komikindo-search', { query: q }, 'Pencarian Komikindo gagal.')
  return (Array.isArray(data) ? data : []).map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.href),
    href: normalizeHttpUrl(item?.href),
    image: normalizeHttpUrl(item?.image),
    type: cleanAnimeText(item?.type) || '-',
    rating: cleanAnimeText(item?.rating) || '-'
  })).filter(item => item.href)
}

export async function fetchKomikindoDetail(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL Komikindo tidak valid.')
  const data = await get('/anime/komikindo-detail', { url }, 'Gagal mengambil detail komik.')
  return {
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    altTitle: cleanAnimeText(data?.altTitle),
    status: cleanAnimeText(data?.status) || '-',
    author: cleanAnimeText(data?.author) || '-',
    genres: Array.isArray(data?.genre) ? data.genre.map(cleanAnimeText).filter(Boolean) : [],
    description: cleanAnimeText(data?.description),
    image: normalizeHttpUrl(data?.imageUrl),
    chapters: (Array.isArray(data?.chapters) ? data.chapters : []).map(item => ({
      title: cleanAnimeText(item?.chapter) || titleFromUrl(item?.url),
      url: normalizeHttpUrl(item?.url)
    })).filter(item => item.url),
    sourceUrl: url
  }
}

export async function fetchKomikindoPages(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL chapter Komikindo tidak valid.')
  const data = await get('/anime/komikindo-download', { url }, 'Gagal mengambil halaman komik.')
  return (Array.isArray(data) ? data : []).map(value => normalizeHttpUrl(value)).filter(Boolean)
}

export async function searchOploverz(query) {
  const q = cleanAnimeText(query)
  if (!q) throw new Error('Kata kunci anime tidak boleh kosong.')
  const data = await get('/anime/oploverz-search', { query: q }, 'Pencarian Oploverz gagal.')
  return normalizeOploverzRows(data)
}

export async function fetchOploverzOngoing() {
  const data = await get('/anime/oploverz-ongoing', undefined, 'Gagal mengambil anime ongoing.')
  return normalizeOploverzRows(data)
}

function normalizeOploverzRows(data) {
  return (Array.isArray(data) ? data : []).map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.link || item?.url),
    link: normalizeHttpUrl(item?.link || item?.url, 'https://oploverz.org'),
    image: normalizeHttpUrl(item?.image || item?.imgSrc),
    episodes: cleanAnimeText(item?.episodes) || '-',
    rating: cleanAnimeText(item?.rating) || '-'
  })).filter(item => item.link)
}

export async function fetchOploverzEpisodes(urlInput) {
  const url = normalizeHttpUrl(urlInput, 'https://oploverz.org')
  if (!url) throw new Error('URL Oploverz tidak valid.')
  const data = await get('/anime/oploverz-episode', { url }, 'Gagal mengambil daftar episode.')
  return {
    cover: normalizeHttpUrl(data?.cover),
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    synopsis: cleanAnimeText(data?.synopsis),
    information: Object.fromEntries(Object.entries(data?.information || {}).map(([key, value]) => [cleanAnimeText(key), cleanAnimeText(value)])),
    episodes: (Array.isArray(data?.episodeList) ? data.episodeList : []).map(item => ({
      title: cleanAnimeText(item?.episode) || titleFromUrl(item?.link),
      link: normalizeHttpUrl(item?.link, 'https://oploverz.org')
    })).filter(item => item.link),
    sourceUrl: url
  }
}

export async function fetchOploverzDownload(urlInput) {
  const url = normalizeHttpUrl(urlInput, 'https://oploverz.org')
  if (!url) throw new Error('URL episode Oploverz tidak valid.')
  const data = await get('/anime/oploverz-download', { url }, 'Gagal mengambil server Oploverz.')
  const links = []
  for (const [hostRaw, resolutions] of Object.entries(data?.downloadLinks || {})) {
    const host = cleanAnimeText(hostRaw).replace(/^gd$/i, 'Google Drive') || 'Server'
    for (const [resolution, link] of Object.entries(resolutions || {})) {
      const normalized = normalizeHttpUrl(link)
      if (normalized) links.push({ host, resolution: cleanAnimeText(resolution), link: normalized })
    }
  }
  return {
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    date: cleanAnimeText(data?.date),
    iframe: normalizeHttpUrl(data?.iframeSrc),
    links,
    sourceUrl: url
  }
}

export async function searchAnichin(query) {
  const q = cleanAnimeText(query)
  if (!q) throw new Error('Kata kunci donghua tidak boleh kosong.')
  const data = await get('/anime/anichin-search', { query: q }, 'Pencarian Anichin gagal.')
  return normalizeAnichinRows(data)
}

export async function fetchAnichinLatest() {
  const data = await get('/anime/anichin-latest', undefined, 'Gagal mengambil donghua terbaru.')
  return (Array.isArray(data) ? data : []).map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.url),
    link: normalizeHttpUrl(item?.url),
    episode: cleanAnimeText(item?.episode) || '-',
    image: normalizeHttpUrl(item?.thumbnail),
    type: cleanAnimeText(item?.type) || 'Donghua',
    status: ''
  })).filter(item => item.link)
}

export async function fetchAnichinPopular() {
  const data = await get('/anime/anichin-popular', undefined, 'Gagal mengambil donghua populer.')
  const rows = []
  for (const [period, items] of Object.entries(data || {})) {
    for (const item of Array.isArray(items) ? items : []) {
      rows.push({
        period: cleanAnimeText(period),
        rank: cleanAnimeText(item?.rank),
        title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
        genres: Array.isArray(item?.genres) ? item.genres.map(cleanAnimeText).filter(Boolean) : [],
        link: normalizeHttpUrl(item?.link),
        image: normalizeHttpUrl(item?.image),
        type: 'Donghua',
        status: ''
      })
    }
  }
  return rows.filter(item => item.link)
}

function normalizeAnichinRows(data) {
  return (Array.isArray(data) ? data : []).map(item => ({
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
    type: cleanAnimeText(item?.type) || 'Donghua',
    status: cleanAnimeText(item?.status) || '-',
    link: normalizeHttpUrl(item?.link),
    image: normalizeHttpUrl(item?.image)
  })).filter(item => item.link)
}

export async function fetchAnichinEpisodes(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL Anichin tidak valid.')
  const data = await get('/anime/anichin-episode', { url }, 'Gagal mengambil episode Anichin.')
  return (Array.isArray(data) ? data : []).map(item => ({
    episodeNumber: cleanAnimeText(item?.episodeNumber) || '-',
    title: cleanAnimeText(item?.title) || titleFromUrl(item?.link),
    subStatus: cleanAnimeText(item?.subStatus) || '-',
    releaseDate: cleanAnimeText(item?.releaseDate) || '-',
    link: normalizeHttpUrl(item?.link)
  })).filter(item => item.link)
}

export async function fetchAnichinDetail(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL episode Anichin tidak valid.')
  const data = await get('/anime/anichin-detail', { url }, 'Gagal mengambil detail Anichin.')
  return {
    title: cleanAnimeText(data?.title) || titleFromUrl(url),
    thumbnail: normalizeHttpUrl(data?.thumbnail),
    rating: cleanAnimeText(data?.rating) || '-',
    followers: cleanAnimeText(data?.followers),
    synopsis: cleanAnimeText(data?.synopsis),
    alternativeTitles: cleanAnimeText(data?.alternativeTitles),
    status: cleanAnimeText(data?.status) || '-',
    network: cleanAnimeText(data?.network) || '-',
    studio: cleanAnimeText(data?.studio) || '-',
    released: cleanAnimeText(data?.released) || '-',
    duration: cleanAnimeText(data?.duration) || '-',
    season: cleanAnimeText(data?.season) || '-',
    country: cleanAnimeText(data?.country) || '-',
    type: cleanAnimeText(data?.type) || 'Donghua',
    genres: Array.isArray(data?.genres) ? data.genres.map(cleanAnimeText).filter(Boolean) : [],
    sourceUrl: url
  }
}

export async function fetchAnichinDownload(urlInput) {
  const url = normalizeHttpUrl(urlInput)
  if (!url) throw new Error('URL episode Anichin tidak valid.')
  const data = await get('/anime/anichin-download', { url }, 'Gagal mengambil link Anichin.')
  const links = []
  for (const group of Array.isArray(data) ? data : []) {
    const resolution = cleanAnimeText(group?.resolution) || '-'
    const seen = new Set()
    for (const item of Array.isArray(group?.links) ? group.links : []) {
      const link = normalizeHttpUrl(item?.link)
      const key = `${cleanAnimeText(item?.host)}|${link}`
      if (!link || seen.has(key)) continue
      seen.add(key)
      links.push({ resolution, host: cleanAnimeText(item?.host) || 'Server', link })
    }
  }
  return { links, sourceUrl: url }
}

export default {
  saveAnimeFlow,
  getAnimeFlow,
  replaceAnimeFlow,
  selectFlowItem,
  searchAnimeQuotes,
  searchSamehadaku,
  fetchSamehadakuLatest,
  fetchSamehadakuRelease,
  fetchSamehadakuDetail,
  fetchSamehadakuDownload,
  searchKomikindo,
  fetchKomikindoDetail,
  fetchKomikindoPages,
  searchOploverz,
  fetchOploverzOngoing,
  fetchOploverzEpisodes,
  fetchOploverzDownload,
  searchAnichin,
  fetchAnichinLatest,
  fetchAnichinPopular,
  fetchAnichinEpisodes,
  fetchAnichinDetail,
  fetchAnichinDownload
}
