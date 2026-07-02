//---------------------[ LIB: FAST MATCH ] -----------------------\\

import { createRequire } from 'module'
import { existsSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

let nativeBinding = null
let nativeLoadError = null

const nativeCandidates = [
  path.resolve(__dirname, '../native/elynn_fast/elynn_fast.node'),
  path.resolve(__dirname, '../native/elynn_fast/elynn_fast.linux-x64-gnu.node'),
  path.resolve(__dirname, '../native/elynn_fast/elynn_fast.linux-x64-musl.node'),
  path.resolve(__dirname, '../native/elynn_fast/elynn_fast.linux-arm64-gnu.node'),
  path.resolve(__dirname, '../native/elynn_fast/elynn_fast.linux-arm64-musl.node'),
  path.resolve(__dirname, '../native/elynn_fast/index.js')
]

for (const candidate of nativeCandidates) {
  if (!existsSync(candidate)) continue
  try {
    nativeBinding = require(candidate)
    break
  } catch (error) {
    nativeLoadError = error
  }
}

const supportsPersistentMatcher = typeof nativeBinding?.CommandMatcher === 'function'
const nativeMatcherByCommands = new WeakMap()

export const nativeAcceleration = Object.freeze({
  enabled: Boolean(nativeBinding),
  engine: nativeBinding ? 'napi-rs' : 'javascript',
  mode: supportsPersistentMatcher ? 'persistent-index' : nativeBinding ? 'one-shot' : 'fallback',
  error: nativeBinding ? null : nativeLoadError?.message || null
})

function levenshteinDistanceFast(a, b, stopAfter = Infinity) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  if (a.length > b.length) [a, b] = [b, a]
  if (b.length - a.length > stopAfter) return stopAfter + 1

  const previous = new Uint16Array(a.length + 1)
  const current = new Uint16Array(a.length + 1)
  for (let j = 0; j <= a.length; j++) previous[j] = j

  for (let i = 1; i <= b.length; i++) {
    current[0] = i
    let rowMin = current[0]
    const bCode = b.charCodeAt(i - 1)

    for (let j = 1; j <= a.length; j++) {
      const cost = a.charCodeAt(j - 1) === bCode ? 0 : 1
      const value = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost
      )
      current[j] = value
      if (value < rowMin) rowMin = value
    }

    if (rowMin > stopAfter) return stopAfter + 1
    previous.set(current)
  }

  return previous[a.length]
}

function closestCommandJs(input, commands) {
  const normalizedInput = String(input || '').trim().toLowerCase()
  if (!normalizedInput) return null

  let best = null
  let bestDistance = Infinity

  for (const rawCommand of commands) {
    const command = String(rawCommand || '').trim().toLowerCase()
    if (!command || command === normalizedInput) continue

    const lengthGap = Math.abs(command.length - normalizedInput.length)
    if (lengthGap >= bestDistance) continue

    const distance = levenshteinDistanceFast(normalizedInput, command, bestDistance - 1)
    if (distance < bestDistance) {
      bestDistance = distance
      best = command
      if (bestDistance === 1) break
    }
  }

  if (!best) return null
  const maxAllowed = Math.max(2, Math.floor(best.length / 2))
  return bestDistance <= maxAllowed ? best : null
}

function getPersistentNativeMatcher(commandList) {
  if (!supportsPersistentMatcher || !Array.isArray(commandList)) return null

  let matcher = nativeMatcherByCommands.get(commandList)
  if (matcher) return matcher

  matcher = new nativeBinding.CommandMatcher(commandList.map(String))
  nativeMatcherByCommands.set(commandList, matcher)
  return matcher
}

export function findClosestFast(input, commands) {
  // Pertahankan identity array supaya CommandMatcher Rust hanya dibuat sekali
  // untuk setiap command index, bukan mengirim ratusan string pada setiap typo.
  const commandList = Array.isArray(commands) ? commands : [...commands]

  if (nativeBinding) {
    try {
      const matcher = getPersistentNativeMatcher(commandList)
      if (matcher && typeof matcher.closest === 'function') {
        return matcher.closest(String(input || '')) || null
      }

      const nativeFn = nativeBinding.closestCommand || nativeBinding.closest_command
      if (typeof nativeFn === 'function') {
        return nativeFn(String(input || ''), commandList.map(String)) || null
      }
    } catch {
      // Native addon opsional. Error runtime tidak boleh mematikan bot.
    }
  }

  return closestCommandJs(input, commandList)
}
