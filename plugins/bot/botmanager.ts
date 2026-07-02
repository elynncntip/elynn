//---------------------[ PLUGIN: BOT / MULTI SESSION & RENTAL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { startSession, listRuntimeSessions, deleteSession } from '../../lib/sessionManager.js'
import { getSession } from '../../database/sessions.js'
import {
  parseRentalDuration,
  listRentals,
  getRental,
  upsertRental,
  removeRental,
  formatRentalRemaining
} from '../../database/botRentals.js'
import { sendRentalIntroduction } from '../../lib/rentalManager.js'
import { getActiveSockets } from '../../lib/runtimeControl.js'

function canonicalJid(value: unknown) {
  const raw = String(value || '')
  if (!raw.includes('@')) return raw
  const [local, server] = raw.split('@')
  return `${local.split(':')[0]}@${server}`
}

function sameJid(left: unknown, right: unknown) {
  return Boolean(left && right && canonicalJid(left) === canonicalJid(right))
}

function cleanPhone(value: unknown) {
  let phone = String(value || '').replace(/\D/g, '')
  if (phone.startsWith('0')) phone = `62${phone.slice(1)}`
  return phone
}

async function senderPhone(ctx: PluginCtx) {
  let jid = ctx.sender
  try { jid = await ctx.normalizeLid(ctx.sender) || ctx.sender } catch {}
  const phone = cleanPhone(String(jid).split('@')[0].split(':')[0])
  return /^\d{8,16}$/.test(phone) ? phone : ''
}

function fakeQuoted(ctx: PluginCtx) {
  return ctx.fakeEventCombo || ctx.msg
}

function parseInviteCode(value: string) {
  const text = String(value || '').trim()
  const match = text.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]{15,})/i)
  if (match) return match[1]
  if (/^[A-Za-z0-9_-]{15,}$/.test(text)) return text
  throw new Error('Link undangan grup WhatsApp tidak valid.')
}

function formatDate(value: unknown) {
  const date = new Date(Number(value) || String(value || ''))
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta'
  }).format(date)
}

const jadibot: PluginDef = {
  command: 'jadibot',
  description: 'buat session bot pribadi dengan pairing code dan dukungan multi-session',
  emoji: '🤖',
  category: 'bot',
  categoryLabel: '𝗕𝗢𝗧 𝗠𝗔𝗡𝗔𝗚𝗘𝗥',
  categoryEmoji: '🤖',
  isPrivate: true,
  cooldown: 10,
  async run(ctx: PluginCtx) {
    const automaticPhone = await senderPhone(ctx)
    const explicitPhone = cleanPhone(ctx.args[0])
    const phone = /^\d{8,16}$/.test(explicitPhone) ? explicitPhone : automaticPhone
    const customName = /^\d{8,16}$/.test(explicitPhone)
      ? ctx.args.slice(1).join(' ').trim()
      : ctx.args.join(' ').trim()

    if (!phone) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> 🤖 *JADIBOT*\n> Nomor pengirim tidak dapat dibaca otomatis.\n> Gunakan: \`${ctx.prefix}jadibot 628xxx [nama session]\``,
        ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const result = await startSession(phone, {
        customName: customName || `Jadibot-${phone.slice(-4)}`,
        ownerJid: canonicalJid(ctx.sender),
        createdBy: canonicalJid(ctx.sender)
      })

      const btn = new Button(ctx.sock)
      btn.setTitle('🤖 𝗝𝗔𝗗𝗜𝗕𝗢𝗧 𝗠𝗨𝗟𝗧𝗜-𝗦𝗘𝗦𝗦𝗜𝗢𝗡')
      btn.setBody(
        result.pairingCode
          ? `> 乂 *PAIRING CODE SIAP*\n\n` +
            `╭─〔 ✦ 𝗦𝗘𝗦𝗦𝗜𝗢𝗡 〕\n` +
            `│ ⬡ ɴᴏᴍᴏʀ : \`${result.phone}\`\n` +
            `│ ⬡ ɴᴀᴍᴀ : ${result.record?.customName || customName || '-'}\n` +
            `│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`MENUNGGU PAIRING\`\n` +
            `╰────────────⬣\n\n` +
            `*Tutorial:*\n` +
            `1. Buka WhatsApp pada nomor tersebut.\n` +
            `2. Masuk ke *Perangkat tertaut*.\n` +
            `3. Pilih *Tautkan dengan nomor telepon*.\n` +
            `4. Salin dan masukkan kode pairing di bawah.\n\n` +
            `_Kode bersifat sementara. Jangan bagikan kepada orang lain._`
          : `> ✅ *SESSION SUDAH AKTIF*\n\n` +
            `Nomor \`${result.phone}\` sudah terdaftar atau telah terhubung pada sistem multi-session.`
      )
      btn.setFooter(`${ctx.config.botName} • secure pairing system`)
      if (result.pairingCode) btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗞𝗢𝗗𝗘 𝗣𝗔𝗜𝗥𝗜𝗡𝗚', result.pairingCode)
      btn.addReply('📱 𝗟𝗜𝗦𝗧 𝗝𝗔𝗗𝗜𝗕𝗢𝗧', `${ctx.prefix}listjadibot`)
      btn.addReply('🤖 𝗕𝗢𝗧 𝗠𝗘𝗡𝗨', `${ctx.prefix}botmenu`)
      await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
    } finally {
      await ctx.reactDone()
    }
  }
}

