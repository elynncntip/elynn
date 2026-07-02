//---------------------[ LIB: BOT RENTAL MANAGER ] -----------------------\\

import config from '../settings/settings.js'
import { Button } from './rich.js'
import {
  getActiveRentalByGroup,
  getRental,
  markRentalWelcomed,
  dueRentals,
  markRentalLeft,
  formatRentalRemaining
} from '../database/botRentals.js'
import { getActiveSockets } from './runtimeControl.js'

const attachedSockets = globalThis.__elynnRentalAttachedSockets || new WeakSet()
globalThis.__elynnRentalAttachedSockets = attachedSockets

function canonicalUser(value) {
  const raw = String(value || '')
  const [local, server = 's.whatsapp.net'] = raw.split('@')
  return `${local.split(':')[0]}@${server}`
}

function sameUser(left, right) {
  return Boolean(left && right && canonicalUser(left) === canonicalUser(right))
}

function ownerNumber() {
  const value = Array.isArray(config.ownerNumber) ? config.ownerNumber[0] : config.ownerNumber
  return String(value || '').replace(/\D/g, '')
}

export async function sendRentalIntroduction(sock, groupJid, rentalInput, options = {}) {
  const rental = typeof rentalInput === 'string' ? getRental(rentalInput) : rentalInput
  if (!rental || rental.status !== 'active') return false
  if (rental.welcomedAt && !options.force) return false

  let metadata = null
  try { metadata = await sock.groupMetadata(groupJid) } catch {}
  const participants = Array.isArray(metadata?.participants) ? metadata.participants : []
  const mentions = participants
    .map(item => item?.id || item?.jid || item?.lid)
    .filter(Boolean)
    .slice(0, 1000)

  const groupName = metadata?.subject || rental.groupName || 'Grup WhatsApp'
  const remaining = formatRentalRemaining(rental)
  const owner = ownerNumber()

  const btn = new Button(sock)
  btn.setTitle('🤖 𝗘𝗟𝗬𝗡𝗡 𝗕𝗢𝗧 𝗔𝗖𝗧𝗜𝗩𝗘')
  btn.setBody(
    `> 乂 *HALO SEMUA MEMBER*\n\n` +
    `Elynn telah aktif di *${groupName}* sebagai bot sewaan.\n\n` +
    `╭─〔 ✦ 𝗦𝗘𝗪𝗔 𝗜𝗡𝗙𝗢 〕\n` +
    `│ ⬡ ɪᴅ : \`${rental.id}\`\n` +
    `│ ⬡ ᴅᴜʀᴀꜱɪ : ${rental.durationLabel || '-'}\n` +
    `│ ⬡ ꜱɪꜱᴀ : *${remaining}*\n` +
    `│ ⬡ ᴏᴡɴᴇʀ : *Elynn*\n` +
    `╰────────────⬣\n\n` +
    `_Ketik ${config.prefix || '.'}menu untuk membuka pusat fitur._`
  )
  btn.setFooter('Owner by Elynn • Multi-session rental system')
  btn.setContextInfo({
    mentionedJid: mentions,
    isForwarded: true,
    forwardingScore: 9999999,
    forwardedNewsletterMessageInfo: {
      newsletterJid: config.channelId,
      newsletterName: config.channelName,
      serverMessageId: 143
    }
  })
  btn.addReply('📜 𝗕𝗨𝗞𝗔 𝗠𝗘𝗡𝗨', `${config.prefix || '.'}menu`)
  if (owner) btn.addUrl('👑 𝗛𝗨𝗕𝗨𝗡𝗚𝗜 𝗢𝗪𝗡𝗘𝗥', `https://wa.me/${owner}`)

  try {
    await btn.send(groupJid)
  } catch {
    await sock.sendMessage(groupJid, {
      text:
        `🤖 *ELYNN BOT ACTIVE*\n\n` +
        `Halo seluruh member *${groupName}*. Bot sewaan Elynn telah aktif.\n` +
        `Sisa sewa: *${remaining}*\n` +
        `Ketik *${config.prefix || '.'}menu* untuk mulai.`,
      mentions
    })
  }

  markRentalWelcomed(rental.id)
  return true
}

async function handlePotentialJoin(sock, groupJid, participants = []) {
  const botJid = sock.user?.id || ''
  if (!botJid || !groupJid) return
  if (participants.length && !participants.some(item => sameUser(item?.id || item?.jid || item, botJid))) return
  const rental = getActiveRentalByGroup(groupJid, canonicalUser(botJid)) || getActiveRentalByGroup(groupJid)
  if (!rental) return
  setTimeout(() => sendRentalIntroduction(sock, groupJid, rental).catch(() => {}), 2000).unref?.()
}

export function attachRentalHooks(sock) {
  if (!sock?.ev || attachedSockets.has(sock)) return false
  attachedSockets.add(sock)

  sock.ev.on('group-participants.update', update => {
    if (update?.action !== 'add') return
    handlePotentialJoin(sock, update.id, update.participants || []).catch(() => {})
  })

  sock.ev.on('groups.upsert', groups => {
    for (const group of groups || []) {
      if (group?.id) handlePotentialJoin(sock, group.id).catch(() => {})
    }
  })

  return true
}

async function processExpiredRentals() {
  const due = dueRentals()
  if (!due.length) return
  const sockets = getActiveSockets().filter(item => item.connected && item.socket)

  for (const rental of due) {
    const candidates = sockets.filter(entry => {
      if (!rental.botJid) return true
      return sameUser(entry.socket?.user?.id, rental.botJid)
    })
    let left = false
    for (const entry of candidates) {
      try {
        await entry.socket.sendMessage(rental.groupJid, {
          text: '> ⏳ *MASA SEWA BERAKHIR*\n> Terima kasih telah menggunakan Elynn Bot. Bot akan meninggalkan grup ini.'
        }).catch(() => {})
        await entry.socket.groupLeave(rental.groupJid)
        left = true
        break
      } catch {}
    }
    if (left) markRentalLeft(rental.id)
  }
}

export function startRentalSweeper() {
  if (globalThis.__elynnRentalSweeper) return globalThis.__elynnRentalSweeper
  const timer = setInterval(() => processExpiredRentals().catch(() => {}), 5 * 60_000)
  timer.unref?.()
  globalThis.__elynnRentalSweeper = timer
  processExpiredRentals().catch(() => {})
  return timer
}

export default { attachRentalHooks, sendRentalIntroduction, startRentalSweeper }
