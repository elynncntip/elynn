//---------------------[ LIB: MENU CATALOG ] -----------------------\\

import { readFileSync } from 'node:fs'

export const MENU_CATEGORY_TITLES = Object.freeze({
  "main": "𝗠𝗔𝗜𝗡 𝗠𝗘𝗡𝗨",
  "rpg": "𝗥𝗣𝗚 𝗠𝗘𝗡𝗨",
  "group": "𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨",
  "primbon": "𝗣𝗥𝗜𝗠𝗕𝗢𝗡 𝗠𝗘𝗡𝗨",
  "menfess": "𝗠𝗘𝗡𝗙𝗘𝗦𝗦 𝗠𝗘𝗡𝗨",
  "ai": "𝗔𝗜 𝗠𝗘𝗡𝗨",
  "bot": "🤖 𝗕𝗢𝗧 𝗠𝗘𝗡𝗨",
  "downloader": "𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗𝗘𝗥 𝗠𝗘𝗡𝗨",
  "maker": "𝗠𝗔𝗞𝗘𝗥 𝗠𝗘𝗡𝗨",
  "cecan": "𝗖𝗘𝗖𝗔𝗡 𝗠𝗘𝗡𝗨",
  "ephoto": "𝗘𝗣𝗛𝗢𝗧𝗢 𝗠𝗘𝗡𝗨",
  "sticker": "𝗦𝗧𝗜𝗖𝗞𝗘𝗥 𝗠𝗘𝗡𝗨",
  "canvas": "𝗖𝗔𝗡𝗩𝗔𝗦 𝗠𝗘𝗡𝗨",
  "anime": "𝗔𝗡𝗜𝗠𝗘 𝗠𝗘𝗡𝗨",
  "tools": "𝗧𝗢𝗢𝗟𝗦 𝗠𝗘𝗡𝗨",
  "utilitas": "𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦 𝗠𝗘𝗡𝗨",
  "search": "𝗦𝗘𝗔𝗥𝗖𝗛 𝗠𝗘𝗡𝗨",
  "stalk": "𝗦𝗧𝗔𝗟𝗞 𝗠𝗘𝗡𝗨",
  "nsfw": "𝗡𝗦𝗙𝗪 𝗠𝗘𝗡𝗨",
  "fun": "𝗙𝗨𝗡 𝗠𝗘𝗡𝗨",
  "game": "𝗚𝗔𝗠𝗘 𝗠𝗘𝗡𝗨",
  "panel": "𝗣𝗔𝗡𝗘𝗟 𝗠𝗘𝗡𝗨",
  "deploy": "𝗗𝗘𝗣𝗟𝗢𝗬 𝗠𝗘𝗡𝗨",
  "premium": "𝗣𝗥𝗘𝗠𝗜𝗨𝗠",
  "vps": "𝗩𝗣𝗦",
  "bizstore": "𝗧𝗢𝗞𝗢 𝗗𝗜𝗚𝗜𝗧𝗔𝗟",
  "jpm": "𝗝𝗣𝗠 𝗠𝗘𝗡𝗨",
  "push": "𝗣𝗨𝗦𝗛𝗞𝗢𝗡𝗧𝗔𝗞 𝗠𝗘𝗡𝗨",
  "bug": "🐞 𝗕𝗨𝗚 𝗠𝗘𝗡𝗨",
  "owner": "𝗢𝗪𝗡𝗘𝗥 𝗠𝗘𝗡𝗨",
  "lainnya": "𝗟𝗔𝗜𝗡𝗡𝗬𝗔"
})

