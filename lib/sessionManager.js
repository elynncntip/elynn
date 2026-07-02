//---------------------[ LIB: MULTI SESSION MANAGER ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'
import { makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, Browsers, DisconnectReason, makeInMemoryStore } from 'elynn-baileys'
import config, { normalizePhoneNumber } from '../settings/settings.js'
import { processCommand } from '../elynn.js'
import { isAutoreadEnabled } from '../database/systemSettings.js'
import { listSessions, getSession, upsertSession, removeSession, renameSession } from '../database/sessions.js'
import { registerSocket, updateSocketState, unregisterSocket, getActiveSockets } from './runtimeControl.js'
import { attachRentalHooks, startRentalSweeper } from './rentalManager.js'

const sockets = globalThis.__elynnAuxSockets || new Map()
globalThis.__elynnAuxSockets = sockets
const starting = new Map()
const deleting = new Set()
const commandQueues = new Map()
let commandQueueGeneration = 0
const logger = pino({ level: 'silent' })

function folderFor(record) {
  const safeName = String(record.customName || record.phone).replace(/[^a-zA-Z0-9._-]/g, '_')
  return path.resolve('session-auth', 'multi', safeName)
}
function normalizePhone(value) {
  let phone = normalizePhoneNumber(value)
  if (phone.startsWith('0')) phone = `62${phone.slice(1)}`
  if (!/^\d{8,16}$/.test(phone)) throw new Error('Nomor WhatsApp tidak valid')
  return phone
}
function runtimeConnected(phone) {
  return Boolean(getActiveSockets().find(item => item.id === `session:${phone}`)?.connected)
}

export async function startSession(phoneInput, options = {}) {
  let phone = normalizePhone(phoneInput)
  const namedRecord = options.customName ? getSession(options.customName) : null
  if (namedRecord && !getSession(phone)) phone = namedRecord.phone
  if (starting.has(phone)) return starting.get(phone)
  const task = (async () => {
    const current = getSession(phone) || namedRecord || { phone, customName: String(options.customName || phone) }
    if (runtimeConnected(current.phone)) return { phone: current.phone, pairingCode: '', socket: sockets.get(current.phone), record: getSession(current.phone) }
    const sessionPath = current.sessionPath || folderFor(current)
    const record = upsertSession({
      ...current,
      phone,
      customName: String(options.customName || current.customName || phone),
      ownerJid: String(options.ownerJid || current.ownerJid || ''),
      createdBy: String(options.createdBy || current.createdBy || options.ownerJid || ''),
      status: 'connecting',
      sessionPath
    })
    fs.mkdirSync(record.sessionPath, { recursive: true })
    const { state, saveCreds } = await useMultiFileAuthState(record.sessionPath)
    const { version } = await fetchLatestBaileysVersion()
    const store = makeInMemoryStore({ logger })
    const sock = makeWASocket({
      version, logger, auth: state, printQRInTerminal: false,
      browser: Browsers.ubuntu(`Elynn-${record.customName || phone}`),
      markOnlineOnConnect: true, syncFullHistory: false, connectTimeoutMs: 60_000,
      keepAliveIntervalMs: 15_000, emitOwnEvents: true,
      getMessage: async key => (await store.loadMessage(key.remoteJid, key.id))?.message || undefined
    })
    store.bind(sock.ev)
    sock.store = store
    attachRentalHooks(sock)
    startRentalSweeper()
    sockets.set(phone, sock)
    registerSocket(`session:${phone}`, sock, { phone, customName: record.customName, type: 'secondary', connected: false })
    sock.ev.on('creds.update', saveCreds)
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return
      for (const message of messages || []) {
        if (!message?.message) continue
        if (isAutoreadEnabled()) sock.readMessages([message.key]).catch(() => {})
        const jid = message?.key?.remoteJid || 'unknown'
        const queueKey = `${phone}:${jid}`
        const previous = commandQueues.get(queueKey) || Promise.resolve()
        const generation = commandQueueGeneration
        const task = previous.catch(() => {}).then(() => generation === commandQueueGeneration ? processCommand(sock, message) : undefined)
        commandQueues.set(queueKey, task)
        task.finally(() => { if (commandQueues.get(queueKey) === task) commandQueues.delete(queueKey) }).catch(() => {})
      }
    })
    sock.ev.on('connection.update', update => {
      if (update.connection === 'open') {
        updateSocketState(`session:${phone}`, true, { phone, customName: record.customName })
        upsertSession({ ...(getSession(phone) || record), status: 'connected', connectedAt: new Date().toISOString(), jid: sock.user?.id || '' })
      }
      if (update.connection === 'close') {
        if (deleting.has(phone) || !getSession(phone)) return
        const statusCode = update.lastDisconnect?.error?.output?.statusCode
        const loggedOut = statusCode === DisconnectReason.loggedOut
        updateSocketState(`session:${phone}`, false, { lastDisconnectCode: statusCode })
        upsertSession({ ...(getSession(phone) || record), status: loggedOut ? 'logged_out' : 'disconnected' })
        sockets.delete(phone)
        if (!loggedOut && options.autoReconnect !== false) setTimeout(() => startSession(phone, { autoReconnect: true }).catch(() => {}), 5_000).unref?.()
      }
    })
    let pairingCode = ''
    if (!state.creds.registered) {
      await new Promise(resolve => setTimeout(resolve, 1_500))
      pairingCode = await sock.requestPairingCode(phone)
      upsertSession({ ...record, status: 'pairing', pairingRequestedAt: new Date().toISOString() })
    }
    return { phone, pairingCode, socket: sock, record: getSession(phone) }
  })().finally(() => starting.delete(phone))
  starting.set(phone, task)
  return task
}


