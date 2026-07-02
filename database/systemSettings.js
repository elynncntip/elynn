//---------------------[ DATABASE: SYSTEMSETTINGS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
import config from '../settings/settings.js'
const DIR = './database/data'
const FILE = `${DIR}/system-settings.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

const DEFAULTS = Object.freeze({ autoread: true, autoTyping: config.autoTyping !== false, antiSpam: config.antiSpam !== false })

function load() {
  if (!existsSync(FILE)) return { ...DEFAULTS }
  try { return { ...DEFAULTS, ...JSON.parse(readFileSync(FILE, 'utf8')) } }
  catch { return { ...DEFAULTS } }
}
function save(data) { writeFileSync(TMP, JSON.stringify(data, null, 2)); renameSync(TMP, FILE) }
function setFlag(key, value) {
  const data = { ...load(), [key]: Boolean(value), updatedAt: Date.now() }
  save(data)
  return data[key]
}

export function isAutoreadEnabled() { return load().autoread !== false }
export function setAutoreadEnabled(value) { return setFlag('autoread', value) }
export function isAutoTypingEnabled() { return load().autoTyping !== false }
export function setAutoTypingEnabled(value) { return setFlag('autoTyping', value) }
export function isAntiSpamEnabled() { return load().antiSpam !== false }
export function setAntiSpamEnabled(value) { return setFlag('antiSpam', value) }
export function getSystemSettings() { return load() }

export default {
  isAutoreadEnabled, setAutoreadEnabled,
  isAutoTypingEnabled, setAutoTypingEnabled,
  isAntiSpamEnabled, setAntiSpamEnabled,
  getSystemSettings
}