const COMMAND_CATEGORY = Object.freeze({
  "ping": "main",
  "dipastebin": "tools",
  "pastebinid": "tools",
  "tiktoksearch": "search",
  "ttsearch": "search",
  "tiktokslide": "downloader",
  "ttslide": "downloader",
  "tiktokslideshow": "downloader",
  "steamstalk": "stalk",
  "stalksteam": "stalk",
  "stickerly": "sticker",
  "stickerlypack": "sticker",
  "emojimix": "sticker",
  "emojikitchen": "sticker",
  "ppcouple": "cecan",
  "couplepp": "cecan",
  "wikipedia": "search",
  "wiki": "search",
  "runtime": "owner",
  "totalfitur": "main",
  "ttf": "main",
  "menu": "main",
  "bugmenu": "bug",
  "elynn-blank": "bug",
  "elynn-beta": "bug",
  "elynn-combo": "bug",
  "elynn-freeze": "bug",
  "elynn-fc": "bug",
  "antilink": "group",
  "antilinkon": "group",
  "antilinkoff": "group",
  "antiporno": "group",
  "antinsfw": "group",
  "antipornoon": "group",
  "antipornooff": "group",
  "vote": "group",
  "poll": "group",
  "polling": "group",
  "kickall": "group",
  "group": "group",
  "grup": "group",
  "allmenu": "main",
  "mainmenu": "main",
  "rpgmenu": "rpg",
  "groupmenu": "group",
  "primbonmenu": "primbon",
  "menfessmenu": "menfess",
  "aimenu": "ai",
  "botmenu": "bot",
  "downloadermenu": "downloader",
  "searchmenu": "search",
  "stalkmenu": "stalk",
  "nsfwmenu": "nsfw",
  "nekopoi": "nsfw",
  "makermenu": "maker",
  "cecanmenu": "cecan",
  "ephotomenu": "ephoto",
  "stickermenu": "sticker",
  "canvasmenu": "canvas",
  "toolsmenu": "tools",
  "utilitasmenu": "utilitas",
  "funmenu": "fun",
  "gamemenu": "game",
  "animemenu": "anime",
  "ownermenu": "owner",
  "panelmenu": "panel",
  "deploymenu": "deploy",
  "premiummenu": "premium",
  "vpsmenu": "vps",
  "tokomenu": "bizstore",
  "bizstoremenu": "bizstore",
  "daftar": "main",
  "profile": "rpg",
  "profil": "rpg",
  "hunt": "rpg",
  "berburu": "rpg",
  "work": "rpg",
  "kerja": "rpg",
  "daily": "rpg",
  "claim": "rpg",
  "store": "rpg",
  "toko": "rpg",
  "buy": "rpg",
  "beli": "rpg",
  "inventory": "rpg",
  "inv": "rpg",
  "use": "rpg",
  "pakai": "rpg",
  "dungeons": "rpg",
  "dungeonlist": "rpg",
  "dungeon": "rpg",
  "leaderboard": "rpg",
  "lb": "rpg",
  "kick": "group",
  "add": "group",
  "promote": "group",
  "demote": "group",
  "hidetag": "group",
  "linkgroup": "group",
  "flux": "ai",
  "magicimage": "maker",
  "magic": "maker",
  "caribug": "bug",
  "malmanga": "search",
  "manganime": "search",
  "an1": "search",
  "apksrh": "search",
  "berita": "tools",
  "antara": "tools",
  "cnbc": "tools",
  "cnn": "tools",
  "kompas": "tools",
  "merdeka": "tools",
  "suara": "tools",
  "tribun": "tools",
  "bypass": "tools",
  "bypasslink": "tools",
  "welcome": "group",
  "carbon": "canvas",
  "discordcall": "maker",
  "fakedana": "maker",
  "npm": "search",
  "npmcheck": "search",
  "aio": "downloader",
  "download": "downloader",
  "douyin": "downloader",
  "douyindl": "downloader",
  "ytmp3": "downloader",
  "ytmp3dl": "downloader",
  "ytdl": "downloader",
  "threads": "downloader",
  "threadsdl": "downloader",
  "videy": "downloader",
  "ttmusic": "downloader",
  "tiktokmusic": "downloader",
  "yts": "search",
  "ytsearch": "search",
  "x": "downloader",
  "twitter": "downloader",
  "fakegroup": "maker",
  "fakeovo": "maker",
  "qc": "maker",
  "nulis": "maker",
  "fakestory": "maker",
  "fakelobyff": "maker",
  "fakelobyml": "maker",
  "fakebank-jago": "maker",
  "fakejago": "maker",
  "fakethreads": "maker",
  "pap": "cecan",
  "cecanvietnam": "cecan",
  "cecan-vietnam": "cecan",
  "cecanthailand": "cecan",
  "cecan-thailand": "cecan",
  "cecankorea": "cecan",
  "cecan-korea": "cecan",
  "cecanjapan": "cecan",
  "cecan-japan": "cecan",
  "cecanindonesia": "cecan",
  "cecan-indonesia": "cecan",
  "cecanchina": "cecan",
  "cecan-china": "cecan",
  "ba": "cecan",
  "blurface": "cecan",
  "iqcgroup": "maker",
  "iqc-group": "maker",
  "dogecheems": "canvas",
  "jarvis": "canvas",
  "majulu": "canvas",
  "pelajaran": "canvas",
  "pilihan": "canvas",
  "squidwindow": "canvas",
  "twobuttons": "canvas",
  "iqcimage": "maker",
  "iqc-image": "maker",
  "roasting": "maker",
  "thejansen": "maker",
  "fbcomment": "maker",
  "fbcommand": "maker",
  "bmkg": "utilitas",
  "infogempa": "utilitas",
  "gempa": "utilitas",
  "cuaca": "utilitas",
  "infocuaca": "utilitas",
  "jadwaltv": "utilitas",
  "tv": "utilitas",
  "flaming1": "ephoto",
  "flaming2": "ephoto",
  "flaming3": "ephoto",
  "flaming4": "ephoto",
  "flaming5": "ephoto",
  "flaming6": "ephoto",
  "iqc": "maker",
  "iqc-chat": "maker",
  "fakecall": "maker",
  "terabox": "downloader",
  "bing": "search",
  "bingimg": "search",
  "image": "search",
  "img": "search",
  "compressimg": "utilitas",
  "removebg": "maker",
  "toblocky": "maker",
  "tagall": "group",
  "everyone": "group",
  "setname": "group",
  "setnamegrup": "group",
  "setdesc": "group",
  "setdeskripsi": "group",
  "revoke": "group",
  "resetlink": "group",
  "setppgrup": "group",
  "setppgroup": "group",
  "1917style": "ephoto",
  "advancedglow": "ephoto",
  "blackpinklogo": "ephoto",
  "blackpinkstyle": "ephoto",
  "cartoonstyle": "ephoto",
  "deletingtext": "ephoto",
  "dragonball": "ephoto",
  "effectclouds": "ephoto",
  "flag3dtext": "ephoto",
  "flagtext": "ephoto",
  "freecreate": "ephoto",
  "galaxy": "ephoto",
  "galaxywallpaper": "ephoto",
  "glitchtext": "ephoto",
  "glowingtext": "ephoto",
  "gradienttext": "ephoto",
  "lighteffects": "ephoto",
  "logomaker": "ephoto",
  "makingneon": "ephoto",
  "luxurygold": "ephoto",
  "papercutstyle": "ephoto",
  "neonglitch": "ephoto",
  "royaltext": "ephoto",
  "pixelglitch": "ephoto",
  "summerbeach": "ephoto",
  "sandsummer": "ephoto",
  "underwatertext": "ephoto",
  "typographytext": "ephoto",
  "writetext": "ephoto",
  "watercolortext": "ephoto",
  "amusic": "downloader",
  "applemusicsearch": "downloader",
  "play": "downloader",
  "playaudio": "downloader",
  "snackvideo": "downloader",
  "musicapple": "downloader",
  "applemusic": "downloader",
  "mediafire": "downloader",
  "memegen": "canvas",
  "musiccard": "maker",
  "music-card": "maker",
  "starboy": "maker",
  "susuoriginal": "maker",
  "susu-original": "maker",
  "audio2text": "utilitas",
  "binary2text": "utilitas",
  "cek-ip": "utilitas",
  "cekip": "utilitas",
  "checknick": "utilitas",
  "ceknik": "utilitas",
  "vccgen": "utilitas",
  "vcc": "utilitas",
  "ttsgoogle": "utilitas",
  "googletts": "utilitas",
  "ttsg": "utilitas",
  "tts": "utilitas",
  "sc": "downloader",
  "soundcloud": "downloader",
  "gdrive": "downloader",
  "drive": "downloader",
  "capcut": "downloader",
  "resep": "search",
  "translate": "utilitas",
  "tr": "utilitas",
  "text2qr": "utilitas",
  "qr": "utilitas",
  "text2binary": "utilitas",
  "text2base64": "utilitas",
  "songfinder": "search",
  "carilagu": "search",
  "simthree": "utilitas",
  "tri": "utilitas",
  "pixelimg": "search",
  "pixelsearch": "search",
  "susutaro": "maker",
  "susu-taro": "maker",
  "ttp": "canvas",
  "ustadz": "canvas",
  "wanted": "maker",
  "wasted": "maker",
  "bratvermeil": "sticker",
  "brat": "sticker",
  "bratanime": "sticker",
  "brathd": "sticker",
  "bratvid": "sticker",
  "bratvidhd": "sticker",
  "bacaberita": "search",
  "playstore": "search",
  "ps": "search",
  "openapk": "search",
  "convertlang": "ai",
  "convertlangue": "ai",
  "pinstalk": "stalk",
  "pintereststalk": "stalk",
  "github": "stalk",
  "ghstalk": "stalk",
  "xstalk": "stalk",
  "threadstalk": "stalk",
  "mcpedl": "search",
  "mcpesearch": "search",
  "pin": "search",
  "pinterest": "search",
  "jelaskancode": "ai",
  "jelaskan": "ai",
  "prompt2code": "ai",
  "p2c": "ai",
  "ai": "ai",
  "gpt": "ai",
  "geminipro": "ai",
  "gemini25": "ai",
  "gemini-pro": "ai",
  "aimuslim": "ai",
  "deepseek": "ai",
  "eplison": "ai",
  "scipaper": "ai",
  "gita": "ai",
  "naya": "ai",
  "notegpt": "ai",
  "powerbrain": "ai",
  "tempmail": "utilitas",
  "createmail": "utilitas",
  "cekmail": "utilitas",
  "inboxmail": "utilitas",
  "bacamail": "utilitas",
  "readmail": "utilitas",
  "nsfwcheck": "utilitas",
  "ceknsfw": "utilitas",
  "loli": "anime",
  "waifu": "anime",
  "neko": "anime",
  "shinobu": "anime",
  "megumin": "anime",
  "bully": "anime",
  "cuddle": "anime",
  "cry": "anime",
  "hug": "anime",
  "awoo": "anime",
  "kiss": "anime",
  "lick": "anime",
  "pat": "anime",
  "smug": "anime",
  "bonk": "anime",
  "yeet": "anime",
  "blush": "anime",
  "smile": "anime",
  "wave": "anime",
  "highfive": "anime",
  "handhold": "anime",
  "nom": "anime",
  "bite": "anime",
  "glomp": "anime",
  "slap": "anime",
  "kill": "anime",
  "happy": "anime",
  "wink": "anime",
  "poke": "anime",
  "dance": "anime",
  "cringe": "anime",
  "nasa": "utilitas",
  "nasalandsat": "utilitas",
  "infonegara": "utilitas",
  "negara": "utilitas",
  "fakedata": "utilitas",
  "datafake": "utilitas",
  "s": "sticker",
  "sticker": "sticker",
  "swm": "sticker",
  "toimg": "sticker",
  "toimage": "sticker",
  "tovid": "sticker",
  "tovideo": "sticker",
  "togif": "sticker",
  "combot": "utilitas",
  "telegramsticker": "utilitas",
  "lirik": "search",
  "lyrics": "search",
  "kodepos": "utilitas",
  "venice": "ai",
  "wormgpt": "ai",
  "broadcast": "owner",
  "bc": "owner",
  "owner": "owner",
  "eval": "owner",
  "exec": "owner",
  "tesfunc": "owner",
  "tesquoted": "owner",
  "addcase": "owner",
  "updatecase": "owner",
  "delcase": "owner",
  "getcase": "owner",
  "listcase": "owner",
  "onlydaftar": "owner",
  "addowner": "owner",
  "delowner": "owner",
  "listowner": "owner",
  "limit": "owner",
  "setlimit": "owner",
  "addlimit": "owner",
  "dellimit": "owner",
  "ceklimit": "owner",
  "prefix": "owner",
  "setprefix": "owner",
  "self": "owner",
  "public": "owner",
  "restart": "owner",
  "backup": "owner",
  "setbackup": "owner",
  "autobackup": "owner",
  "fakequoted": "owner",
  "fq": "owner",
  "similarity": "owner",
  "inspect": "main",
  "cek": "main",
  "decode": "main",
  "rawmsg": "main",
  "javacheck": "owner",
  "rtcheck": "owner",
  "msgerror": "owner",
  "outgame": "game",
  "tebakkata": "game",
  "tebakkalimat": "game",
  "tebakjkt": "game",
  "tebaklogo": "game",
  "tebakbendera": "game",
  "tebakkartun": "game",
  "tebakgame": "game",
  "tebakgambar": "game",
  "tebakwarna": "game",
  "tebaklagu": "game",
  "tebaklirik": "game",
  "tebakkimia": "game",
  "siapakahaku": "game",
  "asahotak": "game",
  "tekateki": "game",
  "tebaktebakan": "game",
  "lengkapikalimat": "game",
  "caklontong": "game",
  "susunkata": "game",
  "surah": "game",
  "karakterfreefire": "game",
  "maths": "game",
  "ccsd": "game",
  "family100": "game",
  "webtozip": "owner",
  "curl": "owner",
  "buyscript": "owner",
  "script": "owner",
  "jpmmenu": "jpm",
  "jpm": "jpm",
  "jpmtag": "jpm",
  "jpmch": "jpm",
  "jpmbl": "jpm",
  "jpmbllist": "jpm",
  "jpmblrm": "jpm",
  "setdelayjpm": "jpm",
  "jedajpm": "jpm",
  "resumejpm": "jpm",
  "listgc": "jpm",
  "infogc": "jpm",
  "listkontak": "jpm",
  "listchannel": "jpm",
  "addch": "jpm",
  "admdch": "jpm",
  "listch": "jpm",
  "pushkontakmenu": "push",
  "pushkontak": "push",
  "pushkontak2": "push",
  "pushkontak3": "push",
  "jedapush": "push",
  "startpush": "push",
  "autopush": "push",
  "setdelaypush": "push",
  "settextpush": "push",
  ">": "owner"
})

