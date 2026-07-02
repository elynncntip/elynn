//---------------------[ DATABASE: GUILD ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'fs'
import { randomUUID } from 'crypto'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/guild.json`
const TMP_PATH = `${DB_PATH}.tmp`
const MAX_MEMBERS = 30
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

function blank() { return { guilds: {}, invites: {} } }
function normalizeGuild(id, value = {}) {
  const guild = value && typeof value === 'object' ? value : {}
  return {
    id,
    name: String(guild.name || 'Unnamed Guild').slice(0, 32),
    owner: String(guild.owner || ''),
    members: Array.isArray(guild.members) ? [...new Set(guild.members.filter(Boolean))] : [],
    vault: Math.max(0, Number(guild.vault || 0)),
    wars: Math.max(0, Number(guild.wars || 0)),
    wins: Math.max(0, Number(guild.wins || 0)),
    losses: Math.max(0, Number(guild.losses || 0)),
    raidClears: Math.max(0, Number(guild.raidClears || 0)),
    lastWar: Math.max(0, Number(guild.lastWar || 0)),
    lastRaid: Math.max(0, Number(guild.lastRaid || 0)),
    createdAt: Math.max(0, Number(guild.createdAt || Date.now())),
    updatedAt: Math.max(0, Number(guild.updatedAt || 0))
  }
}
function loadDB() {
  if (!existsSync(DB_PATH)) { const data = blank(); writeFileSync(DB_PATH, JSON.stringify(data, null, 2)); return data }
  try {
    const raw = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    const data = { guilds: raw.guilds || {}, invites: raw.invites || {} }
    let changed = false
    for (const [id, guild] of Object.entries(data.guilds)) {
      const next = normalizeGuild(id, guild)
      if (!next.owner && next.members.length) next.owner = next.members[0]
      if (next.owner && !next.members.includes(next.owner)) next.members.unshift(next.owner)
      if (JSON.stringify(next) !== JSON.stringify(guild)) { data.guilds[id] = next; changed = true }
    }
    const now = Date.now(), retention = 30 * 24 * 60 * 60 * 1000
    for (const [id, invite] of Object.entries(data.invites)) {
      if (!invite || typeof invite !== 'object') { delete data.invites[id]; changed = true; continue }
      if (invite.status === 'pending' && Number(invite.expiresAt || 0) <= now) {
        invite.status = 'expired'; invite.respondedAt = now; changed = true
      }
      const ended = Number(invite.respondedAt || 0)
      if (invite.status !== 'pending' && ended > 0 && now - ended > retention) {
        delete data.invites[id]; changed = true
      }
    }
    if (changed) saveDB(data)
    return data
  } catch { return blank() }
}
function saveDB(data) { writeFileSync(TMP_PATH, JSON.stringify(data, null, 2)); renameSync(TMP_PATH, DB_PATH) }
function slugName(name) { return String(name || '').trim().replace(/\s+/g, ' ').slice(0, 32) }

export function getGuild(id) { return loadDB().guilds[id] || null }
export function getUserGuild(jid) {
  return Object.values(loadDB().guilds).find(g => Array.isArray(g.members) && g.members.includes(jid)) || null
}
export function createGuild(owner, name) {
  const data = loadDB()
  if (Object.values(data.guilds).some(g => g.members.includes(owner))) return { ok: false, reason: 'already' }
  const cleanName = slugName(name)
  if (cleanName.length < 3) return { ok: false, reason: 'name' }
  if (Object.values(data.guilds).some(g => g.name.toLowerCase() === cleanName.toLowerCase())) return { ok: false, reason: 'taken' }
  const id = `G-${randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`
  data.guilds[id] = normalizeGuild(id, { name: cleanName, owner, members: [owner], createdAt: Date.now() })
  saveDB(data)
  return { ok: true, guild: data.guilds[id] }
}
export function createInvite(guildId, inviter, target, ttl = 10 * 60 * 1000) {
  const data = loadDB(); const guild = data.guilds[guildId]
  if (!guild || guild.owner !== inviter) return { ok: false, reason: 'owner' }
  if (guild.members.length >= MAX_MEMBERS) return { ok: false, reason: 'full' }
  if (Object.values(data.guilds).some(g => g.members.includes(target))) return { ok: false, reason: 'joined' }
  const existing = Object.values(data.invites).find(i => i.guildId === guildId && i.target === target && i.status === 'pending' && i.expiresAt > Date.now())
  if (existing) return { ok: false, reason: 'pending', invite: existing }
  const id = `GI-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`
  data.invites[id] = { id, guildId, inviter, target, status: 'pending', createdAt: Date.now(), expiresAt: Date.now() + ttl }
  saveDB(data); return { ok: true, invite: data.invites[id], guild }
}
export function getInvite(id) { return loadDB().invites[id] || null }
export function setInviteMessage(id, key) {
  const data = loadDB(); const invite = data.invites[id]
  if (!invite) return null
  invite.messageKey = key; saveDB(data); return invite
}
export function cancelInvite(id, inviter) {
  const data = loadDB(); const invite = data.invites[id]
  if (!invite || invite.inviter !== inviter || invite.status !== 'pending') return false
  invite.status = 'cancelled'; invite.respondedAt = Date.now(); saveDB(data); return true
}
export function respondInvite(id, target, accept) {
  const data = loadDB(); const invite = data.invites[id]
  if (!invite || invite.target !== target || invite.status !== 'pending') return { ok: false, reason: 'invalid' }
  if (invite.expiresAt <= Date.now()) { invite.status = 'expired'; saveDB(data); return { ok: false, reason: 'expired' } }
  if (!accept) { invite.status = 'declined'; invite.respondedAt = Date.now(); saveDB(data); return { ok: true, accepted: false, invite } }
  if (Object.values(data.guilds).some(g => g.members.includes(target))) {
    invite.status = 'invalid'; invite.respondedAt = Date.now(); saveDB(data)
    return { ok: false, reason: 'joined' }
  }
  const guild = data.guilds[invite.guildId]
  if (!guild || guild.owner !== invite.inviter) {
    invite.status = 'invalid'; invite.respondedAt = Date.now(); saveDB(data)
    return { ok: false, reason: 'missing' }
  }
  if (guild.members.length >= MAX_MEMBERS) {
    invite.status = 'invalid'; invite.respondedAt = Date.now(); saveDB(data)
    return { ok: false, reason: 'full' }
  }
  guild.members.push(target); invite.status = 'accepted'; invite.respondedAt = Date.now(); saveDB(data)
  return { ok: true, accepted: true, invite, guild }
}
export function leaveGuild(jid) {
  const data = loadDB(); const guild = Object.values(data.guilds).find(g => g.members.includes(jid))
  if (!guild) return { ok: false, reason: 'none' }
  if (guild.owner === jid) {
    for (const invite of Object.values(data.invites)) {
      if (invite.guildId === guild.id && invite.status === 'pending') invite.status = 'invalid'
    }
    if (guild.members.length === 1) { delete data.guilds[guild.id]; saveDB(data); return { ok: true, disbanded: true, guild } }
    guild.members = guild.members.filter(m => m !== jid); guild.owner = guild.members[0]; saveDB(data); return { ok: true, transferred: true, guild }
  }
  guild.members = guild.members.filter(m => m !== jid); saveDB(data); return { ok: true, guild }
}
export function kickMember(owner, target) {
  const data = loadDB(); const guild = Object.values(data.guilds).find(g => g.owner === owner)
  if (!guild) return { ok: false, reason: 'owner' }
  if (target === owner) return { ok: false, reason: 'self' }
  if (!guild.members.includes(target)) return { ok: false, reason: 'member' }
  guild.members = guild.members.filter(m => m !== target); saveDB(data); return { ok: true, guild }
}
export function listGuilds() { return Object.values(loadDB().guilds) }
export default { getGuild, getUserGuild, createGuild, createInvite, getInvite, setInviteMessage, cancelInvite, respondInvite, leaveGuild, kickMember, listGuilds, updateGuild, addGuildVault }

export function updateGuild(id, patch = {}) {
  const data = loadDB(); const guild = data.guilds[id]
  if (!guild) return null
  data.guilds[id] = { ...guild, ...patch, id: guild.id, owner: guild.owner, members: guild.members, updatedAt: Date.now() }
  saveDB(data); return data.guilds[id]
}
export function addGuildVault(id, amount) {
  const data = loadDB(); const guild = data.guilds[id]
  if (!guild) return null
  guild.vault = Math.max(0, Number(guild.vault || 0) + Number(amount || 0)); guild.updatedAt = Date.now()
  saveDB(data); return guild.vault
}