export function clearSessionCommandQueues() {
  const total = commandQueues.size
  commandQueueGeneration++
  commandQueues.clear()
  return total
}

export async function restoreSessions() {
  const records = listSessions().filter(s => !['deleted', 'logged_out', 'pairing'].includes(s.status))
  return Promise.allSettled(records.map(s => startSession(s.phone, { autoReconnect: true })))
}
export function getSessionStatus(phoneInput) {
  const phone = normalizePhone(phoneInput); const record = getSession(phone)
  const connected = runtimeConnected(phone)
  return { ...record, phone, connected, status: connected ? 'connected' : (record?.status || 'not_found') }
}
export function listRuntimeSessions() {
  const extras = listSessions().map(s => getSessionStatus(s.phone))
  const main = getActiveSockets().find(item => item.id === 'main')
  return [{ phone: String(main?.meta?.jid || '').split('@')[0].split(':')[0] || config.botNumber, customName: 'main', status: main?.connected ? 'connected' : 'disconnected', connected: Boolean(main?.connected), primary: true }, ...extras]
}
export async function deleteSession(phoneOrName) {
  const record = getSession(phoneOrName); if (!record) throw new Error('Session tidak ditemukan')
  const sock = sockets.get(record.phone)
  deleting.add(record.phone)
  try {
    try { await sock?.logout?.() } catch { try { sock?.end?.(new Error('Session deleted')) } catch {} }
    sockets.delete(record.phone); unregisterSocket(`session:${record.phone}`)
    if (record.sessionPath && fs.existsSync(record.sessionPath)) fs.rmSync(record.sessionPath, { recursive: true, force: true })
    removeSession(record.phone)
    return record
  } finally {
    deleting.delete(record.phone)
  }
}
export function setSessionName(phoneOrName, customName) {
  const record = renameSession(phoneOrName, customName)
  updateSocketState(`session:${record.phone}`, Boolean(sockets.get(record.phone)?.user), { customName })
  return record
}
export default { startSession, restoreSessions, getSessionStatus, listRuntimeSessions, deleteSession, setSessionName, clearSessionCommandQueues }
