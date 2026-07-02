//---------------------[ DATABASE: ACHIEVEMENT ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
const DATA_DIR = './database/data'; const DB_PATH = `${DATA_DIR}/achievement.json`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
function loadDB() { if (!existsSync(DB_PATH)) { writeFileSync(DB_PATH, '{}'); return {} } try { return JSON.parse(readFileSync(DB_PATH, 'utf8')) } catch { return {} } }
function saveDB(data) { writeFileSync(DB_PATH, JSON.stringify(data, null, 2)) }
export function getClaimed(jid) { return loadDB()[jid] || [] }
export function claim(jid, ids) { const db = loadDB(); const current = new Set(db[jid] || []); ids.forEach(id => current.add(id)); db[jid] = [...current]; saveDB(db); return db[jid] }
export default { getClaimed, claim }
