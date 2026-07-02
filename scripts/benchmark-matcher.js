#!/usr/bin/env node
//---------------------[ SCRIPTS: BENCHMARK MATCHER ] -----------------------\\

import { performance } from 'node:perf_hooks'
import { findClosestFast, nativeAcceleration } from '../lib/fast-match.js'

const commands = Array.from({ length: 750 }, (_, index) => `command${index}`)
commands.push('allmenu', 'mainmenu')

// Warm-up juga membuat persistent CommandMatcher ketika NAPI-RS tersedia.
for (let index = 0; index < 500; index++) findClosestFast('allmini', commands)

const iterations = 20_000
const startedAt = performance.now()
let result = null
for (let index = 0; index < iterations; index++) {
  result = findClosestFast('allmini', commands)
}
const duration = performance.now() - startedAt

console.log(`Engine     : ${nativeAcceleration.engine.toUpperCase()} (${nativeAcceleration.mode})`)
console.log(`Result     : ${result}`)
console.log(`Commands   : ${commands.length}`)
console.log(`Iterations : ${iterations}`)
console.log(`Average    : ${(duration / iterations).toFixed(6)} ms`)