let cachedGroups = null
const pluginSourceCache = new Map()

function countBraces(line) {
  // Penghitung ini hanya dipakai untuk mencari batas block case. String dan
  // komentar dibuang lebih dulu supaya kurung kurawal di teks tidak mengacaukan.
  const clean = String(line || '')
    .replace(/`(?:\\.|[^`])*`/g, '')
    .replace(/"(?:\\.|[^"\\])*"/g, '')
    .replace(/'(?:\\.|[^'\\])*'/g, '')
    .replace(/\/\/.*$/g, '')
  return (clean.match(/\{/g) || []).length - (clean.match(/\}/g) || []).length
}

function isIgnorableLine(line) {
  const value = String(line || '').trim()
  return !value || value.startsWith('//')
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function selectorIsComparedWithCommand(body, command) {
  const name = escapeRegex(command)
  const selector = String.raw`(?:ctx\.cmd|(?<![\w.])cmd|(?<![\w.])command|(?<![\w.])invoked|(?<![\w.])targetCommand)`
  return [
    new RegExp(String.raw`${selector}\s*={2,3}\s*['"]${name}['"]`),
    new RegExp(String.raw`['"]${name}['"]\s*={2,3}\s*${selector}`),
    new RegExp(String.raw`['"]${name}['"][^\n]{0,100}\.includes\(\s*${selector}\s*\)`),
    new RegExp(String.raw`${selector}[^\n]{0,100}\.includes\([^\n]*['"]${name}['"]`)
  ].some(pattern => pattern.test(body))
}

