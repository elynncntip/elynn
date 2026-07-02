//---------------------[ DATABASE: SUBDO ] -----------------------\\

import axios from 'axios'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { config } from '../settings/settings.js'

const DB_PATH = './database/subdo.json'
const TMP_PATH = `${DB_PATH}.tmp`

function defaultDB() {
  return { domains: [], pending: {}, schemaExample: {} }
}

export function loadSubdoDB() {
  if (!existsSync(DB_PATH)) writeFileSync(DB_PATH, JSON.stringify(defaultDB(), null, 2))
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return { ...defaultDB(), ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch (error) {
    throw new Error(`subdo.json tidak valid: ${error.message}`)
  }
}

export function saveSubdoDB(db) {
  writeFileSync(TMP_PATH, JSON.stringify(db, null, 2))
  renameSync(TMP_PATH, DB_PATH)
}


export function setPendingSubdoAction(jid, action) {
  const db = loadSubdoDB()
  db.pending = db.pending && typeof db.pending === 'object' ? db.pending : {}
  db.pending[String(jid)] = { ...action, createdAt: Date.now() }
  saveSubdoDB(db)
  return db.pending[String(jid)]
}

export function getPendingSubdoAction(jid, maxAgeMs = 10 * 60 * 1000) {
  const db = loadSubdoDB()
  const pending = db.pending?.[String(jid)]
  if (!pending) return null
  if (Date.now() - Number(pending.createdAt || 0) > maxAgeMs) {
    delete db.pending[String(jid)]
    saveSubdoDB(db)
    return null
  }
  return pending
}

export function clearPendingSubdoAction(jid) {
  const db = loadSubdoDB()
  if (!db.pending?.[String(jid)]) return false
  delete db.pending[String(jid)]
  saveSubdoDB(db)
  return true
}

export function configuredDomains() {
  return loadSubdoDB().domains.filter(item => item?.domain && item?.zoneId)
}

export function findDomainConfig(domain) {
  const normalized = String(domain || '').toLowerCase().replace(/^\.+|\.+$/g, '')
  return configuredDomains().find(item => String(item.domain).toLowerCase() === normalized) || null
}

export function cloudflareHeaders(domainConfig) {
  if (domainConfig.apiToken) {
    return { Authorization: `Bearer ${String(domainConfig.apiToken).trim()}`, 'Content-Type': 'application/json' }
  }
  if (domainConfig.apiEmail && domainConfig.globalApiKey) {
    return {
      'X-Auth-Email': String(domainConfig.apiEmail).trim(),
      'X-Auth-Key': String(domainConfig.globalApiKey).trim(),
      'Content-Type': 'application/json'
    }
  }
  throw new Error(`Kredensial Cloudflare untuk ${domainConfig.domain} belum diisi`)
}

function client(domainConfig) {
  return axios.create({
    baseURL: String(config?.cloudflare?.apiBase || 'https://api.cloudflare.com/client/v4').replace(/\/$/, ''),
    timeout: 30000,
    headers: cloudflareHeaders(domainConfig)
  })
}

// Endpoint resmi Cloudflare: POST /zones/{zone_id}/dns_records.
// API Token dengan Bearer adalah metode modern yang diprioritaskan; Global API Key hanya fallback legacy.
export async function createCloudflareRecord(domainConfig, record) {
  const response = await client(domainConfig).post(`/zones/${encodeURIComponent(domainConfig.zoneId)}/dns_records`, record)
  if (!response.data?.success) throw new Error(response.data?.errors?.[0]?.message || 'Cloudflare menolak pembuatan record')
  return response.data.result
}

export async function deleteCloudflareRecord(domainConfig, recordId) {
  const response = await client(domainConfig).delete(`/zones/${encodeURIComponent(domainConfig.zoneId)}/dns_records/${encodeURIComponent(recordId)}`)
  if (!response.data?.success) throw new Error(response.data?.errors?.[0]?.message || 'Cloudflare menolak penghapusan record')
  return response.data.result
}

export function trackSubdomain(baseDomain, record) {
  const db = loadSubdoDB()
  const index = db.domains.findIndex(item => String(item.domain).toLowerCase() === String(baseDomain).toLowerCase())
  if (index < 0) throw new Error('Domain tidak ditemukan di subdo.json')
  const records = Array.isArray(db.domains[index].records) ? db.domains[index].records : []
  const duplicate = records.find(item => String(item.fqdn).toLowerCase() === String(record.fqdn).toLowerCase())
  if (duplicate) throw new Error('Subdomain sudah tercatat')
  records.push(record)
  db.domains[index].records = records
  saveSubdoDB(db)
  return record
}

export function removeTrackedSubdomain(baseDomain, fqdn) {
  const db = loadSubdoDB()
  const index = db.domains.findIndex(item => String(item.domain).toLowerCase() === String(baseDomain).toLowerCase())
  if (index < 0) return null
  const records = Array.isArray(db.domains[index].records) ? db.domains[index].records : []
  const found = records.find(item => String(item.fqdn).toLowerCase() === String(fqdn).toLowerCase()) || null
  db.domains[index].records = records.filter(item => String(item.fqdn).toLowerCase() !== String(fqdn).toLowerCase())
  saveSubdoDB(db)
  return found
}

export function listTrackedSubdomains() {
  return configuredDomains().flatMap(domain => (Array.isArray(domain.records) ? domain.records : []).map(record => ({ ...record, baseDomain: domain.domain })))
}

export function findTrackedSubdomain(fqdn) {
  const needle = String(fqdn || '').toLowerCase().replace(/^\.+|\.+$/g, '')
  for (const domain of configuredDomains()) {
    const record = (domain.records || []).find(item => String(item.fqdn).toLowerCase() === needle)
    if (record) return { domain, record }
  }
  return null
}

export function formatCloudflareError(error) {
  const messages = error?.response?.data?.errors?.map(item => item.message).filter(Boolean)
  return messages?.join('; ') || error?.response?.data?.messages?.[0]?.message || error?.message || String(error)
}
