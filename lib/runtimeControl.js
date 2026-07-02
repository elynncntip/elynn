//---------------------[ LIB: RUNTIME CONTROL ] -----------------------\\

import os from 'node:os'

const runtime = globalThis.__elynnRuntimeControl || {
  sockets: new Map(),
  clearQueues: null,
  startedAt: Date.now(),
  cpuSample: { usage: process.cpuUsage(), at: process.hrtime.bigint() }
}
globalThis.__elynnRuntimeControl = runtime

export function registerSocket(id, socket, meta = {}) {
  runtime.sockets.set(String(id), { socket, meta: { ...meta }, connected: Boolean(meta.connected), updatedAt: Date.now() })
}

export function updateSocketState(id, connected, patch = {}) {
  const key = String(id)
  const current = runtime.sockets.get(key) || { socket: null, meta: {} }
  runtime.sockets.set(key, {
    ...current,
    connected: Boolean(connected),
    meta: { ...(current.meta || {}), ...patch },
    updatedAt: Date.now()
  })
}

export function unregisterSocket(id) {
  runtime.sockets.delete(String(id))
}

export function getActiveSockets() {
  return [...runtime.sockets.entries()].map(([id, entry]) => ({ id, ...entry }))
}

export function getPrimarySocket() {
  const main = runtime.sockets.get('main')
  if (main?.connected && main.socket) return main.socket
  return getActiveSockets().find(item => item.connected && item.socket)?.socket || null
}


export function setQueueClearer(fn) {
  runtime.clearQueues = typeof fn === 'function' ? fn : null
}

export function clearCommandQueues() {
  return runtime.clearQueues ? runtime.clearQueues() : 0
}


export async function broadcastToAllGroups(text) {
  const body = String(text || '').trim()
  if (!body) throw new Error('Pesan broadcast kosong')
  const candidates = new Map()
  let socketFailures = 0
  for (const entry of getActiveSockets().filter(item => item.connected && item.socket)) {
    try {
      const groups = await entry.socket.groupFetchAllParticipating()
      for (const jid of Object.keys(groups || {})) {
        const list = candidates.get(jid) || []
        list.push(entry.socket)
        candidates.set(jid, list)
      }
    } catch { socketFailures++ }
  }
  let sent = 0, failed = 0
  for (const [jid, sockets] of candidates) {
    let delivered = false
    for (const socket of sockets) {
      try { await socket.sendMessage(jid, { text: body }); delivered = true; break } catch {}
    }
    if (delivered) sent++; else failed++
  }
  return { sent, failed, total: sent + failed, socketFailures }
}

export function getRuntimeStats() {
  const nowUsage = process.cpuUsage()
  const nowTime = process.hrtime.bigint()
  const elapsedMicros = Number(nowTime - runtime.cpuSample.at) / 1000
  const usedMicros = (nowUsage.user - runtime.cpuSample.usage.user) + (nowUsage.system - runtime.cpuSample.usage.system)
  const cores = Math.max(1, os.cpus()?.length || 1)
  const cpuPercent = elapsedMicros > 0 ? Math.min(100, (usedMicros / elapsedMicros / cores) * 100) : 0
  runtime.cpuSample = { usage: nowUsage, at: nowTime }
  const memory = process.memoryUsage()
  return {
    startedAt: runtime.startedAt,
    uptimeSeconds: process.uptime(),
    cpuPercent,
    loadAverage: os.loadavg(),
    memory,
    nodeVersion: process.version,
    platform: `${process.platform}/${process.arch}`,
    activeConnections: getActiveSockets().filter(item => item.connected).length,
    totalSockets: runtime.sockets.size
  }
}

export default { registerSocket, updateSocketState, unregisterSocket, getActiveSockets, getPrimarySocket, setQueueClearer, clearCommandQueues, broadcastToAllGroups, getRuntimeStats }