function selectorDrivesDynamicResult(body) {
  const directSelector = String.raw`(?:ctx\.cmd|(?<![\w.])cmd|(?<![\w.])command|(?<![\w.])invoked|(?<![\w.])targetCommand)`

  // Pemilihan endpoint/object secara langsung berdasarkan command aktif.
  const directPatterns = [
    new RegExp(`\\[\\s*${directSelector}\\s*\\]`),
    new RegExp(`\\$\\{\\s*${directSelector}\\s*\\}`),
    new RegExp(`switch\\s*\\(\\s*${directSelector}\\s*\\)`)
  ]
  if (directPatterns.some(pattern => pattern.test(body))) return true

  // Satu tingkat data-flow: const tipe = cmd; lalu tipe dipakai di URL/map.
  const assignment = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^;\n]*(?:ctx\.cmd|(?<![\w.])cmd\b|(?<![\w.])command\b|(?<![\w.])invoked\b|(?<![\w.])targetCommand\b)/g
  for (const match of body.matchAll(assignment)) {
    const variable = escapeRegex(match[1])
    const dynamicUse = [
      new RegExp(`\\[\\s*${variable}\\s*\\]`),
      new RegExp(`\\$\\{\\s*${variable}\\s*\\}`),
      new RegExp(`switch\\s*\\(\\s*${variable}\\s*\\)`)
    ]
    if (dynamicUse.some(pattern => pattern.test(body))) return true
  }
  return false
}

