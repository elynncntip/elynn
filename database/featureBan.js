//---------------------[ DATABASE: FEATUREBAN ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
const DIR = './database/data'
const FILE = `${DIR}/feature-ban.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })
function blank() { return { global: {}, groups: {} } }
function load() { if (!existsSync(FILE)) return blank(); try { const x = JSON.parse(readFileSync(FILE, 'utf8')); return { global: x.global || {}, groups: x.groups || {} } } catch { return blank() } }
function save(data) { writeFileSync(TMP, JSON.stringify(data, null, 2)); renameSync(TMP, FILE) }
function clean(command) { return String(command || '').trim().replace(/^[.!/#]/, '').toLowerCase() }
export function banFeature(command, scope = 'global', actor = '', reason = '') {
  const cmd = clean(command); if (!cmd) return false
  const data = load(); const target = scope === 'global' ? data.global : (data.groups[scope] ||= {})
  target[cmd] = { command: cmd, actor, reason: String(reason || '').slice(0, 120), createdAt: Date.now() }; save(data); return true
}
export function unbanFeature(command, scope = 'global') {
  const cmd = clean(command); const data = load(); const target = scope === 'global' ? data.global : data.groups[scope]
  if (!target?.[cmd]) return false; delete target[cmd]; if (scope !== 'global' && Object.keys(target).length === 0) delete data.groups[scope]; save(data); return true
}
export function isFeatureBanned(command, groupJid = '') {
  const cmd = clean(command); const data = load(); return data.global[cmd] || (groupJid && data.groups[groupJid]?.[cmd]) || null
}
export function listFeatureBans(scope = 'global') { const data = load(); return Object.values(scope === 'global' ? data.global : data.groups[scope] || {}) }
export function listAllFeatureBans(groupJid = '') { const data = load(); return { global: Object.values(data.global), group: groupJid ? Object.values(data.groups[groupJid] || {}) : [] } }
export default { banFeature, unbanFeature, isFeatureBanned, listFeatureBans, listAllFeatureBans }
