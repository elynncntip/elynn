//---------------------[ SRC: SESSION GUARD ] -----------------------\\

import { readFile, writeFile } from 'fs/promises'
import { createHash } from 'crypto'
import https from 'https'
import path from 'path'
import chalk from 'chalk'

const GUARD_FILE = '.elynn_guard'
let _guardActive = false

function getPublicIP() {
  return new Promise((resolve) => {
    const req = https.get('https://api.ipify.org?format=text', (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve({ ip: data.trim(), reliable: true }))
    })
    // Dulu di sini, kalau request gagal/timeout (network hiccup sesaat, bukan IP
    // server yang beneran ganti), fallback-nya os.hostname() — itu BUKAN IP, jadi
    // hash-nya otomatis beda dari yang ke-save sebelumnya, guard mikir "IP beda"
    // padahal IP server gak berubah sama sekali, terus process.exit(1). Ini
    // penyebab bot suka mati sendiri pas restart secara acak (tiap kali ipify
    // lagi lambat/gak kebuka pas boot). Sekarang ditandain reliable:false biar
    // dianggap tetap "tidak diketahui", bukan langsung dianggap IP baru yang valid.
    req.on('error', () => {
      import('os').then(os => resolve({ ip: os.hostname(), reliable: false }))
    })
    req.setTimeout(5000, () => {
      req.destroy()
      import('os').then(os => resolve({ ip: os.hostname(), reliable: false }))
    })
  })
}

function hashIP(ip) {
  return createHash('sha256').update(ip + 'elynn-guard-salt-2025').digest('hex')
}

async function readGuard(guardPath) {
  try {
    const raw = await readFile(guardPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

async function writeGuard(guardPath, data) {
  await writeFile(guardPath, JSON.stringify(data, null, 2))
}

export async function sessionGuard(options = {}) {
  const {
    sessionFile = './auth_state.json',
    onBlock = null,
    silent = false,
  } = options

  _guardActive = true

  const guardPath = path.resolve(
    path.dirname(path.resolve(sessionFile)),
    GUARD_FILE
  )

  const log = (msg) => {
    if (!silent) console.log(chalk.magenta('[ ✦ ]') + chalk.bold.white(' ELYNN GUARD: ') + chalk.cyan(msg))
  }

  log(chalk.yellow('Mengaktifkan proteksi session...'))

  const { ip: currentIP, reliable } = await getPublicIP()
  const currentHash = hashIP(currentIP)

  log(`IP Server: ${chalk.bold.green(currentIP)}${reliable ? '' : chalk.gray(' (gagal fetch IP publik, pakai fallback)')}`)

  const existing = await readGuard(guardPath)

  if (!existing) {
    // Kalau fetch IP publik gagal (reliable:false) pas PERTAMA KALI guard dibuat,
    // jangan simpen hash dari fallback hostname — itu bakal jadi baseline yang salah
    // dan bikin run berikutnya (pas ipify berhasil dapet IP asli) keliatan "beda".
    // Skip aja nyimpen guard kali ini, coba lagi run berikutnya.
    if (!reliable) {
      log(chalk.yellow('Skip pendaftaran guard (IP publik gak kebaca), coba lagi nanti.'))
      return true
    }
    await writeGuard(guardPath, {
      ipHash: currentHash,
      createdAt: new Date().toISOString(),
      version: '1.0.0',
    })
    log(chalk.green('Session terdaftar di server ini ✅'))
    return true
  }

  if (existing.ipHash !== currentHash) {
    // Kalau IP yang kebaca sekarang gak reliable (network/API ipify lagi bermasalah),
    // JANGAN block — ini kemungkinan besar false alarm, bukan IP server yang beneran
    // ganti. Cuma warning di log, bot tetep jalan seperti biasa.
    if (!reliable) {
      log(chalk.yellow('⚠️ Gak bisa verifikasi IP publik (network/ipify bermasalah) — guard di-skip sementara, bot tetap jalan.'))
      return true
    }

    console.error(chalk.bgRed.bold.white('\n┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓'))
    console.error(chalk.bgRed.bold.white('┃   ⚠️  ELYNN GUARD — SESSION BLOCK   ┃'))
    console.error(chalk.bgRed.bold.white('┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛'))
    console.error(chalk.red('  Session ini tidak bisa digunakan'))
    console.error(chalk.red('  di server ini karena IP berbeda.\n'))
    console.error(chalk.yellow('  Session hanya bisa berjalan di'))
    console.error(chalk.yellow('  server tempat session dibuat.\n'))
    console.error(chalk.gray(`  Hapus file: ${chalk.bold(GUARD_FILE)} lalu jalankan ulang.\n`))

    if (typeof onBlock === 'function') {
      await onBlock({ currentIP, guardPath })
    }

    process.exit(1)
  }

  log(chalk.green('IP cocok, session aman ✅'))
  return true
}

export function isGuardActive() {
  return _guardActive
}

export async function resetGuard(sessionFile = './auth_state.json') {
  const guardPath = path.resolve(
    path.dirname(path.resolve(sessionFile)),
    GUARD_FILE
  )
  try {
    const { unlink } = await import('fs/promises')
    await unlink(guardPath)
    console.log(chalk.magenta('[ ✦ ]') + chalk.bold.white(' ELYNN GUARD: ') + chalk.green('Guard direset, silakan jalankan ulang bot.'))
    return true
  } catch {
    return false
  }
}
