#!/usr/bin/env node
//---------------------[ SCRIPTS: START ] -----------------------\\

import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ensureNative } from './ensure-native.js'
import config from '../settings/settings.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const ANSI={cyan:'\x1b[36m',green:'\x1b[32m',yellow:'\x1b[33m',red:'\x1b[31m',bold:'\x1b[1m',reset:'\x1b[0m'}
const SPINNER=['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏']
function overwrite(text){process.stdout.write(`\r\x1b[2K${text}`)}
async function ensureDependencies(env){
  const requiredModules=['elynn-baileys','axios','chalk','tsx','archiver','adm-zip','cloudflared']
  const missing=requiredModules.filter(name=>!fs.existsSync(path.join(ROOT,'node_modules',name)))
  if(!missing.length)return
  console.log(`${ANSI.yellow}[DEPENDENCY] Modul belum tersedia: ${missing.join(', ')}${ANSI.reset}`)
  await new Promise((resolve,reject)=>{
    const child=spawn(process.platform==='win32'?'npm.cmd':'npm',['install','--no-audit','--no-fund'],{cwd:ROOT,env,stdio:['ignore','pipe','pipe'],shell:false})
    let frame=0,progress=4,lastLine='Mempersiapkan dependency',stderr=''
    const timer=setInterval(()=>{progress=Math.min(94,progress+0.7);const done=Math.round(progress/5);overwrite(`${ANSI.cyan}${SPINNER[frame++%SPINNER.length]}${ANSI.reset} npm install ${ANSI.yellow}[${'█'.repeat(done)}${'░'.repeat(20-done)}] ${Math.round(progress)}%${ANSI.reset} ${lastLine.slice(0,60)}`)},90)
    const parse=chunk=>{const text=String(chunk);for(const line of text.split(/\r?\n/)){const clean=line.trim();if(clean)lastLine=clean.replace(/\x1b\[[0-9;]*m/g,'')} }
    child.stdout.on('data',parse);child.stderr.on('data',c=>{stderr=(stderr+String(c)).slice(-4000);parse(c)})
    child.once('error',e=>{clearInterval(timer);overwrite(`${ANSI.red}✗ npm install gagal dijalankan: ${e.message}${ANSI.reset}\n`);reject(e)})
    child.once('exit',code=>{clearInterval(timer);if(code===0){overwrite(`${ANSI.green}✓ npm install [${'█'.repeat(20)}] 100% dependency siap.${ANSI.reset}\n`);resolve()}else{overwrite(`${ANSI.red}✗ npm install gagal (exit ${code}).${ANSI.reset}\n`);console.error(`${ANSI.yellow}Periksa koneksi internet, versi Node.js, ruang disk, lalu jalankan npm install manual.\n${stderr.slice(-1200)}${ANSI.reset}`);reject(new Error(`npm install exit ${code}`))}})
  })
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env,
      stdio: 'inherit',
      shell: false
    })
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) resolve()
      else reject(new Error(`${path.basename(command)} gagal (${signal || `exit ${code}`})`))
    })
  })
}

const cpuCount = typeof os.availableParallelism === 'function'
  ? os.availableParallelism()
  : os.cpus().length

const performanceConfig = config.performance || {}
const configuredThreadpoolSize = Number(performanceConfig.uvThreadpoolSize || 0)
const automaticThreadpoolSize = Math.min(
  Number(performanceConfig.maxThreadpoolSize || 16),
  Math.max(
    Number(performanceConfig.minThreadpoolSize || 4),
    cpuCount * Number(performanceConfig.threadpoolMultiplier || 2)
  )
)
const uvThreadpoolSize = configuredThreadpoolSize > 0
  ? configuredThreadpoolSize
  : automaticThreadpoolSize

const childEnv = {
  ...process.env,
  UV_THREADPOOL_SIZE: String(uvThreadpoolSize)
}

console.log(`${ANSI.cyan}${ANSI.bold}[ELYNN BOOT]${ANSI.reset} Node ${process.version} | ${process.platform}/${process.arch} | UV pool ${childEnv.UV_THREADPOOL_SIZE}`)
await ensureDependencies(childEnv)
await ensureNative()
await run(process.execPath, ['install-font.js'], childEnv)

const bot = spawn(process.execPath, ['index.js'], {
  cwd: ROOT,
  env: childEnv,
  stdio: 'inherit',
  shell: false
})

let forwardingSignal = false
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    if (forwardingSignal) return
    forwardingSignal = true
    if (!bot.killed) bot.kill(signal)
    setTimeout(() => process.exit(0), 10_000).unref()
  })
}

bot.once('error', error => {
  console.error(`[BOOT] Gagal menjalankan bot: ${error.stack || error.message}`)
  process.exit(1)
})

bot.once('exit', (code, signal) => {
  if (signal) {
    console.log(`[BOOT] Bot berhenti karena ${signal}.`)
    process.exit(0)
  }
  process.exit(code ?? 1)
})
