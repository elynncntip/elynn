//---------------------[ LIB: SELLER ] -----------------------\\

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { dirname } from 'path'
import { isOwner } from '../database/owner.js'

const dbPath = './database/sellers.json'

function ensureFileExists(path: string) {
  const dir = dirname(path)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  if (!existsSync(path)) {
    writeFileSync(path, JSON.stringify([]))
  }
}

export function getSellers(): string[] {
  ensureFileExists(dbPath)
  return JSON.parse(readFileSync(dbPath, 'utf-8'))
}

export function addSeller(jid: string): void {
  const sellers = getSellers()
  if (!sellers.includes(jid)) {
    sellers.push(jid)
    writeFileSync(dbPath, JSON.stringify(sellers))
  }
}

export function removeSeller(jid: string): void {
  let sellers = getSellers()
  sellers = sellers.filter(s => s !== jid)
  writeFileSync(dbPath, JSON.stringify(sellers))
}

export function isSeller(jid: string): boolean {

  if (isOwner(jid)) return true
  return getSellers().includes(jid)
}
