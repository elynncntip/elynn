//---------------------[ DATABASE: WEREWOLF ] -----------------------\\

import axios from 'axios'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { config } from '../settings/settings.js'
import { applyLevelPenalty } from './rpg.js'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/werewolf.json`
const TMP_PATH = `${DB_PATH}.tmp`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

let transport = null
const phaseTimers = new Map()
const warningTimers = new Map()
let pendingLobbyCreations = 0
const pendingLobbyHosts = new Set()

function defaultDB() {
  return { sessions: {}, hostCooldowns: {} }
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

function key(jid) {
  return String(jid || '').trim().toLowerCase().replace(/:\d+@/, '@')
}

function sameJid(a, b) {
  return Boolean(a && b && key(a) === key(b))
}

function now() { return Date.now() }
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)) }
function minPlayers() { return Math.min(10, Math.max(5, Number(config?.werewolf?.minPlayers || 5))) }
function maxPlayers() { return Math.min(10, Math.max(minPlayers(), Number(config?.werewolf?.maxPlayers || 10))) }
function lobbyMs() { return Math.max(30000, Number(config?.werewolf?.lobbyTimeoutMs || 120000)) }
function nightMs() { return Math.max(30000, Number(config?.werewolf?.nightTimeoutMs || 60000)) }
function discussionMs() { return Math.max(30000, Number(config?.werewolf?.discussionTimeoutMs || 120000)) }
function voteMs() { return Math.max(30000, Number(config?.werewolf?.voteTimeoutMs || 60000)) }
function cleanupMs() { return Math.max(5000, Number(config?.werewolf?.cleanupDelayMs || 45000)) }
function pmDelayMs() { return Math.max(500, Number(config?.werewolf?.pmDelayMs || 1500)) }
function maxConcurrentSessions() { return Math.max(1, Math.min(20, Number(config?.werewolf?.maxConcurrentSessions || 3))) }
function hostCooldownMs() { return Math.max(60000, Number(config?.werewolf?.hostCooldownMs || 15 * 60 * 1000)) }
function botPrefix() { return String(config?.prefix || '.') }

function userJid(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (raw.endsWith('@s.whatsapp.net')) return key(raw)
  const digits = raw.replace(/\D/g, '')
  return digits ? `${digits}@s.whatsapp.net` : ''
}

function bootstrapJidFor(hostJid) {
  const configured = config?.werewolf?.bootstrapJid || config?.ownerNumber?.[0] || ''
  const candidate = userJid(configured)
  return candidate && !sameJid(candidate, hostJid) ? candidate : ''
}

function getMutableSession(db, groupJid) {
  return db.sessions?.[String(groupJid)] || null
}

function saveSession(session) {
  const db = loadDB()
  db.sessions[String(session.groupJid)] = session
  saveDB(db)
  return session
}

function deleteSession(groupJid) {
  const db = loadDB()
  delete db.sessions[String(groupJid)]
  saveDB(db)
  clearTimers(groupJid)
}

function clearTimers(groupJid) {
  const id = String(groupJid)
  if (phaseTimers.has(id)) clearTimeout(phaseTimers.get(id))
  if (warningTimers.has(id)) clearTimeout(warningTimers.get(id))
  phaseTimers.delete(id)
  warningTimers.delete(id)
}

function alivePlayers(session) {
  return session.players.filter(player => player.isAlive)
}

function playerNumber(session, jid) {
  return session.players.findIndex(player => sameJid(player.jid, jid)) + 1
}

function getPlayer(session, jid) {
  return session.players.find(player => sameJid(player.jid, jid)) || null
}

function getTargetByNumber(session, value, aliveOnly = true) {
  const index = Number(value) - 1
  const player = Number.isInteger(index) ? session.players[index] : null
  if (!player || (aliveOnly && !player.isAlive)) return null
  return player
}

function mentionList(players) {
  return players.map(player => player.jid)
}

function playerList(session, aliveOnly = false) {
  return session.players
    .map((player, index) => ({ player, index: index + 1 }))
    .filter(({ player }) => !aliveOnly || player.isAlive)
    .map(({ player, index }) => {
      const pmState = session.phase === 'lobby' ? (player.pmReady ? ' • 📩' : ' • ⚠️ᴘᴍ') : ''
      return `${index}. @${player.jid.split('@')[0]} ${player.isAlive ? '🟢' : '⚫'}${pmState}`
    })
    .join('\n')
}

function shuffled(values) {
  const out = [...values]
  for (let index = out.length - 1; index > 0; index--) {
    const target = Math.floor(Math.random() * (index + 1))
    ;[out[index], out[target]] = [out[target], out[index]]
  }
  return out
}

function roleComposition(count) {
  const wolves = count >= 10 ? 3 : count >= 7 ? 2 : 1
  return [...Array(wolves).fill('werewolf'), 'seer', 'guardian', ...Array(Math.max(0, count - wolves - 2)).fill('villager')]
}

function roleLabel(role) {
  return ({ werewolf: 'WEREWOLF', seer: 'PENERAWANG', guardian: 'PELINDUNG', villager: 'WARGA DESA' })[role] || role
}

async function send(jid, content, options = {}) {
  if (!transport) throw new Error('Socket Werewolf belum siap')
  return transport.sendMessage(jid, content, options)
}

function errorText(error) {
  const response = error?.data || error?.response?.data || error?.output?.payload || {}
  return [
    error?.message,
    error?.name,
    error?.code,
    error?.status,
    error?.statusCode,
    response?.message,
    response?.error,
    response?.statusCode,
    JSON.stringify(response || {})
  ].filter(Boolean).join(' ').toLowerCase()
}

export function isWerewolfReachoutRestriction(error) {
  const text = errorText(error)
  return text.includes('account_reachout_restricted') ||
    text.includes('reachout_restricted') ||
    text.includes('reachout timelock') ||
    /(^|\D)463(\D|$)/.test(text)
}

function formatJakartaTime(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full',
    timeStyle: 'short'
  }).format(date)
}

export async function getWerewolfReachoutStatus() {
  if (!transport || typeof transport.fetchAccountReachoutTimelock !== 'function') {
    return { supported: false, isActive: false, timeEnforcementEnds: null, enforcementType: null }
  }
  try {
    const status = await transport.fetchAccountReachoutTimelock()
    return {
      supported: true,
      isActive: Boolean(status?.isActive),
      timeEnforcementEnds: status?.timeEnforcementEnds || null,
      enforcementType: status?.enforcementType ?? null
    }
  } catch (error) {
    console.warn('[WEREWOLF REACHOUT STATUS]', error?.message || error)
    return { supported: true, isActive: false, timeEnforcementEnds: null, enforcementType: null, checkFailed: true }
  }
}

function reachoutErrorMessage(status = null) {
  const end = formatJakartaTime(status?.timeEnforcementEnds)
  return `WhatsApp sedang membatasi akun bot untuk menjangkau akun atau membuat grup baru${end ? ` sampai *${end} WIB*` : ''}. Host wajib membuka private chat bot dan mengirim pesan terlebih dahulu, lalu ulangi *${botPrefix()}ww start* dari PC. Jika pembatasan masih aktif, tunggu sampai masa restriction berakhir.`
}

async function verifyPrivateReachability(jid, text) {
  try {
    await send(jid, { text })
    return { ok: true }
  } catch (error) {
    if (isWerewolfReachoutRestriction(error)) {
      const status = await getWerewolfReachoutStatus()
      return { ok: false, restricted: true, message: reachoutErrorMessage(status), error }
    }
    return { ok: false, restricted: false, message: error?.message || String(error), error }
  }
}

async function scheduleSession(groupJid) {
  const session = getWerewolfSession(groupJid)
  if (!session || session.phase === 'ended') return
  clearTimers(groupJid)
  const delay = Math.max(1000, Number(session.deadlineAt || now()) - now())
  phaseTimers.set(String(groupJid), setTimeout(() => {
    handlePhaseTimeout(groupJid).catch(error => console.error('[WEREWOLF TIMER]', error))
  }, delay))
  if (session.phase === 'day' && delay > 30000) {
    warningTimers.set(String(groupJid), setTimeout(() => {
      send(groupJid, { text: '> ⏳ ᴡᴀᴋᴛᴜ ᴅɪꜱᴋᴜꜱɪ ᴛɪɴɢɢᴀʟ *30 ᴅᴇᴛɪᴋ*.' }).catch(() => {})
    }, delay - 30000))
  }
}

async function handlePhaseTimeout(groupJid) {
  const session = getWerewolfSession(groupJid)
  if (!session) return
  if (session.phase === 'lobby') {
    if (!getPlayer(session, session.hostJid)) await cancelLobby(session, 'Host tidak masuk ke grup lobby sebelum batas waktu.')
    else if (session.players.length >= minPlayers()) await startWerewolfGame(groupJid, session.hostJid, true)
    else await cancelLobby(session, `Pemain belum mencapai minimum ${minPlayers()}.`)
  } else if (session.phase === 'night') {
    await resolveNight(groupJid)
  } else if (session.phase === 'day') {
    await beginVoting(groupJid)
  } else if (session.phase === 'vote') {
    await resolveVoting(groupJid)
  }
}

async function cancelLobby(session, reason) {
  await send(session.groupJid, { text: `乂 *𝗟𝗢𝗕𝗕𝗬 𝗗𝗜𝗕𝗔𝗧𝗔𝗟𝗞𝗔𝗡*\n\n⬡ ${reason}\n⬡ bot akan keluar dari grup ini.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜` }).catch(() => {})
  deleteSession(session.groupJid)
  await sleep(2500)
  if (session.bootstrapJid && !session.bootstrapRemoved) {
    await transport?.groupParticipantsUpdate?.(session.groupJid, [session.bootstrapJid], 'remove').catch(() => {})
  }
  await transport?.groupLeave(session.groupJid).catch(() => {})
}

export function setWerewolfTransport(sock) {
  transport = sock
  for (const session of Object.values(loadDB().sessions || {})) {
    if (!session?.groupJid) continue
    if (session.phase !== 'ended') {
      scheduleSession(session.groupJid).catch(() => {})
      continue
    }
    const delay = Math.max(1000, Number(session.deadlineAt || now()) - now())
    phaseTimers.set(String(session.groupJid), setTimeout(async () => {
      deleteSession(session.groupJid)
      if (session.bootstrapJid && !session.bootstrapRemoved) {
        await transport?.groupParticipantsUpdate?.(session.groupJid, [session.bootstrapJid], 'remove').catch(() => {})
      }
      await transport?.groupLeave(session.groupJid).catch(() => {})
    }, delay))
  }
}

export function getWerewolfSession(groupJid) {
  return loadDB().sessions?.[String(groupJid)] || null
}

export function findWerewolfSessionByPlayer(jid, activeOnly = true) {
  return Object.values(loadDB().sessions || {}).find(session =>
    (!activeOnly || session.phase !== 'ended') && (sameJid(session.hostJid, jid) || session.players?.some(player => sameJid(player.jid, jid)))
  ) || null
}

export async function createWerewolfLobby({ hostJid, hostName, originJid }) {
  if (!transport) throw new Error('Socket WhatsApp belum siap')
  if (!String(hostJid || '').endsWith('@s.whatsapp.net')) {
    throw new Error(`JID host belum berhasil dinormalisasi ke nomor WhatsApp. Jalankan *${botPrefix()}ww start* dari private chat bot agar nomor host dapat dikenali dengan benar`)
  }
  const hostKey = key(hostJid)
  if (pendingLobbyHosts.has(hostKey)) throw new Error('Pembuatan lobby untuk akun ini masih diproses')

  const existing = Object.values(loadDB().sessions || {}).find(session =>
    session?.phase !== 'ended' && (sameJid(session.hostJid, hostJid) || session.players?.some(player => sameJid(player.jid, hostJid)))
  )
  if (existing) throw new Error(`Kamu masih menjadi host/pemain di sesi ${existing.groupJid}`)

  const db = loadDB()
  const activeSessions = Object.values(db.sessions || {}).filter(session => session?.phase && session.phase !== 'ended')
  if (activeSessions.length + pendingLobbyCreations >= maxConcurrentSessions()) {
    throw new Error(`Batas ${maxConcurrentSessions()} sesi Werewolf aktif sedang penuh. Tunggu salah satu sesi selesai`)
  }

  const cutoff = now() - Math.max(hostCooldownMs() * 4, 24 * 60 * 60 * 1000)
  db.hostCooldowns = Object.fromEntries(
    Object.entries(db.hostCooldowns || {}).filter(([, timestamp]) => Number(timestamp) >= cutoff)
  )
  const last = Number(db.hostCooldowns?.[hostKey] || 0)
  if (now() - last < hostCooldownMs()) {
    const remaining = Math.ceil((hostCooldownMs() - (now() - last)) / 60000)
    throw new Error(`Pembuatan lobby dibatasi. Coba lagi sekitar ${remaining} menit`)
  }

  const sessionNo = String(now()).slice(-6)
  const subject = `Elynn Werewolf • ${sessionNo}`
  let groupJid = ''
  let session = null
  let inviteCode = ''
  let persisted = false
  let bootstrapJid = ''
  let createdWithBootstrap = false
  let pmProbe = { ok: false, restricted: false, message: '' }

  pendingLobbyCreations += 1
  pendingLobbyHosts.add(hostKey)
  try {
    const waCheck = typeof transport.onWhatsApp === 'function'
      ? await transport.onWhatsApp(hostJid).catch(() => null)
      : null
    if (Array.isArray(waCheck) && waCheck.length && !waCheck.some(item => item?.exists !== false)) {
      throw new Error('Nomor host tidak terdaftar di WhatsApp atau tidak dapat diverifikasi oleh socket')
    }

    pmProbe = await verifyPrivateReachability(hostJid,
      '> 🐺 ʙᴏᴛ ꜱᴇᴅᴀɴɢ ᴍᴇɴʏɪᴀᴘᴋᴀɴ ʟᴏʙʙʏ ᴡᴇʀᴇᴡᴏʟꜰ. ᴘᴇꜱᴀɴ ɪɴɪ ᴊᴜɢᴀ ᴍᴇᴍᴀꜱᴛɪᴋᴀɴ ʀᴏʟᴇ ʀᴀʜᴀꜱɪᴀ ɴᴀɴᴛɪ ʙɪꜱᴀ ᴅɪᴋɪʀɪᴍ.'
    )

    try {
      let metadata
      try {
        metadata = await transport.groupCreate(subject, [hostJid])
      } catch (firstError) {
        if (!isWerewolfReachoutRestriction(firstError)) throw firstError
        bootstrapJid = bootstrapJidFor(hostJid)
        if (!bootstrapJid) {
          const status = await getWerewolfReachoutStatus()
          throw new Error(reachoutErrorMessage(status))
        }
        try {
          metadata = await transport.groupCreate(subject, [bootstrapJid])
          createdWithBootstrap = true
        } catch (fallbackError) {
          if (isWerewolfReachoutRestriction(fallbackError)) {
            const status = await getWerewolfReachoutStatus()
            throw new Error(`${reachoutErrorMessage(status)} Fallback bootstrap juga ditolak WhatsApp.`)
          }
          throw fallbackError
        }
      }

      groupJid = String(metadata?.id || '')
      if (!groupJid) throw new Error('Baileys tidak mengembalikan ID grup')

      await transport.groupUpdateDescription(
        groupJid,
        '🐺 Grup sesi Werewolf otomatis ElynnBot. Maksimal 10 pemain. Grup akan ditinggalkan bot setelah permainan selesai.'
      ).catch(() => {})
      await transport.groupSettingUpdate?.(groupJid, 'locked').catch(() => {})

      const imageUrl = String(config?.werewolf?.profileImageUrl || '').trim()
      if (imageUrl) {
        try {
          const response = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 20000 })
          await transport.updateProfilePicture(groupJid, Buffer.from(response.data))
        } catch (error) {
          console.warn('[WEREWOLF PROFILE]', error?.message || error)
        }
      }

      inviteCode = await transport.groupInviteCode(groupJid)
      if (!inviteCode) throw new Error('Link undangan grup gagal dibuat')

      session = {
        groupJid,
        originJid,
        hostJid,
        bootstrapJid: createdWithBootstrap ? bootstrapJid : '',
        bootstrapRemoved: !createdWithBootstrap,
        inviteCode,
        inviteRevoked: false,
        phase: 'lobby',
        day: 0,
        players: createdWithBootstrap ? [] : [{
          jid: hostJid,
          name: hostName || hostJid.split('@')[0],
          role: null,
          isAlive: true,
          pmReady: pmProbe.ok,
          joinedAt: now()
        }],
        nightActions: { guardianTarget: null, wolfVotes: {}, seerTargets: {} },
        previousGuardianTarget: null,
        votes: {},
        createdAt: now(),
        deadlineAt: now() + lobbyMs()
      }
      db.sessions[groupJid] = session
      db.hostCooldowns = { ...(db.hostCooldowns || {}), [hostKey]: now() }
      saveDB(db)
      persisted = true
    } catch (error) {
      if (groupJid && !persisted) {
        if (bootstrapJid) await transport.groupParticipantsUpdate?.(groupJid, [bootstrapJid], 'remove').catch(() => {})
        await transport.groupLeave(groupJid).catch(() => {})
      }
      if (isWerewolfReachoutRestriction(error)) {
        const status = await getWerewolfReachoutStatus()
        throw new Error(reachoutErrorMessage(status))
      }
      throw error
    }
  } finally {
    pendingLobbyCreations = Math.max(0, pendingLobbyCreations - 1)
    pendingLobbyHosts.delete(hostKey)
  }

  await scheduleSession(groupJid).catch(error => console.warn('[WEREWOLF SCHEDULE]', error?.message || error))

  const link = `https://chat.whatsapp.com/${inviteCode}`
  const bootstrapNote = createdWithBootstrap
    ? `\n⬡ Mode fallback aktif: host harus masuk lewat link; akun bootstrap akan dikeluarkan otomatis setelah host bergabung.`
    : ''
  const pmNote = !pmProbe.ok
    ? `\n⬡ Host belum siap menerima PM. Buka PC bot, kirim *${botPrefix()}ping*, lalu ketik *${botPrefix()}wwjoin* setelah masuk lobby.`
    : ''
  const text = `乂 *𝗪𝗘𝗥𝗘𝗪𝗢𝗟𝗙 𝗟𝗢𝗕𝗕𝗬*

╭─[ ✦ *𝗦𝗘𝗦𝗦𝗜𝗢𝗡 ${sessionNo}* ]
│ ⬡ ʜᴏꜱᴛ : @${hostJid.split('@')[0]}
│ ⬡ ᴍɪɴ : ${minPlayers()} pemain
│ ⬡ ᴍᴀx : ${maxPlayers()} pemain
│ ⬡ ᴛɪᴍᴇ : ${Math.floor(lobbyMs() / 1000)} detik
╰─⬣

⬡ Join melalui link berikut:
${link}

⬡ Setelah cukup pemain, host ketik *${botPrefix()}wwgo* di grup game.
⬡ Semua pemain wajib membuka PC bot agar role rahasia dapat dikirim.${bootstrapNote}${pmNote}

𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
  await send(originJid, { text, mentions: [hostJid] }).catch(error => console.warn('[WEREWOLF ORIGIN NOTICE]', error?.message || error))
  if (!sameJid(originJid, hostJid) && pmProbe.ok) {
    await send(hostJid, { text }).catch(error => console.warn('[WEREWOLF HOST NOTICE]', error?.message || error))
  }
  await send(groupJid, {
    text: `乂 *𝗟𝗢𝗕𝗕𝗬 𝗪𝗘𝗥𝗘𝗪𝗢𝗟𝗙*

