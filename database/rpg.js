//---------------------[ DATABASE: RPG ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'fs'
import { config } from '../settings/settings.js'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/rpg.json`
const TMP_PATH = `${DATA_DIR}/rpg.json.tmp`

let levelUpNotifier = null

export function setLevelUpNotifier(notifier) {
  levelUpNotifier = typeof notifier === 'function' ? notifier : null
}

export function setUserDisplayName(jid, name) {
  const cleanName = String(name || '').trim().slice(0, 80)
  if (!cleanName) return getUser(jid)
  const user = getUser(jid)
  if (user.name === cleanName) return user
  return updateUser(jid, { name: cleanName })
}

function calculateCombatStats(user, level = Number(user?.level || 1)) {
  const equipment = user?.equipment || {}
  const gear = [equipment.weapon, equipment.armor, equipment.accessory].filter(Boolean)
  const gemMap = { ruby: { atk: 3, def: 0, hp: 0 }, sapphire: { atk: 0, def: 3, hp: 0 }, emerald: { atk: 0, def: 0, hp: 12 } }
  const gems = Array.isArray(equipment.gems) ? equipment.gems : []
  const bonus = (key) => gear.reduce((sum, item) => sum + Number(item?.[key] || 0), 0) + gems.reduce((sum, id) => sum + Number(gemMap[id]?.[key] || 0), 0) + Number(user?.jobBonuses?.[key] || 0) + Number(user?.raceBonuses?.[key] || 0)
  return {
    maxHp: (Number(config?.rpg?.startHp) || 100) + (level - 1) * 10 + Number(user?.skillTree?.vitality || 0) * 8 + bonus('hp'),
    atk: (Number(config?.rpg?.startAtk) || 10) + (level - 1) * 2 + Number(user?.skillTree?.power || 0) * 2 + bonus('atk'),
    def: (Number(config?.rpg?.startDef) || 5) + Math.floor((level - 1) * 1.5) + Number(user?.skillTree?.guard || 0) * 2 + bonus('def')
  }
}

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function defaultUser(jid = '') {
  return {
    schemaVersion: 3,
    jid,
    name: '',
    level: 1,
    exp: 0,
    expNeeded: Number(config?.rpg?.baseExpPerLevel) || 100,
    gold: Number(config?.rpg?.startGold) || 500,
    hp: Number(config?.rpg?.startHp) || 100,
    maxHp: Number(config?.rpg?.startHp) || 100,
    atk: Number(config?.rpg?.startAtk) || 10,
    def: Number(config?.rpg?.startDef) || 5,
    statPoints: 0,
    skillPoints: 0,
    job: 'Novice',
    jobLevel: 1,
    jobBonuses: { atk: 0, def: 0, hp: 0 },
    race: '',
    raceClaimed: false,
    raceBonuses: { atk: 0, def: 0, hp: 0 },
    inventory: [],
    equipment: { weapon: null, armor: null, accessory: null, gems: [] },
    materials: {},
    resources: { wood: 0, ore: 0, fish: 0, herbs: 0, crops: 0, meat: 0 },
    professions: { mining: 1, lumberjack: 1, fishing: 1, foraging: 1, herbalism: 1, farming: 1, blacksmith: 1, alchemy: 1, cooking: 1 },
    professionExp: {},
    farm: { plots: 3, planted: [], harvests: 0 },
    skills: {},
    skillTree: { power: 0, guard: 0, luck: 0, vitality: 0 },
    pets: [],
    activePet: null,
    stable: [],
    activeMount: null,
    partner: null,
    marriedAt: 0,
    guildContribution: 0,
    location: 'Elynn Town',
    towerFloor: 0,
    arenaRating: 1000,
    pvpWins: 0,
    pvpLosses: 0,
    wins: 0,
    losses: 0,
    warn: 0,
    dungeonClears: 0,
    raidClears: 0,
    bossKills: 0,
    questProgress: {},
    completedQuests: [],
    achievements: [],
    storylineChapter: 1,
    luckyCharges: 0,
    lastHunt: 0,
    lastWork: 0,
    lastTrain: 0,
    lastMine: 0,
    lastDaily: 0,
    lastWeekly: 0,
    lastMonthly: 0,
    lastDungeon: 0,
    lastAdventure: 0,
    lastExplore: 0,
    lastRaid: 0,
    lastBossfight: 0,
    lastFishing: 0,
    lastLumberjack: 0,
    lastForaging: 0,
    lastHerbalism: 0,
    lastFarming: 0,
    lastSlaughter: 0,
    lastArena: 0,
    lastTower: 0,
    lastPetAdventure: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

function mergeMissing(target, defaults) {
  let changed = false
  for (const [key, fallback] of Object.entries(defaults)) {
    if (target[key] === undefined || target[key] === null && fallback !== null) {
      target[key] = clone(fallback)
      changed = true
      continue
    }
    if (
      fallback && typeof fallback === 'object' && !Array.isArray(fallback) &&
      target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])
    ) {
      if (mergeMissing(target[key], fallback)) changed = true
    }
  }
  return changed
}

function sanitizeUser(user, jid) {
  let changed = mergeMissing(user, defaultUser(jid))
  if (user.jid !== jid) { user.jid = jid; changed = true }

  const numericFields = ['level','exp','expNeeded','gold','hp','maxHp','atk','def','statPoints','skillPoints','jobLevel','towerFloor','arenaRating','pvpWins','pvpLosses','wins','losses','warn','dungeonClears','raidClears','bossKills','guildContribution','storylineChapter','luckyCharges']
  const defaults = defaultUser(jid)
  for (const key of numericFields) {
    const value = Number(user[key])
    if (!Number.isFinite(value)) { user[key] = defaults[key]; changed = true }
  }
  if (user.level < 1) { user.level = 1; changed = true }
  if (user.expNeeded < 1) { user.expNeeded = Number(config?.rpg?.baseExpPerLevel) || 100; changed = true }
  if (user.maxHp < 1) { user.maxHp = Number(config?.rpg?.startHp) || 100; changed = true }
  if (user.hp < 0 || user.hp > user.maxHp) { user.hp = Math.max(0, Math.min(user.maxHp, user.hp || user.maxHp)); changed = true }
  if (!Array.isArray(user.inventory)) { user.inventory = []; changed = true }
  if (!Array.isArray(user.pets)) { user.pets = []; changed = true }
  if (!Array.isArray(user.stable)) { user.stable = []; changed = true }
  if (!Array.isArray(user.completedQuests)) { user.completedQuests = []; changed = true }
  if (!Array.isArray(user.achievements)) { user.achievements = []; changed = true }
  user.schemaVersion = 3
  return changed
}

function loadDB() {
  if (!existsSync(DB_PATH)) {
    writeFileSync(DB_PATH, '{}')
    return {}
  }
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch (error) {
    console.error('[RPG DB] JSON rusak, memakai database kosong:', error.message)
    return {}
  }
}

function saveDB(data) {
  writeFileSync(TMP_PATH, JSON.stringify(data, null, 2))
  renameSync(TMP_PATH, DB_PATH)
}

export function getUser(jid) {
  const key = String(jid || '').trim()
  if (!key) throw new Error('JID RPG tidak valid')
  const db = loadDB()
  let changed = false
  if (!db[key] || typeof db[key] !== 'object' || Array.isArray(db[key])) {
    db[key] = defaultUser(key)
    changed = true
  } else {
    changed = sanitizeUser(db[key], key)
  }
  if (changed) saveDB(db)
  return db[key]
}

export function updateUser(jid, newData = {}) {
  const key = String(jid || '').trim()
  const db = loadDB()
  const current = db[key] && typeof db[key] === 'object' ? db[key] : defaultUser(key)
  db[key] = { ...current, ...newData, jid: key, updatedAt: Date.now() }
  sanitizeUser(db[key], key)
  saveDB(db)
  return db[key]
}

export function mutateUser(jid, mutator) {
  const user = getUser(jid)
  const draft = clone(user)
  const result = mutator(draft) ?? draft
  return updateUser(jid, result)
}

export function addItem(jid, itemId, qty = 1, metadata = {}) {
  const amount = Math.max(1, Math.floor(Number(qty) || 1))
  const user = getUser(jid)
  const inv = clone(user.inventory || [])
  const existing = inv.find(i => i.id === itemId && JSON.stringify(i.metadata || {}) === JSON.stringify(metadata || {}))
  if (existing) existing.qty = Math.max(0, Number(existing.qty || 0)) + amount
  else inv.push({ id: itemId, qty: amount, ...(Object.keys(metadata || {}).length ? { metadata } : {}) })
  updateUser(jid, { inventory: inv })
  return inv
}

export function removeItem(jid, itemId, qty = 1) {
  const amount = Math.max(1, Math.floor(Number(qty) || 1))
  const user = getUser(jid)
  const inv = clone(user.inventory || [])
  const existing = inv.find(i => i.id === itemId)
  if (!existing || Number(existing.qty || 0) < amount) return false
  existing.qty -= amount
  updateUser(jid, { inventory: inv.filter(i => Number(i.qty || 0) > 0) })
  return true
}

export function getItemQty(jid, itemId) {
  const user = getUser(jid)
  return Number((user.inventory || []).find(i => i.id === itemId)?.qty || 0)
}

export function addResource(jid, resource, amount = 1) {
  const user = getUser(jid)
  const resources = { ...(user.resources || {}) }
  resources[resource] = Math.max(0, Number(resources[resource] || 0) + Number(amount || 0))
  updateUser(jid, { resources })
  return resources[resource]
}

export function spendResource(jid, resource, amount = 1) {
  const user = getUser(jid)
  const resources = { ...(user.resources || {}) }
  const need = Math.max(0, Number(amount || 0))
  if (Number(resources[resource] || 0) < need) return false
  resources[resource] -= need
  updateUser(jid, { resources })
  return true
}

export function addExp(jid, amount) {
  const user = getUser(jid)
  const previousLevel = Math.max(1, Number(user.level) || 1)
  const previousStats = calculateCombatStats(user, previousLevel)
  let exp = Math.max(0, Number(user.exp) + Math.max(0, Number(amount) || 0))
  let level = previousLevel
  let expNeeded = Math.max(1, Number(user.expNeeded) || Number(config?.rpg?.baseExpPerLevel) || 100)
  let levelUps = 0
  const maxLevel = Number(config?.rpg?.maxLevel) || 100

  while (exp >= expNeeded && level < maxLevel) {
    exp -= expNeeded
    level++
    levelUps++
    expNeeded = Math.round((Number(config?.rpg?.baseExpPerLevel) || 100) * Math.pow(1.15, level - 1))
  }

  const stats = calculateCombatStats(user, level)
  const statPointsGained = levelUps * 3
  const skillPointsGained = levelUps
  const updated = updateUser(jid, {
    exp, level, expNeeded,
    ...stats,
    hp: Math.min(stats.maxHp, Number(user.hp || stats.maxHp) + levelUps * 10),
    statPoints: Number(user.statPoints || 0) + statPointsGained,
    skillPoints: Number(user.skillPoints || 0) + skillPointsGained
  })

  const result = { leveled: levelUps > 0, levelUps, previousLevel, newLevel: level, exp, expNeeded, updated }
  if (levelUps > 0 && levelUpNotifier) {
    const event = {
      jid,
      name: updated.name || `Player ${String(jid).split('@')[0]}`,
      previousLevel,
      newLevel: level,
      levelUps,
      exp,
      expNeeded,
      previousStats,
      stats,
      statPointsGained,
      skillPointsGained,
      unlockText: `+${statPointsGained} stat point dan +${skillPointsGained} skill point`
    }
    Promise.resolve(levelUpNotifier(event)).catch(error => {
      console.error('[RPG LEVEL UP NOTIFIER]', error?.message || error)
    })
  }
  return result
}

export function applyLevelPenalty(jid, options = {}) {
  const user = getUser(jid)
  const levels = Math.max(1, Math.floor(Number(options.levels) || 1))
  const expLossRatio = Math.max(0, Math.min(1, Number(options.expLossRatio ?? 0.5)))
  const newLevel = Math.max(1, Number(user.level || 1) - levels)
  const expNeeded = Math.round((Number(config?.rpg?.baseExpPerLevel) || 100) * Math.pow(1.15, newLevel - 1))
  const exp = Math.min(expNeeded - 1, Math.max(0, Math.floor(Number(user.exp || 0) * (1 - expLossRatio))))
  const stats = calculateCombatStats(user, newLevel)
  return updateUser(jid, {
    level: newLevel,
    exp,
    expNeeded,
    ...stats,
    hp: Math.min(Number(user.hp || stats.maxHp), stats.maxHp)
  })
}

export function addGold(jid, amount) {
  const user = getUser(jid)
  const gold = Math.max(0, Number(user.gold || 0) + Number(amount || 0))
  updateUser(jid, { gold })
  return gold
}

export function transferGold(fromJid, toJid, amount) {
  const value = Math.floor(Number(amount) || 0)
  if (value <= 0 || fromJid === toJid) return { ok: false, reason: 'amount' }
  const from = getUser(fromJid)
  if (Number(from.gold || 0) < value) return { ok: false, reason: 'balance' }
  addGold(fromJid, -value)
  addGold(toJid, value)
  return { ok: true, amount: value }
}

export function getAllUsers() {
  const db = loadDB()
  let changed = false
  for (const [jid, user] of Object.entries(db)) {
    if (!user || typeof user !== 'object') { db[jid] = defaultUser(jid); changed = true }
    else if (sanitizeUser(user, jid)) changed = true
  }
  if (changed) saveDB(db)
  return Object.values(db)
}

export function getLeaderboard(limit = 10) {
  return getAllUsers()
    .sort((a, b) => Number(b.level) - Number(a.level) || Number(b.exp) - Number(a.exp) || Number(b.gold) - Number(a.gold))
    .slice(0, Math.max(1, Number(limit) || 10))
}

export { defaultUser }
export default { getUser, updateUser, mutateUser, addExp, addGold, getLeaderboard, getAllUsers, addItem, removeItem, getItemQty, addResource, spendResource, transferGold, defaultUser, setLevelUpNotifier, setUserDisplayName, applyLevelPenalty }
