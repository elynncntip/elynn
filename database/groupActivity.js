//---------------------[ DATABASE: GROUPACTIVITY ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
const DATA_DIR = './database/data'; const DB_PATH = `${DATA_DIR}/groupActivity.json`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
function loadDB() { if (!existsSync(DB_PATH)) { writeFileSync(DB_PATH, '{}'); return {} } try { return JSON.parse(readFileSync(DB_PATH, 'utf8')) } catch { return {} } }
const cache = loadDB()
let saveTimer = null
function scheduleSave() {
  if (saveTimer) return
  saveTimer = setTimeout(() => {
    saveTimer = null
    writeFileSync(DB_PATH, JSON.stringify(cache, null, 2))
  }, 500)
  saveTimer.unref?.()
}
export function track(group, jid) { cache[group] ||= {}; cache[group][jid] ||= { count: 0, lastAt: 0 }; cache[group][jid].count++; cache[group][jid].lastAt = Date.now(); scheduleSave() }
export function getGroupActivity(group) { return cache[group] || {} }
export default { track, getGroupActivity }