⬡ Setiap anggota yang masuk otomatis terdaftar.
⬡ Maksimal *${maxPlayers()} pemain*.
⬡ Ikon 📩 berarti PM siap; ⚠️ᴘᴍ berarti pemain harus chat bot di PC.
⬡ Host dapat memulai dengan *${botPrefix()}wwgo*.

𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
  }).catch(error => console.warn('[WEREWOLF GROUP NOTICE]', error?.message || error))
  return { session, link, createdWithBootstrap }
}

export async function registerWerewolfJoin(groupJid, jid, name = '') {
  const db = loadDB()
  const session = getMutableSession(db, groupJid)
  if (!session) return { handled: false }
  if (session.bootstrapJid && sameJid(session.bootstrapJid, jid) && !sameJid(session.hostJid, jid)) {
    return { handled: true, bootstrap: true }
  }
  if (session.phase !== 'lobby') {
    await transport?.groupParticipantsUpdate(groupJid, [jid], 'remove').catch(() => {})
    return { handled: true, locked: true }
  }

  const existingPlayer = session.players.find(player => sameJid(player.jid, jid))
  if (existingPlayer) {
    const probe = await verifyPrivateReachability(jid, '> 📩 ᴘᴍ ᴡᴇʀᴇᴡᴏʟꜰ ᴛᴇʀʜᴜʙᴜɴɢ. ʀᴏʟᴇ ʀᴀʜᴀꜱɪᴀ ᴀᴋᴀɴ ᴅɪᴋɪʀɪᴍ ᴋᴇ ꜱɪɴɪ.')
    existingPlayer.pmReady = probe.ok
    if (name) existingPlayer.name = name
    db.sessions[groupJid] = session
    saveDB(db)
    return { handled: true, duplicate: true, pmReady: probe.ok, pmError: probe.message || '' }
  }

  const otherSession = Object.values(db.sessions || {}).find(item =>
    item?.groupJid !== groupJid && item?.phase !== 'ended' && (sameJid(item?.hostJid, jid) || item?.players?.some(player => sameJid(player.jid, jid)))
  )
  if (otherSession) {
    await transport?.groupParticipantsUpdate(groupJid, [jid], 'remove').catch(() => {})
    return { handled: true, otherSession: otherSession.groupJid }
  }
  if (session.players.length >= maxPlayers()) {
    await transport?.groupParticipantsUpdate(groupJid, [jid], 'remove').catch(() => {})
    return { handled: true, full: true }
  }

  const probe = await verifyPrivateReachability(jid, '> 📩 ᴋᴀᴍᴜ ᴛᴇʀᴅᴀꜰᴛᴀʀ ᴅɪ ʟᴏʙʙʏ ᴡᴇʀᴇᴡᴏʟꜰ. ᴘᴇꜱᴀɴ ɪɴɪ ᴍᴇᴍᴀꜱᴛɪᴋᴀɴ ʀᴏʟᴇ ʀᴀʜᴀꜱɪᴀ ʙɪꜱᴀ ᴅɪᴋɪʀɪᴍ.')
  session.players.push({ jid, name: name || jid.split('@')[0], role: null, isAlive: true, pmReady: probe.ok, joinedAt: now() })
  if (sameJid(jid, session.hostJid) && session.bootstrapJid && !session.bootstrapRemoved) {
    try {
      await transport?.groupParticipantsUpdate(groupJid, [session.bootstrapJid], 'remove')
      session.bootstrapRemoved = true
    } catch (error) {
      console.warn('[WEREWOLF BOOTSTRAP REMOVE]', error?.message || error)
    }
  }
  db.sessions[groupJid] = session
  saveDB(db)
  const count = session.players.length
  await send(groupJid, {
    text: `> 🐺 @${jid.split('@')[0]} ʙᴇʀɢᴀʙᴜɴɢ ᴋᴇ ʟᴏʙʙʏ. *${count}/${maxPlayers()}* ${probe.ok ? '📩' : '⚠️ᴘᴍ'}`,
    mentions: [jid]
  }).catch(() => {})
  if (!probe.ok) {
    await send(groupJid, {
      text: `> ⚠️ @${jid.split('@')[0]} ʙᴇʟᴜᴍ ʙɪꜱᴀ ᴍᴇɴᴇʀɪᴍᴀ ᴘᴍ. ʙᴜᴋᴀ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ ʙᴏᴛ, ᴋɪʀɪᴍ *${botPrefix()}ping*, ʟᴀʟᴜ ᴋᴇᴍʙᴀʟɪ ᴋᴇ ɢʀᴜᴘ ᴅᴀɴ ᴋᴇᴛɪᴋ *${botPrefix()}wwjoin*.`,
      mentions: [jid]
    }).catch(() => {})
  }
  if (count === maxPlayers() && !session.inviteRevoked) {
    await transport?.groupRevokeInvite(groupJid).catch(() => {})
    session.inviteRevoked = true
    saveSession(session)
    await send(groupJid, { text: `> 🔒 ᴋᴜᴏᴛᴀ ${maxPlayers()} ᴘᴇᴍᴀɪɴ ᴘᴇɴᴜʜ. ʟɪɴᴋ ɪɴᴠɪᴛᴇ ᴏᴛᴏᴍᴀᴛɪꜱ ᴅɪ-ʀᴇᴠᴏᴋᴇ.` }).catch(() => {})
  }
  return { handled: true, count, pmReady: probe.ok, pmError: probe.message || '' }
}

