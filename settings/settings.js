//---------------------[ SETTINGS: KONFIGURASI UTAMA ] -----------------------\\

import apiSettings from './settings-api.js'
import { storePricing } from './settings-harga.js'
import { rpgSettings } from './settings-rpg.js'

export const config = {
  //---------------------[ IDENTITAS BOT ] -----------------------\\
  botName: 'ElynnBot',
  botNumber: '6283120271790',
  ownerNumber: ['6283186830294'],
  sessionPath: './session-auth',
  usePairingCode: true,
  prefix: '.',
  apiHost: String(process.env.DASHBOARD_HOST || '0.0.0.0').trim(),
  apiPort: Number(process.env.DASHBOARD_PORT || process.env.PORT || 7874),
  dashboardPublicUrl: String(process.env.DASHBOARD_PUBLIC_URL || '').trim(),
  dashboardTrustProxy: String(process.env.DASHBOARD_TRUST_PROXY || '').toLowerCase() === 'true',
  dashboardAllowedOrigins: [
    'https://itselynn.xyz',
    'https://www.itselynn.xyz',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    // Domain vercel.app sementara — GANTI/HAPUS baris ini begitu custom domain final
    // udah dipasang, biar origin lama gak nyantol permanen sebagai allowed.
    'https://dashboard-69iunixwm-zexx.vercel.app'
  ],

  //---------------------[ RESPONS & PERFORMA ] -----------------------\\
  autoTyping: true,
  antiSpam: true,
  spamDelay: 3000,
  similaritySuggestion: true,

  performance: {
    uvThreadpoolSize: 0,
    minThreadpoolSize: 4,
    maxThreadpoolSize: 16,
    threadpoolMultiplier: 2
  },

  native: {
    mode: 'auto',
    autoInstallRust: true,
    retryMinutes: 360,
    runtimePath: './.elynn-native',
    cargoHome: '',
    rustupHome: '',
    cargoTermColor: 'always'
  },

  //---------------------[ MODUL RPG ] -----------------------\\
  rpg: rpgSettings,

  //---------------------[ TOKO DIGITAL ] -----------------------\\
  store: {
    qrisManual: '',
    manualInvoiceExpiryMs: 24 * 60 * 60 * 1000,
    panelEmailDomain: 'elynn.xyz',
    ...storePricing
  },

  //---------------------[ API & LAYANAN ] -----------------------\\
  ...apiSettings,

  //---------------------[ WEREWOLF ] -----------------------\\
  werewolf: {
    profileImageUrl: '',
    bootstrapJid: '',
    minPlayers: 5,
    maxPlayers: 10,
    lobbyTimeoutMs: 120000,
    nightTimeoutMs: 60000,
    discussionTimeoutMs: 120000,
    voteTimeoutMs: 60000,
    cleanupDelayMs: 45000,
    pmDelayMs: 1500,
    maxConcurrentSessions: 3,
    hostCooldownMs: 15 * 60 * 1000
  },

  //---------------------[ PESAN SISTEM ] -----------------------\\
  waitMsg: '⏳ Sabar yah lagi diproses...',
  errorMsg: '❌ Ada error, coba lagi nanti.',

  //---------------------[ MEDIA ] -----------------------\\
  menuImage: 'https://i.ibb.co/wFv5038Y/elynn47523025.png',
  allmenuImage: 'https://files.catbox.moe/ecj650.jpg',
  allmenuImageLocal: './database/assets/elynn-allmenu.jpg',
  allmenuThumbnail: './database/assets/elynn-allmenu-thumb.jpg',
  ownerImage: 'https://i.ibb.co/4ZyL3tjG/elynn95561580.png',

  //---------------------[ CHANNEL & STICKER ] -----------------------\\
  channelId: '120363293400789123@newsletter',
  channelName: 'ElynnBot Official Channel',

  sticker: {
    packname: '🤖 ElynnBot Stickers',
    author: 'elynn'
  }
}

