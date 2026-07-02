//---------------------[ LIB: FUNCHECK ] -----------------------\\

import { readFileSync, statSync } from 'fs'
import { fileURLToPath } from 'url'
import { createHash } from 'crypto'

const dataCache = new Map()

function readData(source) {
  const filePath = source instanceof URL ? fileURLToPath(source) : String(source)
  const mtimeMs = statSync(filePath).mtimeMs
  const cached = dataCache.get(filePath)
  if (cached?.mtimeMs === mtimeMs) return cached.data

  const parsed = JSON.parse(readFileSync(filePath, 'utf8'))
  if (!parsed?.command || !parsed?.mode) {
    throw new Error(`Database fun tidak valid: ${filePath}`)
  }
  dataCache.set(filePath, { mtimeMs, data: parsed })
  return parsed
}

function jakartaDay() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())
}

function digestFor(data, target) {
  const dayPart = data.seedMode === 'stable' ? '' : `:${jakartaDay()}`
  return createHash('sha256')
    .update(`${data.command}:${String(target).toLowerCase()}${dayPart}`)
    .digest()
}

function replaceTokens(template, values) {
  let result = String(template || '')
  for (const [key, value] of Object.entries(values)) {
    result = result.split(`{${key}}`).join(String(value ?? ''))
  }
  return result
}

function pickRange(data, score) {
  const ranges = Array.isArray(data.ranges) ? data.ranges : []
  return ranges.find(item => score >= Number(item.min) && score <= Number(item.max)) || ranges[ranges.length - 1]
}

async function resolveTarget(ctx) {
  const selected = typeof ctx.getTargetJid === 'function'
    ? await ctx.getTargetJid(ctx.msg)
    : null

  const rawTarget = selected || ctx.sender
  let target = rawTarget
  if (typeof ctx.normalizeLid === 'function') {
    target = await ctx.normalizeLid(rawTarget)
  }

  if (target?.endsWith?.('@lid') && typeof ctx.resolveJidAliases === 'function') {
    const aliases = await ctx.resolveJidAliases([rawTarget, target])
    target = aliases.find(jid => jid.endsWith('@s.whatsapp.net')) || target
  }

  if (target?.endsWith?.('@lid') && ctx.isGroup?.(ctx.jid) && typeof ctx.findGroupParticipant === 'function') {
    try {
      const metadata = ctx.groupMetadata || await ctx.sock.groupMetadata(ctx.jid)
      const participant = await ctx.findGroupParticipant(metadata?.participants || [], [rawTarget, target])
      if (participant) {
        const candidates = [
          participant.phoneNumber,
          participant.pn,
          participant.participantPn,
          participant.id,
          participant.lid
        ].filter(Boolean)
        for (const candidate of candidates) {
          const normalized = typeof ctx.normalizeLid === 'function'
            ? await ctx.normalizeLid(candidate)
            : candidate
          if (normalized?.endsWith?.('@s.whatsapp.net')) {
            target = normalized
            break
          }
        }
      }
    } catch {}
  }

  return {
    target: target || ctx.sender,
    isSelf: !selected
  }
}

async function runRate(ctx, data, targetInfo, digest) {
  const score = digest.readUInt32BE(0) % 101
  const range = pickRange(data, score)
  const comments = Array.isArray(range?.comments) ? range.comments : []
  const comment = comments.length ? comments[digest.readUInt32BE(4) % comments.length] : ''
  const targetToken = String(targetInfo.target).split('@')[0]
  const template = targetInfo.isSelf ? data.selfTemplate : data.targetTemplate
  const output = replaceTokens(template, {
    emoji: data.emoji,
    title: data.title,
    target: targetToken,
    score,
    comment
  })

  await ctx.sock.sendMessage(ctx.jid, {
    text: output,
    mentions: targetInfo.isSelf ? [] : [targetInfo.target]
  }, { quoted: ctx.msg })
}

async function runKodam(ctx, data, targetInfo, digest) {
  const items = Array.isArray(data.items) ? data.items : []
  if (!items.length) throw new Error(`Database ${data.command} belum punya item`)

  const item = items[digest.readUInt32BE(0) % items.length]
  const min = Number.isFinite(Number(item.powerMin)) ? Number(item.powerMin) : 1
  const max = Number.isFinite(Number(item.powerMax)) ? Number(item.powerMax) : 100
  const low = Math.min(min, max)
  const high = Math.max(min, max)
  const score = low + (digest.readUInt32BE(4) % (high - low + 1))
  const targetToken = String(targetInfo.target).split('@')[0]
  const template = targetInfo.isSelf ? data.selfTemplate : data.targetTemplate
  const output = replaceTokens(template, {
    emoji: data.emoji,
    title: data.title,
    target: targetToken,
    name: item.name,
    score,
    text: item.text
  })

  await ctx.sock.sendMessage(ctx.jid, {
    text: output,
    mentions: targetInfo.isSelf ? [] : [targetInfo.target]
  }, { quoted: ctx.msg })
}

export function createFunCheckRunner(source) {
  // Validasi database saat plugin pertama kali dimuat supaya error cepat kelihatan.
  readData(source)

  return async function runFunCheck(ctx) {
    const data = readData(source)
    const targetInfo = await resolveTarget(ctx)
    const digest = digestFor(data, targetInfo.target)

    if (data.mode === 'kodam') {
      return runKodam(ctx, data, targetInfo, digest)
    }
    return runRate(ctx, data, targetInfo, digest)
  }
}

// Tetap disediakan untuk kompatibilitas plugin lama. Plugin fun baru wajib
// mendeklarasikan PluginDef masing-masing dan cukup memakai runner di atas.
export function createFunCheckPlugin(source) {
  const initialData = readData(source)

  return {
    command: initialData.command,
    aliases: Array.isArray(initialData.aliases) ? initialData.aliases : [],
    description: initialData.description || initialData.command,
    emoji: initialData.emoji || '🎉',
    category: initialData.category || 'fun',
    categoryLabel: initialData.categoryLabel || '𝗙𝗨𝗡',
    categoryEmoji: initialData.categoryEmoji || '🎉',
    cooldown: Number(initialData.cooldown) || 0,
    run: createFunCheckRunner(source)
  }
}