function selectSemanticCaseCommands(commands, body) {
  const clean = [...new Set((commands || []).filter(Boolean))]
  if (clean.length <= 1) return clean

  // Default: seluruh label case yang jatuh ke block sama dianggap alias.
  // Hanya command utama yang ditampilkan, kecuali kode benar-benar memilih
  // hasil/endpoint berbeda berdasarkan nama command yang dipanggil.
  if (selectorDrivesDynamicResult(body)) return clean

  const explicitVariants = clean.filter(command => selectorIsComparedWithCommand(body, command))
  if (!explicitVariants.length) return [clean[0]]
  return [...new Set([clean[0], ...explicitVariants])]
}

export function scanCaseCommandGroups(sourcePath) {
  if (cachedGroups) return cachedGroups

  const source = readFileSync(sourcePath, 'utf8')
  const lines = source.split(/\r?\n/)
  const groups = []
  let index = 0

  while (index < lines.length) {
    const first = lines[index].match(/^\s*case\s+['"]([^'"]+)['"]\s*:(.*)$/)
    if (!first) {
      index += 1
      continue
    }

    const commands = []
    const bodyLines = []
    let cursor = index
    let bodyStarted = false
    let braceDepth = 0

    while (cursor < lines.length) {
      const line = lines[cursor]
      const caseMatch = line.match(/^\s*case\s+['"]([^'"]+)['"]\s*:(.*)$/)

      if (!bodyStarted && caseMatch) {
        commands.push(caseMatch[1].toLowerCase())
        const inlineBody = caseMatch[2] || ''
        if (inlineBody.trim()) {
          bodyStarted = true
          bodyLines.push(inlineBody)
          braceDepth += countBraces(inlineBody)
        }
        cursor += 1
        continue
      }

      if (!bodyStarted && isIgnorableLine(line)) {
        cursor += 1
        continue
      }

      if (!bodyStarted) bodyStarted = true

      // Case berikutnya adalah batas block hanya setelah block aktif selesai.
      if (caseMatch && braceDepth <= 0) break

      bodyLines.push(line)
      braceDepth += countBraces(line)
      cursor += 1
    }

    const body = bodyLines.join('\n')
    const category = commands.map(command => COMMAND_CATEGORY[command]).find(Boolean) || 'lainnya'
    groups.push({
      category,
      commands: [...new Set(commands)],
      menuCommands: selectSemanticCaseCommands(commands, body)
    })

    index = Math.max(cursor, index + 1)
  }

  cachedGroups = groups
  return groups
}