const listJadibot: PluginDef = {
  command: 'listjadibot',
  description: 'lihat status session jadibot milik pengguna',
  emoji: '📱',
  category: 'bot',
  async run(ctx: PluginCtx) {
    const all = listRuntimeSessions().filter((item: any) => !item.primary)
    const rows = ctx.isOwnerMsg
      ? all
      : all.filter((item: any) => sameJid(item.ownerJid || item.createdBy, ctx.sender))

    const btn = new Button(ctx.sock)
    btn.setTitle('📱 𝗟𝗜𝗦𝗧 𝗝𝗔𝗗𝗜𝗕𝗢𝗧')
    btn.setBody(
      rows.length
        ? `> Ditemukan *${rows.length} session* ${ctx.isOwnerMsg ? 'pada sistem' : 'milikmu'}.\n\n` +
          rows.map((item: any, i: number) =>
            `${i + 1}. *${item.customName || item.phone}*\n` +
            `   Nomor: \`${item.phone}\`\n` +
            `   Status: ${item.connected ? '🟢 connected' : `🟡 ${item.status || 'offline'}`}`
          ).join('\n\n')
        : '> Belum ada session jadibot yang terdaftar.'
    )
    btn.setFooter(`${ctx.config.botName} • multi-session`)
    btn.addReply('➕ 𝗧𝗔𝗠𝗕𝗔𝗛 𝗝𝗔𝗗𝗜𝗕𝗢𝗧', `${ctx.prefix}jadibot`)
    if (rows.length) {
      btn.addSelection('🗑️ 𝗞𝗘𝗟𝗢𝗟𝗔 𝗦𝗘𝗦𝗦𝗜𝗢𝗡')
      btn.makeSection('📱 𝗦𝗘𝗦𝗦𝗜𝗢𝗡 𝗧𝗘𝗥𝗗𝗔𝗙𝗧𝗔𝗥', '')
      rows.slice(0, 25).forEach((item: any) => {
        btn.makeRow('', item.customName || item.phone, `${item.connected ? 'Connected' : item.status || 'Offline'} • hapus session`, `${ctx.prefix}deljadibot ${item.phone}`)
      })
    }
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
}

const delJadibot: PluginDef = {
  command: 'deljadibot',
  description: 'disconnect dan hapus session jadibot',
  emoji: '🗑️',
  category: 'bot',
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> 🗑️ Gunakan: \`${ctx.prefix}deljadibot <nomor/nama session>\``, ctx.msg)
      return
    }
    const record: any = getSession(query)
    if (!record) return ctx.reply(ctx.sock, ctx.jid, '> ❌ Session tidak ditemukan.', ctx.msg)
    if (!ctx.isOwnerMsg && !sameJid(record.ownerJid || record.createdBy, ctx.sender)) {
      return ctx.reply(ctx.sock, ctx.jid, '> ⛔ Kamu tidak memiliki izin menghapus session tersebut.', ctx.msg)
    }
    await ctx.reactLoading()
    try {
      const removed = await deleteSession(query)
      await ctx.reply(ctx.sock, ctx.jid,
        `> ✅ Session *${removed.customName || removed.phone}* berhasil diputus dan dihapus.`, ctx.msg)
    } finally {
      await ctx.reactDone()
    }
  }
}

