//---------------------[ INDEX ] -----------------------\\

// PALING ATAS, SEBELUM IMPORT LAIN: daftarin loader tsx buat SELURUH proses.
// Ini yang bikin file .ts di manapun (lib/*.ts, plugins/**/_shared.ts, dll) bisa
// di-import langsung oleh Node — bukan cuma plugin top-level yang di-transform
// manual sama elynnplug.js. Tanpa ini, Node bakal lempar ERR_UNKNOWN_FILE_EXTENSION
// begitu ada .ts yang di-import dari .ts/.mjs lain (itu penyebab "Unknown file
// extension .ts" di panel/*.ts & menfess/*.ts kemarin — lib/seller.ts,
// lib/_panelHelper.ts, dan plugins/menfess/_shared.ts diimpor langsung, bukan
// lewat cache esbuild elynnplug.js).
import { register } from 'tsx/esm/api'
register()

import pino from 'pino'
import chalk from 'chalk'

// Safety net paling atas: sebelumnya SATU unhandled rejection/exception di mana pun
// (mis. plugin yang macet lalu dibuang lewat timeout) bisa jatohin seluruh proses
// bot secara diam-diam. Sekarang cuma di-log, proses tetap jalan.
process.on('unhandledRejection', (reason) => {
  console.error(chalk.red('[ ✦ UNHANDLED REJECTION ] ') + chalk.gray(String(reason?.stack || reason)))
})
process.on('uncaughtException', (err) => {
  console.error(chalk.red('[ ✦ UNCAUGHT EXCEPTION ] ') + chalk.gray(String(err?.stack || err)))
})

import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
  makeInMemoryStore
} from 'elynn-baileys'
import { watchFile as _watchFile } from 'fs'
import { sessionGuard } from './src/session-guard.js'
import { processCommand, handlePollVote } from './elynn.js'
import { loadAllPlugins } from './src/elynnplug.js'
import { isAutoreadEnabled } from './database/systemSettings.js'
import config from './settings/settings.js'
import { statusWelcomeGrup } from './database/welcome.js'
import { buatCanvasWelcomeElegan, buatCanvasLeaveElegan, buatCanvasWelcomeGroupElegan, buatCanvasLeaveGroupElegan } from './lib/welcome.js'
import { isKickallInProgress } from './lib/groupState.js'
import { setLevelUpNotifier } from './database/rpg.js'
import { renderLevelUpMedia } from './lib/canvas/levelup.js'
import { handleWerewolfParticipantUpdate, setWerewolfTransport } from './database/werewolf.js'
import { initializeStoreRuntime } from './lib/storeRuntime.js'
import { registerSocket, updateSocketState, setQueueClearer } from './lib/runtimeControl.js'
import { restoreSessions, clearSessionCommandQueues } from './lib/sessionManager.js'
import { attachRentalHooks, startRentalSweeper } from './lib/rentalManager.js'
import { startHttpApiServer } from './lib/httpApiServer.js'
import { autoDeployWebsite } from './lib/autoDeployWebsite.js'
import { scrubSecretsFromSettingsFile } from './lib/secretVault.js'

// Token sudah dimuat ke secret vault saat import; bersihkan file sebelum watcher aktif.
scrubSecretsFromSettingsFile()
const _watchTargets = [
  './elynn.js',
  './settings/settings.js',
  './settings/settings-api.js',
  './settings/settings-harga.js',
  './settings/settings-rpg.js'
]
// scrubSecretsFromSettingsFile() (dipanggil sesaat setelah boot, lib/secretVault.js)
// NULIS ULANG settings-api.js buat ngosongin vercelApiKey/netlifyToken di disk.
// Nulis file itu ngubah mtime-nya juga — watcher di bawah ini kedetect itu sebagai
// "file berubah dari luar" terus manggil process.exit(0) buat trigger restart.
// Efeknya: tiap boot, beberapa detik kemudian bot nge-restart sendiri terus-terusan
// (Pterodactyl daemon nangkep exit itu sebagai "crashed state" karena bukan dia yang
// minta stop). Flag ini dipasang true SEBELUM scrub jalan (lihat scrubSecretsFromSettingsFile
// call di bawah import) supaya perubahan mtime akibat scrub-nya sendiri diabaikan,
// bukan perubahan dari edit manual beneran oleh Zexxo.
globalThis.__elynnSuppressNextSettingsApiWatch = false
for (const _wt of _watchTargets) {
  _watchFile(_wt, { interval: 1500 }, (curr, prev) => {
    if (curr.mtimeMs !== prev.mtimeMs) {
      if (_wt === './settings/settings-api.js' && globalThis.__elynnSuppressNextSettingsApiWatch) {
        globalThis.__elynnSuppressNextSettingsApiWatch = false
        return
      }
      console.log(chalk.yellow(`[AUTO-RELOAD] ${_wt} berubah — restart...`))
      process.exit(0)
    }
  })
}