function formatCommandLines(prefix, commands) {
  const clean = [...new Set(commands.filter(Boolean))]
  return clean.map(command => `│ ⪼ ${prefix}${command}`)
}

function uniquePluginEntries(entries = []) {
  const result = []
  const seen = new Set()
  for (const entry of entries) {
    const key = `${entry.filePath || ''}#${entry.command || ''}`
    if (seen.has(key) || entry.hidden) continue
    seen.add(key)
    result.push(entry)
  }
  return result
}

function readPluginSource(filePath) {
  if (!filePath) return ''
  if (pluginSourceCache.has(filePath)) return pluginSourceCache.get(filePath)
  let source = ''
  try {
    source = readFileSync(filePath, 'utf8')
  } catch {}
  pluginSourceCache.set(filePath, source)
  return source
}

export function selectSemanticPluginCommands(entry) {
  const primary = String(entry.menuCommand || entry.command || '').toLowerCase()
  const aliases = [...new Set((entry.aliases || []).map(alias => String(alias).toLowerCase()).filter(Boolean))]
  const allTriggers = [...new Set([String(entry.command || '').toLowerCase(), ...aliases].filter(Boolean))]
  const explicit = Array.isArray(entry.menuVariants)
    ? entry.menuVariants.map(value => String(value).toLowerCase()).filter(value => allTriggers.includes(value))
    : []

  if (explicit.length) return [...new Set([primary, ...explicit])]

  const source = readPluginSource(entry.filePath)
  if (!source) return primary ? [primary] : []

  const variants = aliases.filter(alias => selectorIsComparedWithCommand(source, alias))
  return [...new Set([primary, ...variants])]
}

export function buildCategoryMenu({ prefix, category, sourcePath, pluginEntries = [] }) {
  const title = MENU_CATEGORY_TITLES[category] || String(category || 'LAINNYA').toUpperCase()
  const lines = []

  for (const group of scanCaseCommandGroups(sourcePath)) {
    if (group.category !== category) continue
    lines.push(...formatCommandLines(prefix, group.menuCommands || group.commands))
  }

  for (const entry of uniquePluginEntries(pluginEntries)) {
    lines.push(...formatCommandLines(prefix, selectSemanticPluginCommands(entry)))
  }

  const uniqueLines = [...new Set(lines)]
  return `╭───「 ${title} 」\n${uniqueLines.length ? uniqueLines.join('\n') : '│ ⪼ belum ada fitur'}\n╰────────────⬣\n\n`
}

export function clearCaseMenuCache() {
  cachedGroups = null
  pluginSourceCache.clear()
}

