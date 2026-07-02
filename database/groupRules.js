//---------------------[ DATABASE: GROUPRULES ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
const DATA_DIR = './database/data'; const DB_PATH = `${DATA_DIR}/groupRules.json`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
function loadDB() { if (!existsSync(DB_PATH)) { writeFileSync(DB_PATH, '{}'); return {} } try { return JSON.parse(readFileSync(DB_PATH, 'utf8')) } catch { return {} } }
function saveDB(data) { writeFileSync(DB_PATH, JSON.stringify(data, null, 2)) }
export function getRules(group) { return loadDB()[group] || null }
export function setRules(group, text, editor) { const db = loadDB(); db[group] = { text, editor, updatedAt: Date.now() }; saveDB(db); return db[group] }
export default { getRules, setRules }
