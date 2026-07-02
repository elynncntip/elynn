#!/usr/bin/env node
//---------------------[ SCRIPTS: ENSURE NATIVE ] -----------------------\\

import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { chmod, rename, rm } from 'node:fs/promises'
import https from 'node:https'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import config from '../settings/settings.js'

const require = createRequire(import.meta.url)
const SCRIPT_FILE = fileURLToPath(import.meta.url)
const ROOT = path.resolve(path.dirname(SCRIPT_FILE), '..')
const NATIVE_DIR = path.join(ROOT, 'native', 'elynn_fast')
const nativeConfig = config.native || {}
const configuredRuntimePath = String(nativeConfig.runtimePath || './.elynn-native')
const RUNTIME_DIR = path.resolve(ROOT, configuredRuntimePath)
const CARGO_HOME = nativeConfig.cargoHome
  ? path.resolve(ROOT, String(nativeConfig.cargoHome))
  : path.join(RUNTIME_DIR, 'cargo')
const RUSTUP_HOME = nativeConfig.rustupHome
  ? path.resolve(ROOT, String(nativeConfig.rustupHome))
  : path.join(RUNTIME_DIR, 'rustup')
const STATE_FILE = path.join(RUNTIME_DIR, 'build-state.json')
const RUSTUP_INIT = path.join(RUNTIME_DIR, 'rustup-init')

function log(message) {
  console.log(`[NATIVE] ${message}`)
}

function warn(message) {
  console.warn(`[NATIVE] ${message}`)
}

function normalizeMode(value) {
  const mode = String(value || 'auto').trim().toLowerCase()
  return ['auto', 'off', 'required', 'rebuild'].includes(mode) ? mode : 'auto'
}

function executableName(name) {
  return process.platform === 'win32' ? `${name}.exe` : name
}

function findExecutable(name, extraDirs = []) {
  const fileName = executableName(name)
  const dirs = [
    ...extraDirs,
    ...(process.env.PATH || '').split(path.delimiter),
    path.join(CARGO_HOME, 'bin'),
    process.env.HOME ? path.join(process.env.HOME, '.cargo', 'bin') : ''
  ].filter(Boolean)

  for (const dir of dirs) {
    const candidate = path.join(dir, fileName)
    if (existsSync(candidate)) return candidate
  }
  return null
}

function libcFamily() {
  if (process.platform !== 'linux') return 'unknown'
  try {
    const report = process.report?.getReport?.()
    return report?.header?.glibcVersionRuntime ? 'gnu' : 'musl'
  } catch {
    return 'gnu'
  }
}

function rustTarget() {
  if (process.platform !== 'linux') return null
  const architecture = process.arch === 'x64'
    ? 'x86_64'
    : process.arch === 'arm64'
      ? 'aarch64'
      : null
  return architecture ? `${architecture}-unknown-linux-${libcFamily()}` : null
}

function nativeFiles() {
  if (!existsSync(NATIVE_DIR)) return []
  return readdirSync(NATIVE_DIR, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.node'))
    .map(entry => path.join(NATIVE_DIR, entry.name))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
}

function loadBinding(file) {
  try {
    const resolved = require.resolve(file)
    delete require.cache[resolved]
    const binding = require(resolved)
    const hasMatcher = typeof binding?.CommandMatcher === 'function'
    const hasFunction = typeof binding?.closestCommand === 'function' || typeof binding?.closest_command === 'function'
    if (!hasMatcher && !hasFunction) throw new Error('export matcher tidak ditemukan')
    return { ok: true, binding }
  } catch (error) {
    return { ok: false, error }
  }
}

function usableBinary() {
  for (const file of nativeFiles()) {
    const loaded = loadBinding(file)
    if (loaded.ok) return { file, binding: loaded.binding }
  }
  return null
}

function collectSourceFiles(dir) {
  const result = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'target' || entry.name.endsWith('.node')) continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) result.push(...collectSourceFiles(fullPath))
    else if (/\.(rs|toml|json|lock)$/i.test(entry.name) || entry.name === 'build.rs') result.push(fullPath)
  }
  return result.sort()
}

