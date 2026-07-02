#!/usr/bin/env node
//---------------------[ SCRIPTS: NATIVE STATUS ] -----------------------\\

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import config from '../settings/settings.js'

const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const nativeDir = path.join(root, 'native', 'elynn_fast')
const runtimePath = String(config.native?.runtimePath || './.elynn-native')
const stateFile = path.join(path.resolve(root, runtimePath), 'build-state.json')
const files = existsSync(nativeDir)
  ? readdirSync(nativeDir).filter(name => name.endsWith('.node'))
  : []

let active = null
let error = null
for (const name of files) {
  try {
    const binding = require(path.join(nativeDir, name))
    if (typeof binding?.CommandMatcher === 'function' || typeof binding?.closestCommand === 'function' || typeof binding?.closest_command === 'function') {
      active = name
      break
    }
  } catch (cause) {
    error = cause
  }
}

let state = null
try { state = JSON.parse(readFileSync(stateFile, 'utf8')) } catch {}

console.log(`Engine  : ${active ? 'NAPI-RS' : 'JAVASCRIPT'}`)
console.log(`Binary  : ${active || '-'}`)
console.log(`Platform: ${process.platform}/${process.arch}`)
console.log(`Node    : ${process.version} (N-API ${process.versions.napi || '-'})`)
console.log(`Built   : ${state?.builtAt || '-'}`)
if (!active && error) console.log(`Error   : ${error.message}`)