//---------------------[ UTILITAS JID ] -----------------------\\

function normalizeComparableJid(value) {
  if (typeof value !== 'string') return ''
  const raw = value.trim()
  if (!raw) return ''
  const match = raw.match(/^([^:@]+)(?::\d+)?@(.+)$/)
  if (!match) return raw.toLowerCase()
  return `${match[1]}@${match[2]}`.toLowerCase()
}

export function getJidCandidates(value) {
  if (!value) return []

  if (Array.isArray(value)) {
    return [...new Set(value.flatMap(getJidCandidates).filter(Boolean))]
  }

  if (typeof value === 'object') {
    const candidates = [
      value.id,
      value.jid,
      value.lid,
      value.phoneNumber,
      value.pn,
      value.user,
      value.participant,
      value.participantAlt,
      value.participantPn,
      value.remoteJid,
      value.remoteJidAlt,
      value.remoteJidPn
    ]
    return [...new Set(candidates.flatMap(getJidCandidates).filter(Boolean))]
  }

  const normalized = normalizeComparableJid(String(value))
  return normalized ? [normalized] : []
}

export function normalizePhoneNumber(value) {
  if (value == null) return ''
  const candidate = getJidCandidates(value)[0] || String(value).trim()
  const localPart = String(candidate).split('@')[0].replace(/:\d+$/, '')
  return localPart.replace(/\D/g, '')
}

export function sameJid(idA, idB) {
  const candidatesA = getJidCandidates(idA)
  const candidatesB = getJidCandidates(idB)
  if (!candidatesA.length || !candidatesB.length) return false
  return candidatesA.some(candidate => candidatesB.includes(candidate))
}

export function isGroup(jid) {
  return typeof jid === 'string' && jid.endsWith('@g.us')
}

export function participantMatches(participant, target) {
  return sameJid(getJidCandidates(participant), getJidCandidates(target))
}

export function isParticipantAdmin(participant) {
  return participant?.admin === 'admin' || participant?.admin === 'superadmin'
}

function participantIsAdmin(participants, target) {
  if (!Array.isArray(participants) || !target) return false
  return participants.some(participant => (
    isParticipantAdmin(participant) && participantMatches(participant, target)
  ))
}

export function isAdmin(participants, sender) {
  return participantIsAdmin(participants, sender)
}

export function getBotJidCandidates(sock) {
  return getJidCandidates([
    sock?.user,
    sock?.authState?.creds?.me,
    sock?.authState?.creds?.account
  ])
}

export function isBotAdmin(participants, sock) {
  return participantIsAdmin(participants, getBotJidCandidates(sock))
}

//---------------------[ TEMPLATE PESAN ] -----------------------\\

export const msgText = Object.freeze({
  onlyGroup: '> ⬣ ᴍᴀᴛᴀ ʟᴜ ʙᴜᴛᴀ ʏᴀ, ɪɴɪ ᴄᴏᴍᴍᴀɴᴅ ᴋʜᴜꜱᴜꜱ ᴅɪ ɢʀᴜᴘ',
  failGroupData: '> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ɢʀᴜᴘ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ',
  notAdmin: '> ⬣ ʟᴜ ꜱɪᴀᴘᴀ ɴʏᴜʀᴜʜ ɢᴡ, ʟᴜ ʙᴜᴋᴀɴ ᴀᴅᴍɪɴ',
  botNotAdmin: '> ⬣ ɢᴡ ᴀᴊᴀ ʙᴜᴋᴀɴ ᴀᴅᴍɪɴ, ᴍɪᴋɪʀ ᴅᴏɴɢ',
  ownerOnly: '> ⬣ ᴀᴋꜱᴇꜱ ᴅɪᴛᴏʟᴀᴋ! ᴋʜᴜꜱᴜꜱ ᴅᴇᴠᴇʟᴏᴘᴇʀ ʙᴏᴛ.'
})

export default config
