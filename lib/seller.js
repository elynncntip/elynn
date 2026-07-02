//---------------------[ LIB: SELLER ] -----------------------\\

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { dirname } from 'path'
import { isOwner } from '../database/owner.js'

const dbPath = './database/sellers.json'

function ensureFileExists(path) {
  const dir = dirname(path)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  if (!existsSync(path)) {
    writeFileSync(path, JSON.stringify([]))
  }
}

export function getSellers() {
  ensureFileExists(dbPath)
  return JSON.parse(readFileSync(dbPath, 'utf-8'))
}

export function addSeller(jid) {
  const sellers = getSellers()
  if (!sellers.includes(jid)) {
    sellers.push(jid)
    writeFileSync(dbPath, JSON.stringify(sellers))
  }
}

export function removeSeller(jid) {
  let sellers = getSellers()
  sellers = sellers.filter(s => s !== jid)
  writeFileSync(dbPath, JSON.stringify(sellers))
}

export function isSeller(jid) {

  if (isOwner(jid)) return true
  return getSellers().includes(jid)
}