const sewabot: PluginDef = {
  command: 'sewabot',
  description: 'masukkan bot ke grup dengan durasi sewa fleksibel',
  emoji: '⏳',
  category: 'bot',
  isOwner: true,
  async run(ctx: PluginCtx) {
    const raw = ctx.text.trim()
    const separator = raw.lastIndexOf('|')
    if (separator < 1) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> ⏳ *FORMAT SEWABOT*\n> \`${ctx.prefix}sewabot link_grup|durasi\`\n\n` +
        `Contoh:\n` +
        `• \`${ctx.prefix}sewabot https://chat.whatsapp.com/xxxx|12jam\`\n` +
        `• \`${ctx.prefix}sewabot https://chat.whatsapp.com/xxxx|30hari\`\n` +
        `• \`${ctx.prefix}sewabot https://chat.whatsapp.com/xxxx|1tahun\`\n` +
        `• \`${ctx.prefix}sewabot https://chat.whatsapp.com/xxxx|seterusnya\``,
        ctx.msg)
      return
    }

    const invite = raw.slice(0, separator).trim()
    const durationInput = raw.slice(separator + 1).trim()
    const inviteCode = parseInviteCode(invite)
    const duration = parseRentalDuration(durationInput)

    await ctx.reactLoading()
    try {
      const groupJid = await ctx.sock.groupAcceptInvite(inviteCode)
      let metadata: any = null
      try { metadata = await ctx.sock.groupMetadata(groupJid) } catch {}
      const startedAt = Date.now()
      const rental = upsertRental({
        groupJid,
        groupName: metadata?.subject || 'Grup WhatsApp',
        inviteLink: invite,
        durationLabel: duration.label,
        durationMs: duration.durationMs,
        startedAt,
        expiresAt: duration.durationMs ? startedAt + duration.durationMs : null,
        permanent: duration.permanent,
        createdBy: canonicalJid(ctx.sender),
        ownerJid: canonicalJid(ctx.sender),
        botJid: canonicalJid(ctx.sock.user?.id || '')
      })

      await new Promise(resolve => setTimeout(resolve, 1800))
      await sendRentalIntroduction(ctx.sock, groupJid, rental).catch(() => {})

      const btn = new Button(ctx.sock)
      btn.setTitle('⏳ 𝗦𝗘𝗪𝗔𝗕𝗢𝗧 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟')
      btn.setBody(
        `> Bot berhasil masuk dan sewa telah dicatat.\n\n` +
        `╭─〔 ✦ 𝗦𝗘𝗪𝗔 𝗜𝗡𝗙𝗢 〕\n` +
        `│ ⬡ ɪᴅ : \`${rental.id}\`\n` +
        `│ ⬡ ɢʀᴜᴘ : ${rental.groupName}\n` +
        `│ ⬡ ᴊɪᴅ : \`${rental.groupJid}\`\n` +
        `│ ⬡ ᴅᴜʀᴀꜱɪ : ${rental.durationLabel}\n` +
        `│ ⬡ ʙᴇʀᴀᴋʜɪʀ : ${rental.expiresAt ? formatDate(rental.expiresAt) : 'seterusnya'}\n` +
        `╰────────────⬣`
      )
      btn.setFooter(`${ctx.config.botName} • rental system`)
      btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗜𝗗 𝗦𝗘𝗪𝗔', rental.id)
      btn.addReply('📋 𝗟𝗜𝗦𝗧 𝗦𝗘𝗪𝗔', `${ctx.prefix}listsewa`)
      await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
    } finally {
      await ctx.reactDone()
    }
  }
}

