//---------------------[ DATABASE: VPS ] -----------------------\\

import axios from 'axios'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { config } from '../settings/settings.js'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/vps.json`
const TMP_PATH = `${DB_PATH}.tmp`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

function defaultDB() {
  return { sessions: {}, catalog: null, catalogFetchedAt: 0, pending: {} }
}

function loadDB() {
  if (!existsSync(DB_PATH)) writeFileSync(DB_PATH, JSON.stringify(defaultDB(), null, 2))
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return { ...defaultDB(), ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return defaultDB()
  }
}

function saveDB(db) {
  writeFileSync(TMP_PATH, JSON.stringify(db, null, 2))
  renameSync(TMP_PATH, DB_PATH)
}

export function getVpsSession(jid) {
  return loadDB().sessions[String(jid)] || null
}

export function updateVpsSession(jid, patch = {}) {
  const db = loadDB()
  const key = String(jid)
  db.sessions[key] = { ...(db.sessions[key] || {}), ...patch, updatedAt: Date.now() }
  saveDB(db)
  return db.sessions[key]
}

export function clearVpsSession(jid) {
  const db = loadDB()
  delete db.sessions[String(jid)]
  saveDB(db)
}

export function setPendingVpsAction(jid, action) {
  const db = loadDB()
  db.pending[String(jid)] = { ...action, createdAt: Date.now() }
  saveDB(db)
  return db.pending[String(jid)]
}

export function getPendingVpsAction(jid, maxAgeMs = 10 * 60 * 1000) {
  const db = loadDB()
  const pending = db.pending[String(jid)]
  if (!pending) return null
  if (Date.now() - Number(pending.createdAt || 0) > maxAgeMs) {
    delete db.pending[String(jid)]
    saveDB(db)
    return null
  }
  return pending
}

export function clearPendingVpsAction(jid) {
  const db = loadDB()
  delete db.pending[String(jid)]
  saveDB(db)
}

function token() {
  const value = String(config?.digitalOcean?.token || '').trim()
  if (!value) throw new Error('Token DigitalOcean belum diatur pada config.digitalOcean.token di settings/settings-api.js')
  return value
}


export function getDigitalOceanSshKeyIds() {
  const configured = Array.isArray(config?.digitalOcean?.sshKeyIds)
    ? config.digitalOcean.sshKeyIds
    : []

  return [...new Set(configured.map(value => String(value).trim()).filter(Boolean))]
}

export function digitalOceanClient() {
  return axios.create({
    baseURL: String(config?.digitalOcean?.apiBase || 'https://api.digitalocean.com/v2').replace(/\/$/, ''),
    timeout: 30000,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }
  })
}

async function getAllPages(path, key, params = {}) {
  const client = digitalOceanClient()
  let page = 1
  const output = []
  while (page <= 10) {
    const response = await client.get(path, { params: { per_page: 200, page, ...params } })
    output.push(...(Array.isArray(response.data?.[key]) ? response.data[key] : []))
    const next = response.data?.links?.pages?.next
    if (!next) break
    page++
  }
  return output
}

// Catalog resmi diambil live dari GET /v2/sizes, GET /v2/regions,
// dan GET /v2/images?type=distribution. Cache lokal hanya fallback saat API gagal.
export async function fetchDigitalOceanCatalog(force = false) {
  const db = loadDB()
  const maxAge = Number(config?.digitalOcean?.catalogCacheMs || 15 * 60 * 1000)
  if (!force && db.catalog && Date.now() - Number(db.catalogFetchedAt || 0) < maxAge) return db.catalog
  try {
    const [sizes, regions, images] = await Promise.all([
      getAllPages('/sizes', 'sizes'),
      getAllPages('/regions', 'regions'),
      getAllPages('/images', 'images', { type: 'distribution' })
    ])
    const catalog = {
      sizes: sizes.filter(size => size?.available !== false && size?.slug),
      regions: regions.filter(region => region?.available !== false && region?.slug),
      images: images.filter(image => Boolean(image?.slug))
    }
    db.catalog = catalog
    db.catalogFetchedAt = Date.now()
    saveDB(db)
    return catalog
  } catch (error) {
    if (db.catalog) return db.catalog
    throw error
  }
}

export async function listDroplets() {
  return getAllPages('/droplets', 'droplets')
}

export async function getDroplet(id) {
  const response = await digitalOceanClient().get(`/droplets/${encodeURIComponent(String(id))}`)
  return response.data?.droplet
}

export async function createDroplet(payload) {
  const body = {
    name: payload.name,
    region: payload.region,
    size: payload.size,
    image: payload.image,
    backups: false,
    ipv6: true,
    monitoring: true,
    tags: ['elynn-bot'],
    ...(payload.user_data ? { user_data: payload.user_data } : {}),
    ...(getDigitalOceanSshKeyIds().length ? { ssh_keys: getDigitalOceanSshKeyIds() } : {})
  }
  const response = await digitalOceanClient().post('/droplets', body)
  return response.data?.droplet
}

export async function deleteDroplet(id) {
  await digitalOceanClient().delete(`/droplets/${encodeURIComponent(String(id))}`)
  return true
}

export async function createDropletAction(id, body) {
  const response = await digitalOceanClient().post(`/droplets/${encodeURIComponent(String(id))}/actions`, body)
  return response.data?.action
}

export async function getAction(id) {
  const response = await digitalOceanClient().get(`/actions/${encodeURIComponent(String(id))}`)
  return response.data?.action
}

export async function waitForAction(actionId, timeoutMs = 180000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const action = await getAction(actionId)
    if (action?.status === 'completed') return action
    if (action?.status === 'errored') throw new Error(`DigitalOcean action ${actionId} gagal`)
    await new Promise(resolve => setTimeout(resolve, 4000))
  }
  throw new Error(`DigitalOcean action ${actionId} timeout`)
}

export async function waitForDroplet(id, predicate, timeoutMs = 240000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const droplet = await getDroplet(id)
    if (predicate(droplet)) return droplet
    await new Promise(resolve => setTimeout(resolve, 5000))
  }
  throw new Error(`Droplet ${id} belum siap setelah batas waktu`)
}

export function publicIpv4(droplet) {
  return droplet?.networks?.v4?.find(item => item?.type === 'public')?.ip_address || ''
}

export function formatDigitalOceanError(error) {
  return error?.response?.data?.message || error?.response?.data?.id || error?.message || String(error)
}