const sistemPencatatLogPino = pino({ level: 'silent' })
const penyimpananMemoriSementaraSistem = makeInMemoryStore({ logger: sistemPencatatLogPino })

// Dulu ini di-`await` di sini, artinya socket WA baru mulai connect SETELAH semua
// 350+ plugin kelar di-compile esbuild — itu penyebab utama console keliatan
// "diem lama" sebelum ada tanda-tanda bot jalan. Sekarang loadAllPlugins() ditembak
// di background (gak di-await) barengan proses connect socket jalan duluan.
// commandQueuesByChat/enqueueCommand nunggu pluginsReadyPromise dulu SEBELUM
// nge-run command apapun, jadi command tetep aman gak bakal "not found" gara-gara
// plugin belum sempet ke-register pas ada yang chat duluan pas baru boot.
const pluginsReadyPromise = loadAllPlugins()
  .then(() => {
    console.log(chalk.cyan('[ ✦ PLUG ] ') + chalk.green('plugin loading selesai di background.'))
  })
  .catch(err => {
    console.error(chalk.red('[ ✦ PLUG ] gagal load plugin di background:'), err)
  })

// Menjaga urutan per chat, tetapi chat berbeda diproses paralel.
// Sebelumnya satu command berat menahan seluruh batch messages.upsert.
const commandQueuesByChat = new Map()
let commandQueueGeneration = 0
setQueueClearer(() => { const total = commandQueuesByChat.size + clearSessionCommandQueues(); commandQueueGeneration++; commandQueuesByChat.clear(); return total })

function enqueueCommand(sock, message) {
  const jid = message?.key?.remoteJid || 'unknown'
  const previous = commandQueuesByChat.get(jid) || Promise.resolve()
  const generation = commandQueueGeneration
  const task = previous
    .catch(() => {})
    // Tunggu plugin selesai load dulu (biasanya kelar dalam hitungan detik di background),
    // biar chat yang masuk pas bot baru banget nyala gak dapet "command not found" gara-gara
    // pluginRegistry masih kosong. Kalau plugin udah kelar duluan, .then ini langsung lanjut
    // tanpa delay (pluginsReadyPromise udah resolved).
    .then(() => pluginsReadyPromise)
    .then(() => generation === commandQueueGeneration ? processCommand(sock, message) : undefined)

  commandQueuesByChat.set(jid, task)
  task.finally(() => {
    if (commandQueuesByChat.get(jid) === task) commandQueuesByChat.delete(jid)
  }).catch(() => {})

  return task
}

function unwrapIncomingPayload(message) {
  let current = message?.message || message
  for (let index = 0; index < 5 && current; index++) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message
    else if (current.documentWithCaptionMessage?.message) current = current.documentWithCaptionMessage.message
    else break
  }
  return current || null
}

function extractIncomingCommandText(message) {
  const payload = unwrapIncomingPayload(message)
  if (!payload) return ''
  if (payload.interactiveResponseMessage) {
    try {
      const params = JSON.parse(payload.interactiveResponseMessage.nativeFlowResponseMessage?.paramsJson || '{}')
      return String(params.id || params.button_id || params.selected_id || params.row_id || '')
    } catch {}
  }
  return String(
    payload.templateButtonReplyMessage?.selectedId ||
    payload.buttonsResponseMessage?.selectedButtonId ||
    payload.listResponseMessage?.singleSelectReply?.selectedRowId ||
    payload.conversation ||
    payload.extendedTextMessage?.text ||
    ''
  )
}

