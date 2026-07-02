//---------------------[ PLUGIN: MENFESS /  SHARED ] -----------------------\\

import type { PluginCtx, PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

export const CATEGORY = 'menfess'
export const CATEGORY_EMOJI = '🕊️'
export const MAX_TEXT_LENGTH = 1500
export const RATE_LIMITS = new Map<string, number>()

const SMALL_CAP_SOURCE = 'abcdefghijklmnopqrstuvwxyz'
const SMALL_CAP_TARGET = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'
const SMALL_CAP_MAP = new Map(
  [...SMALL_CAP_SOURCE].map((char, index) => [char, [...SMALL_CAP_TARGET][index]])
)

export function toBoldSans(value: string): string {
  return [...String(value)].map((char) => {
    const code = char.codePointAt(0) || 0
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D5D4 + code - 65)
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D5EE + code - 97)
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1D7EC + code - 48)
    return char
  }).join('')
}

export function toSmallCaps(value: string): string {
  return [...String(value)].map((char) => SMALL_CAP_MAP.get(char.toLowerCase()) || char).join('')
}

export function forwardedContext(ctx: PluginCtx) {
  return {
    isForwarded: true,
    forwardingScore: 9999999,
    forwardedNewsletterMessageInfo: {
      newsletterJid: ctx.config.channelId,
      newsletterName: ctx.config.channelName,
      serverMessageId: 143
    }
  }
}

export function dayKey(timestamp = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(timestamp))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(timestamp)) + ' WIB'
}

