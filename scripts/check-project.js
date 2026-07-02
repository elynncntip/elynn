#!/usr/bin/env node
//---------------------[ SCRIPTS: CHECK PROJECT ] -----------------------\\

import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync
} from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ignoredDirectories = new Set([
  '.elynn-native',
  '.git',
  'node_modules',
  'target'
])

function collectSourceFiles(directory, extensions) {
  const files = []

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue

    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...collectSourceFiles(fullPath, extensions))
    else if (entry.isFile() && extensions.some(extension => fullPath.endsWith(extension))) files.push(fullPath)
  }

  return files.sort()
}

function fail(message) {
  console.error(`[CHECK] ${message}`)
  process.exitCode = 1
}

function resolveRelativeImport(sourceFile, specifier) {
  const base = path.resolve(path.dirname(sourceFile), specifier)
  const candidates = [
    base,
    `${base}.js`,
    `${base}.ts`,
    path.join(base, 'index.js'),
    path.join(base, 'index.ts')
  ]
  return candidates.find(candidate => existsSync(candidate)) || null
}

const forbiddenConfigFiles = readdirSync(ROOT)
  .filter(name => name === '.env' || name.startsWith('.env.'))

if (forbiddenConfigFiles.length) {
  fail(`File konfigurasi .env tidak diizinkan: ${forbiddenConfigFiles.join(', ')}`)
}

const sourceFiles = collectSourceFiles(ROOT, ['.js', '.ts'])
const jsFiles = sourceFiles.filter(file => file.endsWith('.js'))
const tsFiles = sourceFiles.filter(file => file.endsWith('.ts') && !file.endsWith('.d.ts'))

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], {
    cwd: ROOT,
    encoding: 'utf8'
  })

  if (result.status !== 0) {
    fail(`Syntax error pada ${path.relative(ROOT, file)}\n${result.stderr || result.stdout}`)
  }
}

// Parse seluruh plugin TypeScript dengan esbuild. Audit ini sengaja mencakup
// semua folder plugin agar syntax error tidak lolos hanya karena file belum
// tercantum di include tsconfig.json.
try {
  const { transformSync } = await import('esbuild')
  for (const file of tsFiles) {
    try {
      transformSync(readFileSync(file, 'utf8'), {
        loader: 'ts',
        format: 'esm',
        target: 'es2022',
        sourcefile: path.relative(ROOT, file)
      })
    } catch (error) {
      fail(`Syntax TypeScript error pada ${path.relative(ROOT, file)}\n${error?.message || error}`)
    }
  }
} catch (error) {
  fail(`Esbuild tidak tersedia untuk audit TypeScript: ${error?.message || error}`)
}

