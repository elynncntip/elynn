//---------------------[ DATABASE: SIMILARITY ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { config } from '../settings/settings.js'

const DB_PATH = './database/data/similarity.json'
let memoryCache = null

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function loadDB() {
  if (memoryCache) return memoryCache

  if (!existsSync(DB_PATH)) {
    memoryCache = { enabled: null }
    writeFileSync(DB_PATH, JSON.stringify(memoryCache))
    return memoryCache
  }

  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf-8'))
    memoryCache = { enabled: parsed?.enabled ?? null }
  } catch {
    memoryCache = { enabled: null }
  }

  return memoryCache
}

function saveDB(data) {
  memoryCache = { enabled: data?.enabled ?? null }
  writeFileSync(DB_PATH, JSON.stringify(memoryCache, null, 2))
}

export function isSimilarityEnabled() {
  const db = loadDB()
  if (db.enabled === null) return config.similaritySuggestion !== false
  return db.enabled
}

export function setSimilarityEnabled(value) {
  const db = loadDB()
  db.enabled = Boolean(value)
  saveDB(db)
  return db.enabled
}
