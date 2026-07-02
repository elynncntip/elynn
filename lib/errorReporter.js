//---------------------[ LIB: ERROR REPORTER ] -----------------------\\

import config, { normalizePhoneNumber } from '../settings/settings.js'

const lastReports = globalThis.__elynnErrorReportDedupe || new Map()
globalThis.__elynnErrorReportDedupe = lastReports
const WINDOW_MS = 60_000

function compactMessage(error) {
  return String(error?.message || error || 'Unknown error').replace(/\s+/g, ' ').trim().slice(0, 500)
}

export function reportCommandError(sock, { command = 'unknown', sender = '', jid = '', error }) {
  try {
    const message = compactMessage(error)
    const key = `${String(command).toLowerCase()}:${message}`
    const now = Date.now()
    if (now - Number(lastReports.get(key) || 0) < WINDOW_MS) return false
    lastReports.set(key, now)

    const owner = normalizePhoneNumber(config.ownerNumber?.[0])
    if (!owner || !sock?.sendMessage) return false
    const ownerJid = `${owner}@s.whatsapp.net`
    const time = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'medium'
    }).format(new Date(now))
    const text = [
      '⚠️ *ELYNN ERROR REPORT*',
      `Command: ${command || 'unknown'}`,
      `User: ${sender || '-'}`,
      `Chat: ${jid || '-'}`,
      `Error: ${message}`,
      `Waktu: ${time}`
    ].join('\n')
    Promise.resolve(sock.sendMessage(ownerJid, { text })).catch(() => {})
    return true
  } catch {
    return false
  }
}

setInterval(() => {
  const cutoff = Date.now() - WINDOW_MS * 10
  for (const [key, value] of lastReports) if (value < cutoff) lastReports.delete(key)
}, WINDOW_MS * 5).unref?.()

export default reportCommandError