const listSewa: PluginDef = {
  command: 'listsewa',
  description: 'lihat seluruh grup yang sedang menyewa bot',
  emoji: '📋',
  category: 'bot',
  isOwner: true,
  async run(ctx: PluginCtx) {
    const rows = listRentals({ activeOnly: true })
    const btn = new Button(ctx.sock)
    btn.setTitle('📋 𝗟𝗜𝗦𝗧 𝗦𝗘𝗪𝗔 𝗕𝗢𝗧')
    btn.setBody(
      rows.length
        ? `> Total sewa aktif: *${rows.length} grup*\n\n` +
          rows.map((item: any, i: number) =>
            `${i + 1}. *${item.groupName || item.groupJid}*\n` +
            `   ID: \`${item.id}\`\n` +
            `   Durasi: ${item.durationLabel || '-'}\n` +
            `   Sisa: *${formatRentalRemaining(item)}*`
          ).join('\n\n')
        : '> Belum ada sewa bot yang aktif.'
    )
    btn.setFooter(`${ctx.config.botName} • rental database`)
    if (rows.length) {
      btn.addSelection('🗑️ 𝗣𝗜𝗟𝗜𝗛 𝗦𝗘𝗪𝗔')
      btn.makeSection('⏳ 𝗦𝗘𝗪𝗔 𝗔𝗞𝗧𝗜𝗙', '')
      rows.slice(0, 25).forEach((item: any) => {
        btn.makeRow('', item.groupName || item.groupJid, `Sisa ${formatRentalRemaining(item)} • hapus sewa`, `${ctx.prefix}delsewa ${item.id}`)
      })
    }
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
}

const delSewa: PluginDef = {
  command: 'delsewa',
  description: 'akhiri sewa dan keluarkan bot dari grup',
  emoji: '🚪',
  category: 'bot',
  isOwner: true,
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) return ctx.reply(ctx.sock, ctx.jid, `> Gunakan: \`${ctx.prefix}delsewa <id/jid/nama grup>\``, ctx.msg)
    const rental: any = getRental(query)
    if (!rental) return ctx.reply(ctx.sock, ctx.jid, '> ❌ Data sewa tidak ditemukan.', ctx.msg)

    await ctx.reactLoading()
    try {
      const sockets = getActiveSockets().filter((entry: any) => entry.connected && entry.socket)
      const candidates = sockets.filter((entry: any) => !rental.botJid || sameJid(entry.socket?.user?.id, rental.botJid))
      let left = false
      for (const entry of candidates) {
        try {
          await entry.socket.sendMessage(rental.groupJid, {
            text: '> 🚪 *SEWA DIHENTIKAN*\n> Bot akan meninggalkan grup. Terima kasih telah menggunakan Elynn Bot.'
          }).catch(() => {})
          await entry.socket.groupLeave(rental.groupJid)
          left = true
          break
        } catch {}
      }
      removeRental(rental.id, 'deleted')
      await ctx.reply(ctx.sock, ctx.jid,
        `> ✅ Sewa *${rental.groupName || rental.groupJid}* dihapus.${left ? ' Bot telah keluar dari grup.' : ' Socket bot terkait sedang tidak aktif.'}`,
        ctx.msg)
    } finally {
      await ctx.reactDone()
    }
  }
}

export default [jadibot, listJadibot, delJadibot, sewabot, listSewa, delSewa]
