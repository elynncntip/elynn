//---------------------[ LIB: GAME ] -----------------------\\

export const gameState = new Map()

const API = 'https://api.siputzx.my.id/api/games'

export const GAME_REWARDS = {
  default: { exp: 10, gold: 50 },
  tebakkata: { exp: 15, gold: 75 },
  tebakkalimat: { exp: 12, gold: 60 },
  tebakjkt: { exp: 20, gold: 100 },
  tebaklogo: { exp: 20, gold: 100 },
  tebakbendera: { exp: 20, gold: 100 },
  tebakkartun: { exp: 15, gold: 75 },
  tebakgame: { exp: 20, gold: 100 },
  tebakgambar: { exp: 15, gold: 75 },
  tebakwarna: { exp: 15, gold: 75 },
  tebaklagu: { exp: 25, gold: 120 },
  tebaklirik: { exp: 15, gold: 75 },
  tebakkimia: { exp: 20, gold: 100 },
  siapakahaku: { exp: 12, gold: 60 },
  asahotak: { exp: 18, gold: 90 },
  tekateki: { exp: 10, gold: 50 },
  tebaktebakan: { exp: 10, gold: 50 },
  lengkapikalimat: { exp: 12, gold: 60 },
  caklontong: { exp: 10, gold: 50 },
  susunkata: { exp: 15, gold: 75 },
  tebakkata_full: { exp: 20, gold: 100 },
  surah: { exp: 20, gold: 100 },
  karakter_freefire: { exp: 15, gold: 75 },
  maths: { exp: 25, gold: 120 },
  'cc-sd': { exp: 30, gold: 150 },
  family100: { exp: 8, gold: 40 },
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function rollReward(type) {
  const base = GAME_REWARDS[type] || GAME_REWARDS.default
  const spread = 0.35
  const exp = randomInt(Math.round(base.exp * (1 - spread)), Math.round(base.exp * (1 + spread)))
  const gold = randomInt(Math.round(base.gold * (1 - spread)), Math.round(base.gold * (1 + spread)))
  return { exp: Math.max(1, exp), gold: Math.max(1, gold) }
}

export async function reactSafe(sock, jid, key, emoji) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await sock.sendMessage(jid, { react: { text: emoji, key } })
      return true
    } catch (e) {
      if (attempt === 0) await new Promise(r => setTimeout(r, 350))
    }
  }
  return false
}

export const BULLY_LINES = [
  (n) => `yah goblog masih salah terus, sekolah dulu sana pea😂 @${n}`,
  (n) => `bestie masa 3x masih salah? otak lo dimana?💀 @${n}`,
  (n) => `wadaw 3x salah... emang loe sekelas ama tiang listrik? 😭 @${n}`,
  (n) => `bro 3x masih ga bener, coba tanya rumput yang bergoyang🤣 @${n}`,
  (n) => `hari ini loe bucin sama kesalahan ya? 3x padahal😂 @${n}`,
  (n) => `udah 3x bang, jawaban lo kayak sinyal di gunung naik turun mulu ga bener🗿 @${n}`,
  (n) => `3 kali salah, lo ngetik sambil merem ya @${n}? 💀`,
  (n) => `gg, otak lo lagi maintenance kayaknya @${n} 🔧😂`,
]

export function getBullyLine(number) {
  const fn = BULLY_LINES[Math.floor(Math.random() * BULLY_LINES.length)]
  return fn(number)
}

export async function fetchGame(type, params = {}) {
  const qs = new URLSearchParams(params).toString()
  const url = `${API}/${type}${qs ? '?' + qs : ''}`
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  const json = await res.json()
  if (!json.status) throw new Error('API gagal')
  return json.data
}

export function hasActiveGame(jid) {
  return gameState.has(jid)
}

export function getActiveGame(jid) {
  return gameState.get(jid)
}

export function clearGame(jid) {
  const g = gameState.get(jid)
  if (g) {
    if (g.timer) clearTimeout(g.timer)
    if (g.clueTimer) clearTimeout(g.clueTimer)
    if (g.pollTimer) clearTimeout(g.pollTimer)
    gameState.delete(jid)
  }
}

export function normalizeAnswer(s) {
  return String(s || '').toLowerCase().trim()
    .replace(/[.,!?'"]/g, '')
    .replace(/\s+/g, ' ')
}

export function isCorrect(userAns, correctAns) {
  const u = normalizeAnswer(userAns)
  const c = normalizeAnswer(correctAns)
  if (u === c) return true
  if (c.length > 6 && (u.includes(c) || c.includes(u))) return true
  return false
}


export default { gameState, fetchGame, hasActiveGame, getActiveGame, clearGame, isCorrect, GAME_REWARDS, rollReward, reactSafe, getBullyLine }
