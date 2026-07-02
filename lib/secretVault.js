//---------------------[ LIB: SECRET VAULT ] -----------------------\\

import fs from 'node:fs'
import path from 'node:path'
import apiSettings from '../settings/settings-api.js'

const vault = globalThis.__elynnSecretVault || new Map()
globalThis.__elynnSecretVault = vault

// dashboardToken: prioritas ke env var DASHBOARD_TOKEN dulu. Kenapa: settings-api.js
// nilai dashboardToken-nya di-scrub (dikosongin) tiap boot lewat
// scrubSecretsFromSettingsFile() biar gak plaintext nangkring di file — tapi itu
// bikin token HILANG PERMANEN dari disk begitu di-scrub sekali, dan restart
// berikutnya baca file yang udah kosong → vault ikut kosong → dashboard API mati
// terus meskipun awalnya udah pernah diisi. Env var gak kena scrub sama sekali dan
// persist di panel (Startup > Variables), jadi itu sumber yang stabil buat token ini.
// vercelApiKey/netlifyToken tetep dari file soalnya emang gak dipakai berulang tiap
// boot kayak dashboardToken.
const envDashboardToken = String(process.env.DASHBOARD_TOKEN || '').trim()
if (envDashboardToken) vault.set('dashboardToken', envDashboardToken)

for (const key of ['dashboardToken', 'vercelApiKey', 'netlifyToken']) {
  if (key === 'dashboardToken' && vault.has('dashboardToken')) continue
  const value = String(apiSettings[key] || '').trim()
  if (value) vault.set(key, value)
}
export function getSecret(name){ return String(vault.get(name)||'') }
export function hasSecret(name){ return Boolean(getSecret(name)) }
export function forgetSecret(name){ vault.delete(name) }
export function scrubSecretsFromSettingsFile(names=['vercelApiKey','netlifyToken']){
  // dashboardToken SENGAJA gak lagi ikut di-scrub dari sini secara default — env var
  // di atas sekarang jadi sumber utamanya, dan scrub yang dulu tanpa syarat tiap boot
  // itu yang bikin token ke-wipe permanen dari settings-api.js. Kalau memang mau tetap
  // pakai file (bukan env var) untuk dashboardToken, panggil manual dengan
  // scrubSecretsFromSettingsFile(['dashboardToken']).
  const file=path.resolve('settings/settings-api.js')
  try {
    let source=fs.readFileSync(file,'utf8')
    for(const name of names){
      source=source.replace(new RegExp(`(${name}\\s*:\\s*env\\([^,]+,\\s*)['\"][^'\"]*['\"](\\s*\\))`,'g'),`$1''$2`)
      source=source.replace(new RegExp(`(${name}\\s*:\\s*)['\"][^'\"]*['\"]`,'g'),`$1''`)
    }
    fs.writeFileSync(file,source)
    return true
  } catch { return false }
}
export default {getSecret,hasSecret,forgetSecret,scrubSecretsFromSettingsFile}