function isGroupStateMutationMessage(message) {
  const text = extractIncomingCommandText(message).trim().toLowerCase()
  if (!text) return false
  const command = text.replace(/^[.!/#]/, '').split(/\s+/)
  const name = command[0]
  const action = command[1]
  const toggleCommands = new Set([
    'autoreactstc', 'autoreactsticker', 'reactstc', 'autoreactstcon', 'autoreactstcoff',
    'antilink', 'antilinkon', 'antilinkoff',
    'antiporno', 'antipornoon', 'antipornooff',
    'antisticker', 'antistiker', 'antistickeron', 'antistickeroff',
    'antiimage', 'antigambar', 'antifoto', 'antiimageon', 'antiimageoff',
    'antivideo', 'antivid', 'antivideoon', 'antivideooff',
    'antiaudio', 'antivn', 'antivoice', 'antiaudioon', 'antiaudiooff',
    'antibug', 'anticrash', 'antiexploit', 'antibugon', 'antibugoff',
    'antitag', 'antimention', 'antimassmention', 'antitagon', 'antitagoff',
    'antipromosi', 'antiklan', 'antipromo', 'antipromosion', 'antipromosioff',
    'antiluar', 'antiforeign', 'antiluaron', 'antiluaroff',
    'welcome', 'autoread'
  ])
  const aliasCarriesAction = /(?:on|off)$/.test(name)
  return toggleCommands.has(name) && (aliasCarriesAction || ['on', 'off', 'aktif', 'nonaktif', 'nyala', 'mati', 'buka', 'tutup'].includes(action))
}

function orderIncomingBatch(messages) {
  // Urutan antar-chat tidak relevan karena setiap JID punya queue sendiri.
  // Yang penting, slot milik JID yang sama diisi dengan toggle state lebih dulu.
  // Cara ini deterministik dan tidak memakai comparator lintas-JID yang tidak transitif.
  const queues = new Map()
  for (const [index, message] of messages.entries()) {
    const jid = message?.key?.remoteJid || 'unknown'
    const rows = queues.get(jid) || []
    rows.push({ message, index, mutation: isGroupStateMutationMessage(message) })
    queues.set(jid, rows)
  }
  for (const rows of queues.values()) {
    rows.sort((left, right) => Number(right.mutation) - Number(left.mutation) || left.index - right.index)
  }
  const cursors = new Map()
  return messages.map(message => {
    const jid = message?.key?.remoteJid || 'unknown'
    const cursor = cursors.get(jid) || 0
    cursors.set(jid, cursor + 1)
    return queues.get(jid)[cursor].message
  })
}

async function inisialisasiSistemBotUtama() {
  const { state: statusAutentikasiSesi, saveCreds: simpanKredensialSesi } = await useMultiFileAuthState(config.sessionPath)

  await sessionGuard({ sessionFile: config.sessionPath + '/creds.json' })

  const { version: versiWhatsappBaileysTerbaru, isLatest: apakahVersiBaileysTerbaru } = await fetchLatestBaileysVersion()

  console.log(chalk.cyan(`╭━─〔 ✦ ${chalk.bold(config.botName)} ✦ 〕─━❖`))
  console.log(chalk.cyan(`│ WA Version: v${versiWhatsappBaileysTerbaru.join('.')} ${apakahVersiBaileysTerbaru ? chalk.green('(latest)') : chalk.yellow('(outdated)')}`))
  console.log(chalk.cyan('╰━─━─━─━─━─━─━─━─━─❖'))

  const koneksiSocketWhatsapp = makeWASocket({
    version: versiWhatsappBaileysTerbaru,
    logger: sistemPencatatLogPino,
    printQRInTerminal: !config.usePairingCode,
    auth: statusAutentikasiSesi,
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 15000,
    emitOwnEvents: true,
    getMessage: async (kunciPesanWhatsapp) => {
      if (penyimpananMemoriSementaraSistem) {
        const dataPesanLengkapDariMemori = await penyimpananMemoriSementaraSistem.loadMessage(kunciPesanWhatsapp.remoteJid, kunciPesanWhatsapp.id)
        return dataPesanLengkapDariMemori?.message || undefined
      }
      return undefined
    }
  })

  penyimpananMemoriSementaraSistem?.bind(koneksiSocketWhatsapp.ev)
  koneksiSocketWhatsapp.store = penyimpananMemoriSementaraSistem
  setWerewolfTransport(koneksiSocketWhatsapp)
  initializeStoreRuntime(koneksiSocketWhatsapp)
  registerSocket('main', koneksiSocketWhatsapp, { type: 'primary', sessionPath: config.sessionPath, connected: false })
  attachRentalHooks(koneksiSocketWhatsapp)
  startRentalSweeper()

  if (!globalThis.__elynnAncillaryStarted) {
    globalThis.__elynnAncillaryStarted = true
    startHttpApiServer().catch(error => console.error(chalk.red('[DASHBOARD API ERROR]'), error?.message || error))
    restoreSessions().catch(error => console.error(chalk.red('[MULTI SESSION RESTORE ERROR]'), error?.message || error))
    autoDeployWebsite().catch(error => console.error(chalk.red('[VERCEL AUTO DEPLOY ERROR]'), error?.message || error))
  }


  let levelUpNotificationQueue = Promise.resolve()
  setLevelUpNotifier((event) => {
    levelUpNotificationQueue = levelUpNotificationQueue.catch(() => {}).then(async () => {
      const media = await renderLevelUpMedia(event)
      const caption = `乂 *𝗟𝗘𝗩𝗘𝗟 𝗨𝗣!*

╭─[ ✦ *𝗣𝗥𝗢𝗚𝗥𝗘𝗦𝗦 𝗕𝗔𝗥𝗨* ]
│ ⬡ ᴘʟᴀʏᴇʀ : ${event.name}
│ ⬡ ʟᴇᴠᴇʟ : ${event.previousLevel} ➜ *${event.newLevel}*
│ ⬡ ʀᴇᴡᴀʀᴅ : +${event.statPointsGained} ꜱᴛᴀᴛ • +${event.skillPointsGained} ꜱᴋɪʟʟ
╰─⬣

⬡ ᴋᴇᴛɪᴋ *.ɢᴇᴛᴘʀᴏꜰɪʟᴇ* ᴜɴᴛᴜᴋ ᴍᴇʟɪʜᴀᴛ ꜱᴛᴀᴛᴜꜱ.

𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
    if (media.kind === 'video') {
      await koneksiSocketWhatsapp.sendMessage(event.jid, {
        video: media.buffer,
        mimetype: media.mimetype,
        gifPlayback: true,
        caption
      })
    } else {
      await koneksiSocketWhatsapp.sendMessage(event.jid, {
        image: media.buffer,
        caption
      })
      }
    })
    return levelUpNotificationQueue
  })

  if (config.usePairingCode && !koneksiSocketWhatsapp.authState.creds.registered) {
    await new Promise(waktuJedaTungguSistem => setTimeout(waktuJedaTungguSistem, 3000))
    try {
      const kodePairingPerangkatWhatsapp = await koneksiSocketWhatsapp.requestPairingCode(config.botNumber)
      console.log(chalk.yellow(`\n🔑 Pairing Code: ${chalk.bold.white(kodePairingPerangkatWhatsapp)}\n`))
    } catch (errorPermintaanPairingCode) {
      console.log(chalk.red('❌ Gagal request pairing code:', errorPermintaanPairingCode.message))
      console.log(chalk.yellow('🔄 Coba restart bot...'))
    }
  }

  koneksiSocketWhatsapp.ev.on('creds.update', simpanKredensialSesi)

  koneksiSocketWhatsapp.ev.on('connection.update', (pembaruanStatusKoneksiWhatsapp) => {
    const { connection: statusKoneksiSaatIni, lastDisconnect: informasiDiskoneksiTerakhir, qr: kodeQrLoginWhatsapp } = pembaruanStatusKoneksiWhatsapp

    if (kodeQrLoginWhatsapp) {
      console.log(chalk.green('📱 QR Code muncul di terminal, scan sekarang!'))
    }

    if (statusKoneksiSaatIni === 'close') {
      updateSocketState('main', false, { disconnectedAt: new Date().toISOString() })
      const kodeAlasanDiskoneksiWhatsapp = informasiDiskoneksiTerakhir?.error?.output?.statusCode
      const apakahHarusMenghubungkanUlangSistem = kodeAlasanDiskoneksiWhatsapp !== DisconnectReason.loggedOut

      console.log(chalk.red(`❌ Koneksi terputus (${kodeAlasanDiskoneksiWhatsapp})`))

      if (apakahHarusMenghubungkanUlangSistem) {
        console.log(chalk.yellow('🔄 Reconnecting...'))
        setTimeout(inisialisasiSistemBotUtama, 5000)
      } else {
        console.log(chalk.red('🚫 Session expired. Hapus folder session dan jalankan ulang.'))
        process.exit(1)
      }
    }

    if (statusKoneksiSaatIni === 'open') {
      updateSocketState('main', true, { jid: koneksiSocketWhatsapp.user?.id || '', connectedAt: new Date().toISOString() })
      console.log(chalk.cyan('\n╔══════════════════════════════════════╗'))
      console.log(chalk.cyan('║') + chalk.bold.green(`  ${config.botName} READY & CONNECTED`.padEnd(37)) + chalk.cyan('║'))
      console.log(chalk.cyan('║') + `  Node ${process.version} · ${koneksiSocketWhatsapp.user?.id || 'unknown'}`.slice(0,37).padEnd(37) + chalk.cyan('║'))
      console.log(chalk.cyan('╚══════════════════════════════════════╝\n'))
    }
  })

  koneksiSocketWhatsapp.ev.on('messages.upsert', async ({ messages: daftarPesanMasukWhatsapp, type: tipePembaruanPesanWhatsapp }) => {
    if (tipePembaruanPesanWhatsapp !== 'notify') return

    const commandJobs = []
    // Queue tetap paralel antar-chat, tetapi urut dalam satu JID. Toggle state
    // diprioritaskan dalam batch yang sama agar tidak kalah race dengan listener media.
    const orderedMessages = orderIncomingBatch(daftarPesanMasukWhatsapp)
    for (const pesanSatuanMasukWhatsapp of orderedMessages) {
      if (!pesanSatuanMasukWhatsapp.message) continue
      if (isAutoreadEnabled()) {
        // Read receipt tidak boleh menambah satu network round-trip sebelum command diproses.
        koneksiSocketWhatsapp.readMessages([pesanSatuanMasukWhatsapp.key]).catch(() => {})
      }
      commandJobs.push(enqueueCommand(koneksiSocketWhatsapp, pesanSatuanMasukWhatsapp))
    }
    await Promise.allSettled(commandJobs)
  })

  koneksiSocketWhatsapp.ev.on('messages.update', async (daftarUpdatePesanWhatsapp) => {
    for (const updateSatuan of daftarUpdatePesanWhatsapp) {
      if (!updateSatuan.update?.pollUpdates) continue
      try {
        await handlePollVote(koneksiSocketWhatsapp, { key: updateSatuan.key, pollUpdates: updateSatuan.update.pollUpdates })
      } catch (errPollVote) {
        console.error(chalk.red('[POLL VOTE LISTENER ERROR]'), errPollVote)
      }
    }
  })

  koneksiSocketWhatsapp.ev.on('call', async (daftarPanggilanMasukKeSistem) => {
    for (const dataPanggilanSatuanMasuk of daftarPanggilanMasukKeSistem) {
      if (dataPanggilanSatuanMasuk.status === 'offer') {
        const idPemanggilPesanSuaraVideo = dataPanggilanSatuanMasuk.from
        try {
          await koneksiSocketWhatsapp.rejectCall(dataPanggilanSatuanMasuk.id, dataPanggilanSatuanMasuk.from)
          await koneksiSocketWhatsapp.sendMessage(idPemanggilPesanSuaraVideo, {
            text: `> 乂 *𝗔𝗡𝗧𝗜 𝗖𝗔𝗟𝗟 𝗦𝗬𝗦𝗧𝗘𝗠*\n> ⬡ ᴍᴀᴀꜰ, ʙᴏᴛ ᴛɪᴅᴀᴋ ᴍᴇɴᴇʀɪᴍᴀ ᴘᴀɴɢɢɪʟᴀɴ ꜱᴜᴀʀᴀ ᴍᴀᴜᴘᴜɴ ᴠɪᴅᴇᴏ.\n> ⬡ ᴘᴀɴɢɢɪʟᴀɴ ᴀɴᴅᴀ ᴛᴇʟᴀʜ ᴅɪᴛᴏʟᴀᴋ ꜱᴇᴄᴀʀᴀ ᴏᴛᴏᴍᴀᴛɪꜱ ᴏʟᴇʜ ꜱɪꜱᴛᴇᴍ.\n> \n> 𝗘𝗟𝗬𝗡𝗡 𝗔𝗜`
          })
        } catch (errorPemrosesanAntiCallOtomatis) {
          console.error(chalk.red('[ANTI CALL ERROR]'), errorPemrosesanAntiCallOtomatis)
        }
      }
    }
  })

  const bufferEventGrup = new Map()
  const DEBOUNCE_MS = 900
  const MAX_WAIT_MS = 4500
  const THRESHOLD_GROUP_CANVAS = 3

  async function resolveIdentitasPeserta(_pesertaRaw) {
    let identitas = typeof _pesertaRaw === 'object' && _pesertaRaw !== null
      ? (_pesertaRaw.id || _pesertaRaw.jid || String(_pesertaRaw))
      : String(_pesertaRaw)

    if (identitas.endsWith('@lid')) {
      try {
        const resolvedPN = await koneksiSocketWhatsapp.signalRepository.lidMapping.getPNForLID(identitas)
        if (resolvedPN) identitas = resolvedPN
      } catch (_lidErr) {}
    }
    return identitas
  }

  async function ambilFotoProfil(identitas) {
    try {
      return await koneksiSocketWhatsapp.profilePictureUrl(identitas, 'image')
    } catch (_) {
      // Canvas akan memakai logo Elynn bawaan, bukan foto orang acak.
      return null
    }
  }

  function nomorTampil(identitas) {
    const raw = String(identitas || 'unknown')
    const local = raw.includes('@') ? raw.split('@')[0] : raw
    return local.split(':')[0] || 'unknown'
  }

  function buatKontekInfoForward() {
    return {
      isForwarded: true,
      forwardingScore: 9999999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: config.channelId,
        newsletterName: config.channelName,
        serverMessageId: 143
      }
    }
  }

  async function kirimEventTipeButton(idGrup, kind, bufferGambar, teks, quotedMentions = []) {
    const { ButtonV2 } = await import('./lib/rich.js')
    const btn = new ButtonV2(koneksiSocketWhatsapp)
    btn.setTitle('ELYNN AI')
    btn.setSubtitle(kind === 'welcome' ? 'WELCOME PANEL' : 'GOODBYE PANEL')
    btn.setThumbnail(bufferGambar)
    btn.setBody(teks)
    btn.setFooter('Gunakan tombol di bawah untuk mengatur tampilan welcome atau membuka menu.')
    btn.setContextInfo({
      ...buatKontekInfoForward(),
      mentionedJid: quotedMentions
    })
    btn.addPayload({
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2
      }
    })
    btn.addButton('🎨 WELCOME TYPE', `${config.prefix}welcometype`)
    btn.addButton('📋 ALL MENU', `${config.prefix}allmenu`)
    await btn.send(idGrup, { quoted: null })
  }

  async function kirimEventSingle(idGrup, kind, identitas, namaGrup, totalMember, welcomeType) {
    const tautanFoto = await ambilFotoProfil(identitas)
    const bufferGambar = kind === 'welcome'
      ? await buatCanvasWelcomeElegan(identitas, namaGrup, totalMember, tautanFoto)
      : await buatCanvasLeaveElegan(identitas, namaGrup, totalMember, tautanFoto)

    const username = nomorTampil(identitas)
    const { buildWelcomeEventText, getWelcomeTypePreset } = await import('./lib/welcomeTypePresets.js')
    const preset = getWelcomeTypePreset(welcomeType)
    const teks = buildWelcomeEventText(kind, preset.id, {
      username,
      groupName: namaGrup,
      totalMember,
      eventCount: 1
    })

    if (preset.eventMode === 'buttonv2') {
      await kirimEventTipeButton(idGrup, kind, bufferGambar, teks, [identitas])
      return
    }

    await koneksiSocketWhatsapp.sendMessage(idGrup, {
      image: bufferGambar,
      caption: teks,
      mentions: [identitas],
      contextInfo: buatKontekInfoForward()
    })
  }

  async function kirimEventBatch(idGrup, kind, identities, namaGrup, totalMember, welcomeType) {
    const members = identities.map((identitas, idx) => ({
      username: nomorTampil(identitas),
      memberKe: kind === 'welcome' ? totalMember - identities.length + idx + 1 : totalMember
    }))

    const bufferGambar = kind === 'welcome'
      ? await buatCanvasWelcomeGroupElegan(members, namaGrup, totalMember)
      : await buatCanvasLeaveGroupElegan(members, namaGrup, totalMember)

    const usernames = members.map(item => item.username)
    const { buildWelcomeEventText, getWelcomeTypePreset } = await import('./lib/welcomeTypePresets.js')
    const preset = getWelcomeTypePreset(welcomeType)
    const teks = buildWelcomeEventText(kind, preset.id, {
      usernames,
      username: usernames[0],
      groupName: namaGrup,
      totalMember,
      eventCount: identities.length
    })

    if (preset.eventMode === 'buttonv2') {
      await kirimEventTipeButton(idGrup, kind, bufferGambar, teks, identities)
      return
    }

    await koneksiSocketWhatsapp.sendMessage(idGrup, {
      image: bufferGambar,
      caption: teks,
      mentions: identities,
      contextInfo: buatKontekInfoForward()
    })
  }

  async function flushBufferEventGrup(idGrup) {
    const buf = bufferEventGrup.get(idGrup)
    if (!buf) return
    bufferEventGrup.delete(idGrup)
    if (buf.timer) clearTimeout(buf.timer)

    try {
      const metadataInformasiGrupLengkap = await koneksiSocketWhatsapp.groupMetadata(idGrup)
      const namaGrupTempatKejadianBerlangsung = metadataInformasiGrupLengkap.subject
      const totalPesertaDiDalamGrup = metadataInformasiGrupLengkap.participants.length
      const { getWelcomeType } = await import('./database/welcome.js')
      const welcomeType = await getWelcomeType(idGrup)

      if (buf.add.length === 1) {
        await kirimEventSingle(idGrup, 'welcome', buf.add[0], namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
      } else if (buf.add.length > 1 && buf.add.length <= THRESHOLD_GROUP_CANVAS) {
        for (const identitas of buf.add) {
          await kirimEventSingle(idGrup, 'welcome', identitas, namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
        }
      } else if (buf.add.length > THRESHOLD_GROUP_CANVAS) {
        await kirimEventBatch(idGrup, 'welcome', buf.add, namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
      }

      if (buf.remove.length === 1) {
        await kirimEventSingle(idGrup, 'leave', buf.remove[0], namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
      } else if (buf.remove.length > 1 && buf.remove.length <= THRESHOLD_GROUP_CANVAS) {
        for (const identitas of buf.remove) {
          await kirimEventSingle(idGrup, 'leave', identitas, namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
        }
      } else if (buf.remove.length > THRESHOLD_GROUP_CANVAS) {
        await kirimEventBatch(idGrup, 'leave', buf.remove, namaGrupTempatKejadianBerlangsung, totalPesertaDiDalamGrup, welcomeType)
      }
    } catch (errFlushBuffer) {
      console.error(chalk.red('[FLUSH BUFFER GRUP ERROR]'), errFlushBuffer)
    }
  }

  function antrekanEventKeBuffer(idGrup, identitas, aksi) {
    let buf = bufferEventGrup.get(idGrup)
    if (!buf) {
      buf = { add: [], remove: [], timer: null, firstEventAt: Date.now() }
      bufferEventGrup.set(idGrup, buf)
    }

    if (aksi === 'add' && !buf.add.includes(identitas)) buf.add.push(identitas)
    else if (aksi === 'remove' && !buf.remove.includes(identitas)) buf.remove.push(identitas)

    if (buf.timer) clearTimeout(buf.timer)

    const elapsed = Date.now() - buf.firstEventAt
    const burst = (buf.add.length + buf.remove.length) > 1
    const waktuTunggu = elapsed >= MAX_WAIT_MS ? 0 : burst ? DEBOUNCE_MS : 250

    buf.timer = setTimeout(() => { flushBufferEventGrup(idGrup) }, waktuTunggu)
  }


  koneksiSocketWhatsapp.ev.on('group-participants.update', async (dataPembaruanAnggotaGrupKeluarMasuk) => {
    try {
      const idGrupTempatKejadianBerlangsung = dataPembaruanAnggotaGrupKeluarMasuk.id
      const aksiAnggotaGrupKeluarAtauMasuk = dataPembaruanAnggotaGrupKeluarMasuk.action
      const daftarPesertaYangTerlibatPerubahan = dataPembaruanAnggotaGrupKeluarMasuk.participants

      const pesertaWerewolfTernormalisasi = []
      for (const pesertaRaw of daftarPesertaYangTerlibatPerubahan || []) {
        pesertaWerewolfTernormalisasi.push(await resolveIdentitasPeserta(pesertaRaw))
      }
      const authorRawWerewolf = dataPembaruanAnggotaGrupKeluarMasuk.author || dataPembaruanAnggotaGrupKeluarMasuk.authorPn || dataPembaruanAnggotaGrupKeluarMasuk.authorUsername || ''
      const authorWerewolf = authorRawWerewolf ? await resolveIdentitasPeserta(authorRawWerewolf) : ''
      const botWerewolf = koneksiSocketWhatsapp.user?.id ? await resolveIdentitasPeserta(koneksiSocketWhatsapp.user.id) : ''
      await handleWerewolfParticipantUpdate({
        groupJid: idGrupTempatKejadianBerlangsung,
        action: aksiAnggotaGrupKeluarAtauMasuk,
        participants: pesertaWerewolfTernormalisasi,
        author: authorWerewolf,
        botJid: botWerewolf
      })

      if (aksiAnggotaGrupKeluarAtauMasuk === 'remove' && isKickallInProgress(idGrupTempatKejadianBerlangsung)) {
        return
      }

      const apakahFiturWelcomeGrupAktif = await statusWelcomeGrup(idGrupTempatKejadianBerlangsung)
      if (!apakahFiturWelcomeGrupAktif) return
      if (aksiAnggotaGrupKeluarAtauMasuk !== 'add' && aksiAnggotaGrupKeluarAtauMasuk !== 'remove') return

      for (const _pesertaRaw of daftarPesertaYangTerlibatPerubahan) {
        const identitasPesertaSatuanTerlibat = await resolveIdentitasPeserta(_pesertaRaw)
        antrekanEventKeBuffer(idGrupTempatKejadianBerlangsung, identitasPesertaSatuanTerlibat, aksiAnggotaGrupKeluarAtauMasuk)
      }
    } catch (errorPendeteksiAnggotaGrupKeluarMasuk) {
      console.error(chalk.red('[GROUP PARTICIPANTS ERROR]'), errorPendeteksiAnggotaGrupKeluarMasuk)
    }
  })

  return koneksiSocketWhatsapp
}

inisialisasiSistemBotUtama().catch(kesalahanFatalSistemBerhentiBerjalan => {
  console.error(chalk.red('Fatal error:'), kesalahanFatalSistemBerhentiBerjalan)
  process.exit(1)
})