export function normalizeId(value: string): string {
  return String(value || '').trim().replace(/^#/, '').toUpperCase()
}

export function cleanText(value: string): string {
  return String(value || '').replace(/\u0000/g, '').trim()
}

export function preview(value: string, length = 70): string {
  const flat = cleanText(value).replace(/\s+/g, ' ')
  return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat
}

export function errorText(message: string): string {
  return `「 ${toSmallCaps('ERROR')} 」 ${toSmallCaps(message)}`
}

export function usage(command: string): string {
  return `${toSmallCaps('gunakan format')}: \`${command}\``
}

export function isHelpRequest(ctx: PluginCtx): boolean {
  const value = String(ctx.args?.[0] || '').toLowerCase()
  return ['help', 'tutorial', 'cara', 'panduan'].includes(value)
}

export function checkRateLimit(scope: string, senderJid: string, cooldown: number): number {
  const key = `${scope}:${senderJid}`
  const now = Date.now()
  const last = RATE_LIMITS.get(key) || 0
  const remaining = cooldown - (now - last)
  if (remaining > 0) return Math.ceil(remaining / 1000)
  RATE_LIMITS.set(key, now)
  return 0
}

export async function rejectIfCoolingDown(ctx: PluginCtx, scope: string, cooldown: number): Promise<boolean> {
  const senderJid = await normalizedSender(ctx)
  const wait = checkRateLimit(scope, senderJid, cooldown)
  if (!wait) return false
  await ctx.reply(ctx.sock, ctx.jid, errorText(`tunggu ${wait} detik sebelum memakai command ini lagi.`), ctx.msg)
  return true
}

export async function sendButton(
  ctx: PluginCtx,
  destination: string,
  title: string,
  body: string,
  configure?: (button: any) => void,
  quoted?: any
) {
  const button = new Button(ctx.sock)
    .setTitle(toBoldSans(title))
    .setBody(body)
    .setFooter(`> ⬡ _${toSmallCaps(`dikelola otomatis oleh ${ctx.config.botName}`)}._`)
    .setContextInfo(forwardedContext(ctx))

  configure?.(button)
  return button.send(destination, quoted ? { quoted } : {})
}

export async function sendTutorial(
  ctx: PluginCtx,
  options: {
    title: string
    description: string
    format: string
    example: string
    notes?: string[]
  }
) {
  const notes = options.notes?.length
    ? ['', `╭─[ 💡 ${toSmallCaps('CATATAN')} ]`, ...options.notes.map((note) => `│ ⬡ ${toSmallCaps(note)}`), '╰─⬣']
    : []

  const body = [
    `╭─[ 📖 ${toSmallCaps(options.title)} ]`,
    `│ ⬡ ${toSmallCaps(options.description)}`,
    '╰─⬣',
    '',
    `*${toSmallCaps('format')}:*`,
    `\`${options.format}\``,
    '',
    `*${toSmallCaps('contoh')}:*`,
    `\`${options.example}\``,
    ...notes,
    '',
    `> ⬡ _${toSmallCaps('fitur menfess hanya dapat digunakan melalui private chat bot')}._`
  ].join('\n')

  return sendButton(
    ctx,
    ctx.jid,
    options.title,
    body,
    (button) => button.addCopy(toBoldSans('salin contoh'), options.example),
    ctx.msg
  )
}

export async function normalizedSender(ctx: PluginCtx): Promise<string> {
  return ctx.normalizeLid(ctx.sender)
}

export function normalizePhoneNumber(value: string): string | null {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  else if (digits.startsWith('8')) digits = `62${digits}`
  if (digits.length < 8 || digits.length > 16) return null
  return digits
}

export async function phoneToJid(ctx: PluginCtx, value: string): Promise<string | null> {
  const digits = normalizePhoneNumber(value)
  if (!digits) return null
  const normalized = await ctx.normalizeLid(`${digits}@s.whatsapp.net`)
  return normalized.endsWith('@s.whatsapp.net') ? normalized : null
}

export async function parsePhoneAndMessage(ctx: PluginCtx): Promise<{
  target: string | null
  targetNumber: string | null
  text: string
}> {
  const input = cleanText(ctx.text)
  if (!input) return { target: null, targetNumber: null, text: '' }

  let rawTarget = ''
  let message = ''
  const pipeIndex = input.indexOf('|')

  if (pipeIndex >= 0) {
    rawTarget = input.slice(0, pipeIndex).trim()
    message = input.slice(pipeIndex + 1).trim()
  } else {
    const [first = '', ...rest] = input.split(/\s+/)
    rawTarget = first
    message = rest.join(' ').replace(/^[|:;-]+\s*/, '').trim()
  }

  const targetNumber = normalizePhoneNumber(rawTarget)
  const target = targetNumber ? await phoneToJid(ctx, targetNumber) : null
  return { target, targetNumber, text: cleanText(message) }
}

export async function resolveNumberTarget(ctx: PluginCtx): Promise<{
  target: string | null
  targetNumber: string | null
}> {
  const targetNumber = normalizePhoneNumber(String(ctx.args?.[0] || ''))
  const target = targetNumber ? await phoneToJid(ctx, targetNumber) : null
  return { target, targetNumber }
}

export function baseDef(def: Omit<PluginDef, 'category' | 'categoryLabel' | 'categoryEmoji'>): PluginDef {
  return {
    category: CATEGORY,
    categoryLabel: toBoldSans('MENFESS'),
    categoryEmoji: CATEGORY_EMOJI,
    ...def
  }
}

export function parseIdAndText(ctx: PluginCtx): { id: string; text: string } {
  const input = cleanText(ctx.text)
  if (!input) return { id: '', text: '' }

  const pipeIndex = input.indexOf('|')
  if (pipeIndex >= 0) {
    return {
      id: normalizeId(input.slice(0, pipeIndex)),
      text: cleanText(input.slice(pipeIndex + 1))
    }
  }

  const [rawId = '', ...rest] = input.split(/\s+/)
  return {
    id: normalizeId(rawId),
    text: cleanText(rest.join(' ').replace(/^[|:;-]+\s*/, ''))
  }
}

export function validateMessageText(text: string): string | null {
  if (!text) return errorText('teks menfess tidak boleh kosong.')
  if (text.length > MAX_TEXT_LENGTH) {
    return errorText(`teks menfess maksimal ${MAX_TEXT_LENGTH} karakter.`)
  }
  return null
}

export function anonymousMessageBody(id: string, text: string, timestamp: number, replyCount = 0): string {
  return [
    `╭─[ ${CATEGORY_EMOJI} ${toSmallCaps('MENFESS ANONIM')} ]`,
    `│ ⬡ ${toSmallCaps('id')}: \`#${id}\``,
    `│ ⬡ ${toSmallCaps('waktu')}: ${formatDate(timestamp)}`,
    `│ ⬡ ${toSmallCaps('balasan')}: ${replyCount}`,
    '╰─⬣',
    '',
    text,
    '',
    `> ⬡ _${toSmallCaps('identitas pengirim dirahasiakan oleh sistem')}._`
  ].join('\n')
}

export function anonymousReplyBody(id: string, text: string, timestamp: number): string {
  return [
    `╭─[ 💬 ${toSmallCaps('BALASAN ANONIM')} ]`,
    `│ ⬡ ${toSmallCaps('untuk')}: \`#${id}\``,
    `│ ⬡ ${toSmallCaps('waktu')}: ${formatDate(timestamp)}`,
    '╰─⬣',
    '',
    text,
    '',
    `> ⬡ _${toSmallCaps('identitas pembalas dirahasiakan oleh sistem')}._`
  ].join('\n')
}

export async function executePrivateMenfessSend(
  ctx: PluginCtx,
  options: {
    commandName: string
    cooldown: number
    createPrivateMenfess: (data: any) => any
    isPrivateMenfessEnabled: () => boolean
    isPrivateMenfessBanned: (jid: string) => boolean
  }
) {
  const tutorial = () => sendTutorial(ctx, {
    title: 'TUTORIAL MENFESS',
    description: 'kirim pesan anonim ke nomor whatsapp tujuan',
    format: `${ctx.prefix}${options.commandName} <nomor> | <isi pesan>`,
    example: `${ctx.prefix}${options.commandName} 6281234567890 | semangat ya, ada seseorang yang selalu dukung kamu`,
    notes: [
      'target wajib menggunakan nomor whatsapp, bukan tag atau reply',
      'nomor 08 otomatis diubah menjadi format 62',
      'identitas pengirim tidak ditampilkan kepada penerima'
    ]
  })

  try {
    if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()

    const senderJid = await normalizedSender(ctx)
    const { target, text } = await parsePhoneAndMessage(ctx)
    if (!target || !text) return tutorial()

    const validationError = validateMessageText(text)
    if (validationError) return ctx.reply(ctx.sock, ctx.jid, validationError, ctx.msg)
    if (!options.isPrivateMenfessEnabled()) {
      return ctx.reply(ctx.sock, ctx.jid, errorText('fitur menfess sedang dinonaktifkan oleh owner.'), ctx.msg)
    }
    if (options.isPrivateMenfessBanned(senderJid)) {
      return ctx.reply(ctx.sock, ctx.jid, errorText('kamu diblokir dari fitur menfess.'), ctx.msg)
    }
    if (target === senderJid) {
      return ctx.reply(ctx.sock, ctx.jid, errorText('target tidak boleh nomor kamu sendiri.'), ctx.msg)
    }

    const wait = checkRateLimit('private:send', senderJid, options.cooldown)
    if (wait) {
      return ctx.reply(ctx.sock, ctx.jid, errorText(`tunggu ${wait} detik sebelum mengirim menfess lagi.`), ctx.msg)
    }

    const record = options.createPrivateMenfess({
      senderJid,
      targetJid: target,
      text,
      timestamp: Date.now(),
      dayKey: dayKey()
    })

    await sendButton(
      ctx,
      target,
      'PESAN MENFESS',
      anonymousMessageBody(record.id, record.text, record.timestamp),
      (button) => button.addCopy(
        toBoldSans('salin format balasan'),
        `${ctx.prefix}balasmenfess ${record.id} | `
      )
    )

    await sendButton(
      ctx,
      ctx.jid,
      'MENFESS TERKIRIM',
      [
        `╭─[ ✅ ${toSmallCaps('BERHASIL DIKIRIM')} ]`,
        `│ ⬡ ${toSmallCaps('id')}: \`#${record.id}\``,
        `│ ⬡ ${toSmallCaps('status')}: ${toSmallCaps('terkirim ke nomor tujuan')}`,
        '╰─⬣',
        '',
        `> ⬡ _${toSmallCaps('simpan id untuk melihat detail atau membalas percakapan')}._`
      ].join('\n'),
      (button) => {
        button.addReply(toBoldSans('lihat daftar'), `${ctx.prefix}menfesslist`)
        button.addCopy(toBoldSans('salin id'), record.id)
      },
      ctx.msg
    )
  } catch (error: any) {
    return ctx.reply(
      ctx.sock,
      ctx.jid,
      `${errorText('gagal mengirim menfess. pastikan nomor tujuan benar dan dapat menerima pesan.')}` +
        `\n\`\`\`\n${error?.message || error}\n\`\`\``,
      ctx.msg
    )
  }
}