function sourceHash() {
  const hash = createHash('sha256')
  hash.update(`platform=${process.platform};arch=${process.arch};libc=${libcFamily()};napi=${process.versions.napi || ''}\n`)
  for (const file of collectSourceFiles(NATIVE_DIR)) {
    hash.update(path.relative(NATIVE_DIR, file))
    hash.update('\0')
    hash.update(readFileSync(file))
    hash.update('\0')
  }
  return hash.digest('hex')
}

function readState() {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'))
  } catch {
    return null
  }
}

function writeState(data) {
  mkdirSync(RUNTIME_DIR, { recursive: true })
  writeFileSync(STATE_FILE, JSON.stringify(data, null, 2) + '\n')
}

function safeWriteState(data) {
  try {
    writeState(data)
    return true
  } catch (error) {
    warn(`Build state tidak dapat disimpan: ${error.message}`)
    return false
  }
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || ROOT,
      env: options.env || process.env,
      stdio: options.stdio || 'inherit',
      shell: false
    })
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) resolve({ code, signal })
      else reject(new Error(`${path.basename(command)} gagal (${signal || `exit ${code}`})`))
    })
  })
}

function download(url, destination, redirects = 5) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      headers: { 'user-agent': 'ElynnBot-Native-Builder/1.2' }
    }, response => {
      const status = response.statusCode || 0
      if ([301, 302, 303, 307, 308].includes(status) && response.headers.location && redirects > 0) {
        response.resume()
        const next = new URL(response.headers.location, url).toString()
        download(next, destination, redirects - 1).then(resolve, reject)
        return
      }
      if (status < 200 || status >= 300) {
        response.resume()
        reject(new Error(`download gagal: HTTP ${status}`))
        return
      }

      mkdirSync(path.dirname(destination), { recursive: true })
      const temporary = `${destination}.part`
      const stream = createWriteStream(temporary, { mode: 0o755 })
      response.pipe(stream)
      stream.once('finish', async () => {
        stream.close()
        try {
          await chmod(temporary, 0o755)
          await rm(destination, { force: true })
          await rename(temporary, destination)
          resolve(destination)
        } catch (error) {
          reject(error)
        }
      })
      stream.once('error', reject)
    })
    request.setTimeout(30_000, () => request.destroy(new Error('download rustup timeout')))
    request.once('error', reject)
  })
}

async function ensureRustToolchain({ autoInstall }) {
  let cargo = findExecutable('cargo')
  if (cargo) return cargo
  if (!autoInstall) return null

  const target = rustTarget()
  if (!target) throw new Error(`auto-install Rust belum mendukung ${process.platform}/${process.arch}`)

  mkdirSync(RUNTIME_DIR, { recursive: true })
  const rustupUrl = `https://static.rust-lang.org/rustup/dist/${target}/rustup-init`
  log(`Cargo belum ada. Menginstal Rust stable minimal secara lokal untuk ${target}...`)
  await download(rustupUrl, RUSTUP_INIT)

  const installEnv = {
    ...process.env,
    CARGO_HOME,
    RUSTUP_HOME,
    RUSTUP_INIT_SKIP_PATH_CHECK: 'yes',
    PATH: `${path.join(CARGO_HOME, 'bin')}${path.delimiter}${process.env.PATH || ''}`
  }

  await run(RUSTUP_INIT, [
    '-y',
    '--profile', 'minimal',
    '--default-toolchain', 'stable',
    '--no-modify-path'
  ], { env: installEnv })

  cargo = findExecutable('cargo', [path.join(CARGO_HOME, 'bin')])
  if (!cargo) throw new Error('Rust terpasang tetapi cargo tidak ditemukan')
  return cargo
}

async function ensureNapiCli(env) {
  const cliPackage = path.join(NATIVE_DIR, 'node_modules', '@napi-rs', 'cli', 'package.json')
  if (existsSync(cliPackage)) return

  const npm = findExecutable('npm')
  if (!npm) throw new Error('npm tidak ditemukan')
  log('Menginstal dependency builder NAPI-RS di native/elynn_fast...')
  await run(npm, ['install', '--include=dev', '--no-audit', '--no-fund'], {
    cwd: NATIVE_DIR,
    env: { ...env, NODE_ENV: 'development' }
  })
}