export async function startWerewolfGame(groupJid, actorJid, automatic = false) {
  const session = getWerewolfSession(groupJid)
  if (!session) throw new Error('Grup ini bukan grup sesi Werewolf buatan bot')
  if (session.phase !== 'lobby') throw new Error('Permainan sudah dimulai')
  if (!automatic && !sameJid(actorJid, session.hostJid)) throw new Error('Hanya host lobby yang dapat memulai permainan')
  if (!getPlayer(session, session.hostJid)) throw new Error('Host belum masuk dan terdaftar di grup lobby')
  if (session.players.length < minPlayers()) throw new Error(`Minimal ${minPlayers()} pemain diperlukan`)

  const pmFailures = []
  for (const player of session.players) {
    const probe = await verifyPrivateReachability(player.jid, '> 🎭 ᴘᴇᴍᴇʀɪᴋꜱᴀᴀɴ ᴘᴍ ᴡᴇʀᴇᴡᴏʟꜰ ʙᴇʀʜᴀꜱɪʟ. ʀᴏʟᴇ ʀᴀʜᴀꜱɪᴀ ᴀᴋᴀɴ ꜱᴇɢᴇʀᴀ ᴅɪᴋɪʀɪᴍ.')
    player.pmReady = probe.ok
    if (!probe.ok) pmFailures.push(player)
    await sleep(Math.min(pmDelayMs(), 900))
  }
  if (pmFailures.length) session.deadlineAt = now() + lobbyMs()
  saveSession(session)
  if (pmFailures.length) {
    await scheduleSession(groupJid)
    const names = pmFailures.map(player => `@${player.jid.split('@')[0]}`).join(', ')
    await send(groupJid, {
      text: `> ⚠️ ɢᴀᴍᴇ ʙᴇʟᴜᴍ ᴅɪᴍᴜʟᴀɪ. ᴘᴍ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴋɪʀɪᴍ ᴋᴇ ${names}. ᴍɪɴᴛᴀ ᴍᴇʀᴇᴋᴀ ᴄʜᴀᴛ ʙᴏᴛ ᴅɪ ᴘᴄ ᴅᴇɴɢᴀɴ *${botPrefix()}ping*, ʟᴀʟᴜ ᴋᴇᴛɪᴋ *${botPrefix()}wwjoin* ᴅɪ ɢʀᴜᴘ.`,
      mentions: pmFailures.map(player => player.jid)
    }).catch(() => {})
    throw new Error(`PM belum siap untuk ${pmFailures.length} pemain. Game tidak dimulai agar role tidak bocor atau hilang`)
  }

  const roles = shuffled(roleComposition(session.players.length))
  session.players = shuffled(session.players).map((player, index) => ({ ...player, role: roles[index], isAlive: true }))
  const wolves = session.players.filter(player => player.role === 'werewolf')
  const roleDeliveryFailures = []
  for (const player of session.players) {
    const number = playerNumber(session, player.jid)
    let detail = ''
    if (player.role === 'werewolf') detail = `Tugasmu menghabisi kubu baik. Teman serigala: ${wolves.filter(item => !sameJid(item.jid, player.jid)).map(item => `@${item.jid.split('@')[0]}`).join(', ') || 'tidak ada'}. Malam hari gunakan *${botPrefix()}wwkill <nomor>*.`
    if (player.role === 'seer') detail = `Setiap malam kamu dapat mengecek satu pemain. Gunakan *${botPrefix()}wwseer <nomor>* di private chat bot.`
    if (player.role === 'guardian') detail = `Setiap malam lindungi satu pemain dengan *${botPrefix()}wwprotect <nomor>*. Target yang sama tidak boleh dilindungi dua malam berturut-turut.`
    if (player.role === 'villager') detail = 'Temukan dan hukum Werewolf saat voting. Kamu tidak memiliki aksi malam.'
    try {
      await send(player.jid, {
        text: `乂 *𝗥𝗢𝗟𝗘 𝗥𝗔𝗛𝗔𝗦𝗜𝗔*

╭─[ ✦ *${roleLabel(player.role)}* ]
│ ⬡ ɴᴏᴍᴏʀ : ${number}
│ ⬡ ${detail}
╰─⬣

*Daftar pemain:*
${playerList(session)}

⚠️ Jangan bocorkan pesan ini.

𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`,
        mentions: mentionList(session.players)
      })
      player.pmReady = true
    } catch (error) {
      player.pmReady = false
      roleDeliveryFailures.push(player)
    }
    await sleep(pmDelayMs())
  }

  if (roleDeliveryFailures.length) {
    for (const player of session.players) player.role = null
    session.phase = 'lobby'
    session.day = 0
    session.deadlineAt = now() + lobbyMs()
    saveSession(session)
    await scheduleSession(groupJid)
    const names = roleDeliveryFailures.map(player => `@${player.jid.split('@')[0]}`).join(', ')
    await send(groupJid, {
      text: `> ❌ ᴘᴇᴍʙᴀɢɪᴀɴ ʀᴏʟᴇ ᴅɪʙᴀᴛᴀʟᴋᴀɴ ᴋᴀʀᴇɴᴀ ᴘᴍ ɢᴀɢᴀʟ ᴋᴇ ${names}. ʀᴏʟᴇ ʏᴀɴɢ ꜱᴇᴍᴘᴀᴛ ᴛᴇʀᴋɪʀɪᴍ ᴅɪᴀɴɢɢᴀᴘ ʙᴀᴛᴀʟ; ᴘᴇʀʙᴀɪᴋɪ ᴘᴍ ʟᴀʟᴜ ᴜʟᴀɴɢɪ *${botPrefix()}wwgo*.`,
      mentions: roleDeliveryFailures.map(player => player.jid)
    }).catch(() => {})
    throw new Error('Sebagian role gagal dikirim. Sesi dikembalikan ke lobby dengan aman')
  }

  session.phase = 'night'
  session.day = 1
  session.nightActions = { guardianTarget: null, wolfVotes: {}, seerTargets: {} }
  session.votes = {}
  session.deadlineAt = now() + nightMs()
  saveSession(session)
  await transport?.groupRevokeInvite(groupJid).catch(() => {})
  session.inviteRevoked = true
  saveSession(session)

  await send(groupJid, {
    text: `乂 *𝗠𝗔𝗟𝗔𝗠 𝗞𝗘-${session.day}* 🌙

⬡ Matahari terbenam. Semua warga tertidur.
⬡ Role khusus memiliki *${Math.floor(nightMs() / 1000)} detik* untuk bertindak melalui private chat bot.

𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
  })
  await scheduleSession(groupJid)
  return session
}

export function getWerewolfRole(jid) {
  const session = findWerewolfSessionByPlayer(jid)
  if (!session) return null
  const player = getPlayer(session, jid)
  return player ? { session, player, number: playerNumber(session, jid) } : null
}

export async function submitWerewolfNightAction(jid, action, targetNumber) {
  const session = findWerewolfSessionByPlayer(jid)
  if (!session) throw new Error('Kamu tidak sedang terdaftar dalam sesi Werewolf')
  if (session.phase !== 'night') throw new Error('Sekarang bukan fase malam')
  const actor = getPlayer(session, jid)
  if (!actor?.isAlive) throw new Error('Pemain mati tidak dapat menggunakan aksi')
  const target = getTargetByNumber(session, targetNumber, true)
  if (!target) throw new Error('Nomor target tidak valid atau pemain sudah mati')

  if (action === 'kill') {
    if (actor.role !== 'werewolf') throw new Error('Hanya Werewolf yang dapat memakai command ini')
    if (target.role === 'werewolf') throw new Error('Werewolf tidak dapat memangsa sesama serigala')
    session.nightActions.wolfVotes[key(actor.jid)] = target.jid
    saveSession(session)
    return `> 🐺 pilihan mangsa disimpan: pemain nomor *${targetNumber}*.`
  }
  if (action === 'protect') {
    if (actor.role !== 'guardian') throw new Error('Hanya Pelindung yang dapat memakai command ini')
    if (sameJid(session.previousGuardianTarget, target.jid)) throw new Error('Target yang sama tidak boleh dilindungi dua malam berturut-turut')
    session.nightActions.guardianTarget = target.jid
    saveSession(session)
    return `> 🛡️ perlindungan disimpan untuk pemain nomor *${targetNumber}*.`
  }
  if (action === 'seer') {
    if (actor.role !== 'seer') throw new Error('Hanya Penerawang yang dapat memakai command ini')
    if (session.nightActions.seerTargets[key(actor.jid)]) throw new Error('Kamu sudah memakai penerawangan pada malam ini')
    if (sameJid(actor.jid, target.jid)) throw new Error('Penerawang tidak perlu menerawang dirinya sendiri')
    session.nightActions.seerTargets[key(actor.jid)] = target.jid
    saveSession(session)
    return `> 🔮 pemain nomor *${targetNumber}* adalah *${target.role === 'werewolf' ? 'WEREWOLF' : 'BUKAN WEREWOLF'}*.`
  }
  throw new Error('Aksi malam tidak dikenal')
}

function chooseWolfTarget(session) {
  const choices = Object.values(session.nightActions?.wolfVotes || {}).filter(jid => getPlayer(session, jid)?.isAlive)
  if (!choices.length) return null
  const counts = new Map()
  for (const jid of choices) counts.set(key(jid), (counts.get(key(jid)) || 0) + 1)
  const highest = Math.max(...counts.values())
  const winners = [...counts.entries()].filter(([, count]) => count === highest).map(([jid]) => choices.find(item => key(item) === jid))
  return winners[Math.floor(Math.random() * winners.length)] || null
}

async function resolveNight(groupJid) {
  const session = getWerewolfSession(groupJid)
  if (!session || session.phase !== 'night') return
  const wolfTargetJid = chooseWolfTarget(session)
  const protectedJid = session.nightActions?.guardianTarget || null
  let victim = null
  if (wolfTargetJid && !sameJid(wolfTargetJid, protectedJid)) {
    victim = getPlayer(session, wolfTargetJid)
    if (victim) victim.isAlive = false
  }
  session.previousGuardianTarget = protectedJid
  session.nightActions = { guardianTarget: null, wolfVotes: {}, seerTargets: {} }
  saveSession(session)

  if (victim) {
    await send(groupJid, { text: `乂 *𝗠𝗔𝗧𝗔𝗛𝗔𝗥𝗜 𝗧𝗘𝗥𝗕𝗜𝗧* ☀️\n\n⬡ Warga menemukan @${victim.jid.split('@')[0]} telah tewas dengan luka cakar.\n⬡ Peran korban tetap dirahasiakan.`, mentions: [victim.jid] })
  } else {
    await send(groupJid, { text: '乂 *𝗠𝗔𝗧𝗔𝗛𝗔𝗥𝗜 𝗧𝗘𝗥𝗕𝗜𝗧* ☀️\n\n⬡ Tidak ada korban jiwa semalam.' })
  }
  if (await checkAndFinish(session)) return
  session.phase = 'day'
  session.deadlineAt = now() + discussionMs()
  saveSession(session)
  await send(groupJid, {
    text: `> 🗣️ ᴅɪꜱᴋᴜꜱɪ ᴅɪᴍᴜʟᴀɪ ꜱᴇʟᴀᴍᴀ *${Math.floor(discussionMs() / 1000)} ᴅᴇᴛɪᴋ*. ᴘᴇᴍᴀɪɴ ᴍᴀᴛɪ ᴍᴇɴᴊᴀᴅɪ ꜱᴘᴇᴄᴛᴀᴛᴏʀ.`
  })
  await scheduleSession(groupJid)
}

async function beginVoting(groupJid) {
  const session = getWerewolfSession(groupJid)
  if (!session || session.phase !== 'day') return
  session.phase = 'vote'
  session.votes = {}
  session.deadlineAt = now() + voteMs()
  saveSession(session)
  await send(groupJid, {
    text: `乂 *𝗙𝗔𝗦𝗘 𝗩𝗢𝗧𝗜𝗡𝗚* ⚖️\n\n${playerList(session, true)}\n\n⬡ Gunakan *${botPrefix()}wwvote <nomor>* atau *${botPrefix()}wwvote skip*.\n⬡ Vote dapat diubah sebelum waktu habis (${Math.floor(voteMs() / 1000)} detik).`,
    mentions: mentionList(alivePlayers(session))
  })
  await scheduleSession(groupJid)
}

export async function submitWerewolfVote(groupJid, voterJid, targetValue) {
  const session = getWerewolfSession(groupJid)
  if (!session) throw new Error('Grup ini bukan sesi Werewolf aktif')
  if (session.phase !== 'vote') throw new Error('Sekarang bukan fase voting')
  const voter = getPlayer(session, voterJid)
  if (!voter?.isAlive) throw new Error('Hanya pemain hidup yang dapat voting')
  const value = String(targetValue || '').toLowerCase()
  if (value === 'skip') session.votes[key(voter.jid)] = 'skip'
  else {
    const target = getTargetByNumber(session, value, true)
    if (!target) throw new Error('Nomor target tidak valid atau pemain sudah mati')
    if (sameJid(target.jid, voter.jid)) throw new Error('Kamu tidak dapat memilih diri sendiri')
    session.votes[key(voter.jid)] = target.jid
  }
  saveSession(session)
  const count = Object.keys(session.votes).length
  const total = alivePlayers(session).length
  if (count >= total) {
    setTimeout(() => resolveVoting(groupJid).catch(error => console.error('[WEREWOLF VOTE RESOLVE]', error)), 250)
  }
  return { count, total, value }
}

async function resolveVoting(groupJid) {
  const session = getWerewolfSession(groupJid)
  if (!session || session.phase !== 'vote') return
  const values = Object.values(session.votes || {})
  const counts = new Map()
  for (const value of values) counts.set(key(value), (counts.get(key(value)) || 0) + 1)
  let executed = null
  if (counts.size) {
    const highest = Math.max(...counts.values())
    const leaders = [...counts.entries()].filter(([, count]) => count === highest).map(([value]) => value)
    if (leaders.length === 1 && leaders[0] !== 'skip') {
      executed = getPlayer(session, leaders[0])
      if (executed) executed.isAlive = false
    }
  }
  if (executed) {
    await send(groupJid, { text: `> ⚖️ Warga mengeksekusi @${executed.jid.split('@')[0]}. Perannya tetap dirahasiakan.`, mentions: [executed.jid] })
  } else {
    await send(groupJid, { text: '> ⚖️ Voting berakhir seri atau mayoritas memilih skip. Tidak ada yang dieksekusi.' })
  }
  if (await checkAndFinish(session)) return
  session.phase = 'night'
  session.day += 1
  session.votes = {}
  session.nightActions = { guardianTarget: null, wolfVotes: {}, seerTargets: {} }
  const specialRoleCount = alivePlayers(session).filter(item => ['werewolf', 'seer', 'guardian'].includes(item.role)).length
  session.deadlineAt = now() + nightMs() + specialRoleCount * pmDelayMs() + 5000
  saveSession(session)
  await send(groupJid, { text: `乂 *𝗠𝗔𝗟𝗔𝗠 𝗞𝗘-${session.day}* 🌙\n\n⬡ Role khusus silakan melakukan aksi lewat private chat.\n⬡ Waktu: *${Math.floor(nightMs() / 1000)} detik*.` })
  await sendNightPrompts(session)
  session.deadlineAt = now() + nightMs()
  saveSession(session)
  await scheduleSession(groupJid)
}

async function sendNightPrompts(session) {
  for (const player of alivePlayers(session).filter(item => ['werewolf', 'seer', 'guardian'].includes(item.role))) {
    const command = player.role === 'werewolf' ? `${botPrefix()}wwkill <nomor>` : player.role === 'seer' ? `${botPrefix()}wwseer <nomor>` : `${botPrefix()}wwprotect <nomor>`
    await send(player.jid, { text: `> 🌙 giliran malam ke-${session.day}. Gunakan *${command}*.\n\n${playerList(session, true)}`, mentions: mentionList(alivePlayers(session)) }).catch(() => {})
    await sleep(pmDelayMs())
  }
}

async function checkAndFinish(session) {
  const alive = alivePlayers(session)
  const wolves = alive.filter(player => player.role === 'werewolf')
  const good = alive.filter(player => player.role !== 'werewolf')
  if (wolves.length === 0) {
    await finishGame(session, 'villager')
    return true
  }
  if (wolves.length >= good.length) {
    await finishGame(session, 'werewolf')
    return true
  }
  return false
}

async function finishGame(session, winner) {
  clearTimers(session.groupJid)
  session.phase = 'ended'
  session.winner = winner
  session.deadlineAt = now() + cleanupMs()
  saveSession(session)
  const roles = session.players.map((player, index) => `${index + 1}. @${player.jid.split('@')[0]} — *${roleLabel(player.role)}*`).join('\n')
  const headline = winner === 'villager' ? 'WARGA DESA MENANG' : 'WEREWOLF MENANG'
  await send(session.groupJid, {
    text: `乂 *${headline}* 🏆\n\n${winner === 'villager' ? 'Semua serigala telah musnah. Desa kembali damai.' : 'Jumlah serigala menyamai atau melebihi kubu baik.'}\n\n╭─[ ✦ *𝗥𝗢𝗟𝗘 𝗥𝗘𝗩𝗘𝗔𝗟* ]\n${roles}\n╰─⬣\n\n⬡ Bot akan meninggalkan grup bekas sesi dalam ${Math.floor(cleanupMs() / 1000)} detik.\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`,
    mentions: mentionList(session.players)
  })
  phaseTimers.set(String(session.groupJid), setTimeout(async () => {
    deleteSession(session.groupJid)
    if (session.bootstrapJid && !session.bootstrapRemoved) {
      await transport?.groupParticipantsUpdate?.(session.groupJid, [session.bootstrapJid], 'remove').catch(() => {})
    }
    await transport?.groupLeave(session.groupJid).catch(() => {})
  }, cleanupMs()))
}

export async function handleWerewolfParticipantUpdate({ groupJid, action, participants, author, botJid = '' }) {
  const session = getWerewolfSession(groupJid)
  if (!session || !['add', 'remove'].includes(action)) return false
  const normalizedParticipants = (participants || []).filter(jid =>
    jid && !sameJid(jid, botJid) && !(session.bootstrapJid && sameJid(jid, session.bootstrapJid) && !sameJid(jid, session.hostJid))
  )
  const botWasRemoved = action === 'remove' && (participants || []).some(jid => sameJid(jid, botJid))
  if (botWasRemoved) {
    deleteSession(groupJid)
    return true
  }
  if (action === 'add') {
    for (const jid of normalizedParticipants) {
      const result = await registerWerewolfJoin(groupJid, jid)
      if (result.locked) {
        await send(groupJid, { text: `> 🔒 @${jid.split('@')[0]} tidak dapat masuk karena permainan sudah dimulai.`, mentions: [jid] }).catch(() => {})
      } else if (result.otherSession) {
        await send(groupJid, { text: `> ⛔ @${jid.split('@')[0]} sudah terdaftar di sesi Werewolf lain.`, mentions: [jid] }).catch(() => {})
      }
    }
    return true
  }
  for (const jid of normalizedParticipants) {
    const current = getWerewolfSession(groupJid)
    if (!current) break
    const player = getPlayer(current, jid)
    if (!player) continue
    if (current.phase === 'lobby') {
      current.players = current.players.filter(item => !sameJid(item.jid, jid))
      if (sameJid(current.hostJid, jid)) {
        await cancelLobby(current, 'Host meninggalkan lobby.')
        continue
      }
      saveSession(current)
      continue
    }
    if (current.phase !== 'ended' && player.isAlive) {
      player.isAlive = false
      player.leftGame = true
      saveSession(current)
      const selfLeave = Boolean(author && sameJid(author, jid))
      if (selfLeave) {
        const updated = applyLevelPenalty(jid, { levels: 1, expLossRatio: 0.5 })
        await send(groupJid, { text: `> ⚠️ @${jid.split('@')[0]} keluar di tengah permainan dan dianggap mati. Penalti: turun ke level *${updated.level}* serta kehilangan 50% EXP level saat ini.`, mentions: [jid] }).catch(() => {})
      } else {
        await send(groupJid, { text: `> ⚫ @${jid.split('@')[0]} keluar/dikeluarkan dan dianggap mati. Tidak ada penalti RPG karena leave sukarela tidak dapat dipastikan.`, mentions: [jid] }).catch(() => {})
      }
      await checkAndFinish(current)
    }
  }
  return true
}

export function werewolfStatusText(session) {
  if (!session) return '> ⬣ sesi Werewolf tidak ditemukan.'
  return `乂 *𝗪𝗘𝗥𝗘𝗪𝗢𝗟𝗙 𝗦𝗧𝗔𝗧𝗨𝗦*\n\n╭─[ ✦ *𝗦𝗘𝗦𝗦𝗜𝗢𝗡* ]\n│ ⬡ ᴘʜᴀꜱᴇ : ${String(session.phase).toUpperCase()}\n│ ⬡ ᴅᴀʏ : ${session.day || 0}\n│ ⬡ ᴘʟᴀʏᴇʀ : ${session.players.length}/${maxPlayers()}\n│ ⬡ ᴀʟɪᴠᴇ : ${alivePlayers(session).length}\n╰─⬣\n\n${playerList(session)}\n\n𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
}
