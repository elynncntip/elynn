//---------------------[ DATABASE: RPGSETTINGS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
const DIR = './database/data'
const FILE = `${DIR}/rpg-settings.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })
function load() {
  if (!existsSync(FILE)) return { enabled: true, updatedAt: 0, updatedBy: '' }
  try { return { enabled: true, updatedAt: 0, updatedBy: '', ...JSON.parse(readFileSync(FILE, 'utf8')) } } catch { return { enabled: true, updatedAt: 0, updatedBy: '' } }
}
function save(data) { writeFileSync(TMP, JSON.stringify(data, null, 2)); renameSync(TMP, FILE) }
export function isRpgEnabled() { return load().enabled !== false }
export function setRpgEnabled(enabled, updatedBy = '') { const data = { ...load(), enabled: !!enabled, updatedAt: Date.now(), updatedBy }; save(data); return data.enabled }
export function getRpgSettings() { return load() }
export default { isRpgEnabled, setRpgEnabled, getRpgSettings }