export async function ensureNative(options = {}) {
  const argv = new Set(process.argv.slice(2))
  const mode = normalizeMode(options.mode || nativeConfig.mode)
  const required = options.required ?? (argv.has('--required') || mode === 'required')
  const force = options.force ?? (argv.has('--force') || mode === 'rebuild')
  const autoInstall = options.autoInstall ?? nativeConfig.autoInstallRust !== false

  if (mode === 'off') {
    log('Native matcher dimatikan. Bot memakai fallback JavaScript.')
    return { enabled: false, skipped: true, reason: 'disabled' }
  }

  if (!existsSync(NATIVE_DIR)) {
    const error = new Error(`folder native tidak ditemukan: ${NATIVE_DIR}`)
    if (required) throw error
    warn(`${error.message}. Fallback JavaScript tetap dipakai.`)
    return { enabled: false, error }
  }

  mkdirSync(RUNTIME_DIR, { recursive: true })
  const hash = sourceHash()
  const state = readState()
  const current = usableBinary()
  const retryAfterMs = Number(state?.retryAfterMs || 0)

  if (!force && !current && state?.failedSourceHash === hash && retryAfterMs > Date.now()) {
    const retryAt = new Date(retryAfterMs).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
    warn(`Build sebelumnya gagal. Retry otomatis ditunda sampai ${retryAt}.`)
    warn('Bot langsung memakai fallback JavaScript. Jalankan `npm run native:rebuild` untuk mencoba sekarang.')
    return { enabled: false, skipped: true, reason: 'failure-backoff' }
  }

  if (!force && current && state?.sourceHash === hash) {
    log(`Rust siap: ${path.basename(current.file)} (cache build valid).`)
    return { enabled: true, rebuilt: false, file: current.file }
  }

  const startedAt = Date.now()
  try {
    const cargo = await ensureRustToolchain({ autoInstall })
    if (!cargo) throw new Error('cargo tidak tersedia dan auto-install Rust dimatikan')

    const cargoBin = path.dirname(cargo)
    const env = {
      ...process.env,
      CARGO_HOME,
      RUSTUP_HOME,
      PATH: `${cargoBin}${path.delimiter}${process.env.PATH || ''}`,
      CARGO_TERM_COLOR: String(nativeConfig.cargoTermColor || 'always')
    }

    if (!findExecutable('cc') && !findExecutable('gcc') && !findExecutable('clang')) {
      warn('C linker tidak terdeteksi. Jalankan `npm run setup:native-system` bila proses build gagal.')
    }

    await ensureNapiCli(env)
    log(force ? 'Memaksa rebuild addon Rust...' : 'Membangun addon Rust karena binary belum ada atau source berubah...')

    const npm = findExecutable('npm')
    if (!npm) throw new Error('npm tidak ditemukan')
    await run(npm, ['run', 'build'], { cwd: NATIVE_DIR, env })

    const built = usableBinary()
    if (!built) throw new Error('build selesai tetapi binary .node tidak dapat dimuat')

    const durationMs = Date.now() - startedAt
    safeWriteState({
      sourceHash: hash,
      binary: path.basename(built.file),
      platform: process.platform,
      arch: process.arch,
      libc: libcFamily(),
      node: process.version,
      napi: process.versions.napi || null,
      builtAt: new Date().toISOString(),
      durationMs
    })

    log(`Rust aktif: ${path.basename(built.file)} (${(durationMs / 1000).toFixed(1)} detik).`)
    return { enabled: true, rebuilt: true, file: built.file, durationMs }
  } catch (error) {
    if (!required) {
      const failureBackoffMinutes = Math.max(5, Number(nativeConfig.retryMinutes || 360))
      safeWriteState({
        failedSourceHash: hash,
        failedAt: new Date().toISOString(),
        retryAfterMs: Date.now() + failureBackoffMinutes * 60_000,
        platform: process.platform,
        arch: process.arch,
        libc: libcFamily(),
        error: String(error?.message || error).slice(0, 1000)
      })
    }
    if (required) throw error
    warn(`Build Rust gagal: ${error.message}`)
    warn('Bot tetap dijalankan dengan matcher JavaScript. Gunakan `npm run native:rebuild` untuk mencoba sekarang.')
    return { enabled: false, error }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_FILE
if (isMain) {
  ensureNative()
    .then(result => {
      if (result.enabled) process.exitCode = 0
      else if (process.argv.includes('--required')) process.exitCode = 1
    })
    .catch(error => {
      console.error(`[NATIVE] FATAL: ${error.stack || error.message}`)
      process.exitCode = 1
    })
}
