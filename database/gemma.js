//---------------------[ DATABASE: GEMMA SESSION ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/gemma.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

function load() {
  if (!existsSync(FILE)) return {}
  try { return JSON.parse(readFileSync(FILE, 'utf8')) || {} } catch { return {} }
}
function save(db) {
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}
export function getGemmaSession(jid) {
  return load()[String(jid)]?.sessionId || null
}
export function setGemmaSession(jid, sessionId, name = 'User') {
  const db = load()
  db[String(jid)] = { sessionId: sessionId || null, name, updatedAt: Date.now() }
  save(db)
  return db[String(jid)]
}
export function clearGemmaSession(jid) {
  const db = load()
  delete db[String(jid)]
  save(db)
}