// Audit seluruh relative import agar typo seperti settings/settings/settings.js
// langsung tertangkap sebelum project di-upload ke panel.
const importPattern = /(?:from\s*|import\s*\(|require\s*\()\s*['"]([^'"]+)['"]/g
for (const file of sourceFiles) {
  const source = readFileSync(file, 'utf8')
  let match
  while ((match = importPattern.exec(source))) {
    const specifier = match[1]
    if (!specifier.startsWith('.')) continue
    if (specifier.includes('settings/settings/settings')) {
      fail(`Path settings ganda ditemukan: ${path.relative(ROOT, file)} -> ${specifier}`)
    }
    if (!resolveRelativeImport(file, specifier)) {
      fail(`Import tidak ditemukan: ${path.relative(ROOT, file)} -> ${specifier}`)
    }
  }

}

const settingsDirectory = path.join(ROOT, 'settings')
const expectedSettingsFiles = [
  'settings.js',
  'settings-api.js',
  'settings-harga.js',
  'settings-rpg.js'
]

if (!existsSync(settingsDirectory) || !statSync(settingsDirectory).isDirectory()) {
  fail('Folder settings tidak ditemukan')
} else {
  const actualSettingsFiles = readdirSync(settingsDirectory)
    .filter(name => name.endsWith('.js'))
    .sort()
  const expectedSorted = [...expectedSettingsFiles].sort()

  if (JSON.stringify(actualSettingsFiles) !== JSON.stringify(expectedSorted)) {
    fail(`Folder settings wajib berisi tepat 4 file: ${expectedSorted.join(', ')}`)
  }
}

const legacyConfigPaths = [
  path.join(ROOT, 'settings.js'),
  path.join(ROOT, 'src', 'rpgsetting.js'),
  path.join(ROOT, 'src', 'hargapanel.js')
]
for (const legacyPath of legacyConfigPaths) {
  if (existsSync(legacyPath)) fail(`File konfigurasi lama masih ada: ${path.relative(ROOT, legacyPath)}`)
}

const mainSettingsPath = path.join(settingsDirectory, 'settings.js')
if (existsSync(mainSettingsPath)) {
  const mainSettingsSource = readFileSync(mainSettingsPath, 'utf8')
  for (const key of ['botNumber', 'ownerNumber', 'native', 'performance']) {
    if (!mainSettingsSource.includes(key)) fail(`Konfigurasi ${key} tidak ditemukan di settings/settings.js`)
  }
}


function parsePluginMetadata(file) {
  const source = readFileSync(file, 'utf8')
  const commandMatches = [...source.matchAll(/\bcommand\s*:\s*['"]([^'"]+)['"]/g)]
  const categoryMatch = source.match(/\bcategory\s*:\s*['"]([^'"]+)['"]/) 
  const aliasesMatch = source.match(/\baliases\s*:\s*\[([^\]]*)\]/s)
  const aliases = aliasesMatch
    ? [...aliasesMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map(match => match[1].trim().toLowerCase())
    : []
  return {
    source,
    commandMatches,
    command: commandMatches[0]?.[1]?.trim().toLowerCase() || '',
    category: categoryMatch?.[1]?.trim().toLowerCase() || '',
    aliases
  }
}

const pluginFiles = tsFiles.filter(file => file.includes(`${path.sep}plugins${path.sep}`))

const menuCatalogPath = path.join(ROOT, 'lib', 'menuCatalog.js')
if (existsSync(menuCatalogPath)) {
  const menuCatalogSource = readFileSync(menuCatalogPath, 'utf8')
  if (menuCatalogSource.includes("join(' / ')") || menuCatalogSource.includes('join(" / ")')) {
    fail('Format menu tidak boleh menggabungkan command/alias dengan tanda slash; wajib satu command per baris')
  }
}


// Audit deduplikasi semantik menu: alias dengan hasil sama hanya menampilkan
// satu command, sedangkan mode yang benar-benar berbeda tetap ditampilkan.
if (existsSync(menuCatalogPath)) {
  const { buildCategoryMenu, scanCaseCommandGroups, selectSemanticPluginCommands, clearCaseMenuCache } = await import('../lib/menuCatalog.js')
  clearCaseMenuCache()
  const caseGroups = scanCaseCommandGroups(path.join(ROOT, 'elynn.js'))
  const findCaseGroup = command => caseGroups.find(group => group.commands.includes(command))

  const playGroup = findCaseGroup('play')
  if (JSON.stringify(playGroup?.menuCommands) !== JSON.stringify(['play'])) {
    fail('Menu semantik gagal: play/playaudio wajib tampil sebagai satu fitur (.play)')
  }

  const flamingGroup = findCaseGroup('flaming1')
  if (!flamingGroup || flamingGroup.menuCommands.length !== 6) {
    fail('Menu semantik gagal: flaming1-flaming6 wajib tetap tampil semua karena output berbeda')
  }

  const ephotoGroup = findCaseGroup('1917style')
  if (!ephotoGroup || ephotoGroup.menuCommands.length !== ephotoGroup.commands.length) {
    fail('Menu semantik gagal: seluruh mode ephoto wajib tetap tampil karena endpoint mengikuti command')
  }

  const cecanGroup = findCaseGroup('cecanvietnam')
  if (JSON.stringify(cecanGroup?.menuCommands) !== JSON.stringify(['cecanvietnam'])) {
    fail('Menu semantik gagal: alias cecan-vietnam tidak boleh diduplikasi di menu')
  }

  const idgcMenu = selectSemanticPluginCommands({
    command: 'cekidgc',
    aliases: ['idgc', 'cekgcid'],
    menuCommand: 'idgc',
    filePath: path.join(ROOT, 'plugins', 'tools', 'cekidgc.ts')
  })
  if (JSON.stringify(idgcMenu) !== JSON.stringify(['idgc'])) {
    fail('Menu semantik gagal: fitur cek ID grup wajib tampil sebagai .idgc saja')
  }



  for (const [category, expectedCommands] of Object.entries({
    premium: ['addprem', 'delprem', 'listprem'],
    vps: ['createvps', 'delvps', 'downgradevps', 'listvps', 'subdo', 'delsubdo', 'listsubdo']
  })) {
    const entries = pluginFiles
      .map(file => ({ file, ...parsePluginMetadata(file) }))
      .filter(item => item.category === category && item.command)
      .map(item => ({
        command: item.command,
        aliases: item.aliases,
        menuCommand: item.command,
        menuVariants: [],
        filePath: item.file
      }))
    const actual = entries.map(item => item.command).sort()
    const expected = [...expectedCommands].sort()
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      fail(`Kategori ${category} tidak lengkap. Ditemukan: ${actual.join(', ') || '(kosong)'}`)
    }
    const menu = buildCategoryMenu({
      prefix: '.',
      category,
      sourcePath: path.join(ROOT, 'elynn.js'),
      pluginEntries: entries
    })
    if (menu.includes('belum ada fitur')) fail(`Menu ${category} masih menampilkan \`belum ada fitur\``)
    for (const command of expectedCommands) {
      if (!menu.includes(`.${command}`)) fail(`Menu ${category} tidak memuat .${command}`)
    }
  }


  const hdMenu = selectSemanticPluginCommands({
    command: 'hd',
    aliases: ['hdv2', 'hdv3'],
    filePath: path.join(ROOT, 'plugins', 'tools', 'upscale.ts')
  })
  if (JSON.stringify(hdMenu) !== JSON.stringify(['hd', 'hdv2', 'hdv3'])) {
    fail('Menu semantik gagal: hd/hdv2/hdv3 wajib tampil semua karena mesin output berbeda')
  }
}


const allowedStickerReactListener = path.join(
  ROOT,
  'plugins',
  'group',
  'autoreactstc.ts'
)

for (const file of sourceFiles.filter(file => file.includes(`${path.sep}plugins${path.sep}`))) {
  const source = readFileSync(file, 'utf8')
  const isStickerListener = /onAllMessages\s*:\s*true/.test(source) && /stickerMessage/.test(source)
  const sendsReaction = /react\s*:\s*\{/.test(source)

  if (
    isStickerListener &&
    sendsReaction &&
    path.resolve(file) !== path.resolve(allowedStickerReactListener)
  ) {
    fail(`Listener react sticker ganda ditemukan: ${path.relative(ROOT, file)}`)
  }
}



const triggerOwners = new Map()
for (const file of pluginFiles) {
  const meta = parsePluginMetadata(file)
  if (!meta.command) continue
  for (const trigger of [meta.command, ...meta.aliases]) {
    if (!triggerOwners.has(trigger)) triggerOwners.set(trigger, [])
    triggerOwners.get(trigger).push(file)
  }
}
for (const [trigger, owners] of triggerOwners) {
  const uniqueOwners = [...new Set(owners.map(file => path.resolve(file)))]
  if (uniqueOwners.length > 1) {
    fail(`Command/alias bentrok \`${trigger}\`: ${uniqueOwners.map(file => path.relative(ROOT, file)).join(', ')}`)
  }
}

const convertedOneCommandFiles = [
  'plugins/ai/gemma.ts',
  'plugins/ai/resetgemma.ts',
  'plugins/ai/resetsurfsense.ts',
  'plugins/ai/surfsense.ts',
  'plugins/anime/cosplay.ts',
  'plugins/bizstore/cektopup.ts',
  'plugins/bizstore/pulsaindosat.ts',
  'plugins/bizstore/pulsatri.ts',
  'plugins/bizstore/pulsatsel.ts',
  'plugins/bizstore/pulsaxl.ts',
  'plugins/bizstore/topupdana.ts',
  'plugins/bizstore/topupgopay.ts',
  'plugins/bizstore/topupovo.ts',
  'plugins/download/play2.ts',
  'plugins/download/play3.ts',
  'plugins/download/spotify2.ts',
  'plugins/fun/memepresiden.ts',
  'plugins/maker/afinitasml.ts',
  'plugins/maker/fakech.ts',
  'plugins/maker/fakeffduo.ts',
  'plugins/maker/jmk48.ts',
  'plugins/maker/mpls.ts',
  'plugins/maker/pixeldialog.ts',
  'plugins/search/donghua.ts',
  'plugins/search/donghuadetail.ts',
  'plugins/search/donghuaepisode.ts',
  'plugins/search/donghuaongoing.ts',
  'plugins/search/dramabox.ts',
  'plugins/stalk/stalkchess.ts',
  'plugins/sticker/bratchika.ts',
  'plugins/sticker/bratruromiya.ts',
  'plugins/tools/dezzify.ts',
  'plugins/tools/picsart.ts',
  'plugins/tools/upload.ts',
  'plugins/utilitas/weather.ts'
]
for (const relativeFile of convertedOneCommandFiles) {
  const file = path.join(ROOT, relativeFile)
  if (!existsSync(file)) {
    fail(`Plugin hasil konversi tidak ditemukan: ${relativeFile}`)
    continue
  }
  const meta = parsePluginMetadata(file)
  if (meta.commandMatches.length !== 1) fail(`${relativeFile} wajib memiliki tepat satu command`)
  if (meta.aliases.length > 2) fail(`${relativeFile} memiliki ${meta.aliases.length} alias; maksimal dua`)
  if (meta.command && path.basename(file, '.ts').toLowerCase() !== meta.command) {
    fail(`${relativeFile}: nama file wajib sama dengan command \`${meta.command}\``)
  }
  if (/export\s+default\s*\[/.test(meta.source)) fail(`${relativeFile} tidak boleh mengekspor array plugin`)
  if (/(?:randomFeatureUtils|mediaDownload|shared\.js|_shared\.ts)/i.test(meta.source)) {
    fail(`${relativeFile} masih bergantung pada helper shared fitur baru`)
  }
}

const apiSettingsPath = path.join(ROOT, 'settings', 'settings-api.js')
if (existsSync(apiSettingsPath)) {
  const apiSettingsModule = await import(`${pathToFileURL(apiSettingsPath).href}?check=${Date.now()}`)
  const apiSettings = apiSettingsModule.default || apiSettingsModule.apiSettings || {}
  const requiredApiShape = {
    autoAi: ['apiKey', 'apiBase', 'model', 'systemPrompt', 'timeoutMs', 'fallbackUrl'],
    surfsense: ['apiBase', 'model', 'timeoutMs'],
    neoxr: ['apiKey', 'apiBase', 'minimumAmount'],
    firefly: ['apiKey', 'apiBase', 'timeoutMs'],
    cuki: ['apiKey', 'apiBase'],
    ikyy: ['apiBase'],
    openWeather: ['apiKey', 'apiBase'],
    jagoanProject: ['bearerToken', 'apiBase'],
    moonDrowend: ['apiKey', 'apiBase'],
    imgBB: ['apiKey', 'apiBase'],
    instantCoder: ['apiBase', 'defaultModel'],
    randomFeatures: ['dramaboxBase', 'donghuaBase'],
    nexray: ['apiBase'],
    digitalOcean: ['token', 'apiBase', 'sshKeyIds'],
    panel: ['url', 'api_key_app', 'location_id', 'egg_id']
  }
  for (const [section, keys] of Object.entries(requiredApiShape)) {
    if (!apiSettings?.[section] || typeof apiSettings[section] !== 'object') {
      fail(`Bagian API canonical \`${section}\` tidak ditemukan di settings/settings-api.js`)
      continue
    }
    for (const key of keys) {
      if (!Object.prototype.hasOwnProperty.call(apiSettings[section], key)) {
        fail(`Konfigurasi \`${section}.${key}\` tidak ditemukan di settings/settings-api.js`)
      }
    }
  }
  for (const forbidden of ['xai', 'grok']) {
    if (Object.prototype.hasOwnProperty.call(apiSettings, forbidden)) fail(`Konfigurasi AI lama \`${forbidden}\` masih aktif`)
  }
}

for (const file of sourceFiles) {
  if (path.resolve(file) === path.resolve(apiSettingsPath)) continue
  const source = readFileSync(file, 'utf8')
  if (/\b(?:ctx\.)?config\??\.(?:APIkey|apikey)\b/.test(source)) {
    fail(`Nama konfigurasi API lama ditemukan di ${path.relative(ROOT, file)}; gunakan section canonical settings-api.js`)
  }
  const hardcodedKey = source.match(/\b(?:apiKey|apikey|bearerToken)\s*[:=]\s*['"]([^'"\n]{4,})['"]/i)
  if (hardcodedKey) {
    fail(`API key/token literal ditemukan di luar settings/settings-api.js: ${path.relative(ROOT, file)}`)
  }
}


const assetsDirectory = path.join(ROOT, 'database', 'assets')
if (!existsSync(assetsDirectory) || !statSync(assetsDirectory).isDirectory()) {
  fail('Folder database/assets tidak ditemukan')
}

const requiredAssets = [
  'elynn-allmenu.jpg',
  'elynn-allmenu-thumb.jpg',
  'welcome-background.jpg'
]
for (const asset of requiredAssets) {
  if (!existsSync(path.join(assetsDirectory, asset))) fail(`Asset wajib tidak ditemukan: database/assets/${asset}`)
}

if (!process.exitCode) {
  console.log(`[CHECK] OK — ${jsFiles.length} JavaScript dan ${tsFiles.length} TypeScript valid, ${sourceFiles.length} source file lolos audit import, konfigurasi terstruktur di folder settings/.`)
}
