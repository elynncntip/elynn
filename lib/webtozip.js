//---------------------[ LIB: WEBTOZIP ] -----------------------\\

import axios from 'axios'
import * as cheerio from 'cheerio'
import * as archiverModule from 'archiver'
import { promises as fs } from 'fs'
import { createWriteStream } from 'fs'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import dns from 'dns/promises'
import net from 'net'

const DEFAULTS = Object.freeze({
  maxDepth: 6,
  maxPages: 250,
  maxFiles: 4000,
  maxFileBytes: 64 * 1024 * 1024,
  maxTotalBytes: 500 * 1024 * 1024,
  concurrency: 5,
  requestTimeoutMs: 25_000,
  overallTimeoutMs: 10 * 60_000,
  maxRedirects: 7,
  includeExternalAssets: true,
  discoverSitemap: true,
  allowPrivateHosts: false
})

let activeJob = null

const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.avif': 'image/avif',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.pdf': 'application/pdf', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8'
}

function sha(value, length = 10) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, length)
}

function cleanSegment(value) {
  const decoded = (() => { try { return decodeURIComponent(value) } catch { return value } })()
  const cleaned = decoded
    .replace(/[<>:"|?*\x00-\x1F]/g, '_')
    .replace(/^\.+$/, '_')
    .replace(/[. ]+$/g, '')
    .slice(0, 140)
  return cleaned || '_'
}

function normalizeStartUrl(input) {
  const raw = String(input || '').trim()
  if (!raw) throw new Error('URL website belum dimasukkan')
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  let url
  try { url = new URL(withProtocol) } catch { throw new Error('URL website tidak valid') }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Hanya URL HTTP/HTTPS yang didukung')
  url.hash = ''
  return url
}

function canonicalUrl(input) {
  const url = input instanceof URL ? new URL(input.href) : new URL(input)
  url.hash = ''
  if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) url.port = ''
  return url.href
}

function isPrivateIp(address) {
  if (!address) return true
  const ip = address.toLowerCase().split('%')[0]
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number)
    return p[0] === 0 || p[0] === 10 || p[0] === 127 ||
      (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
      (p[0] === 198 && (p[1] === 18 || p[1] === 19)) || p[0] >= 224
  }
  if (net.isIPv6(ip)) {
    return ip === '::' || ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') ||
      ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb') ||
      ip.startsWith('ff') || ip.startsWith('::ffff:127.') || ip.startsWith('::ffff:10.') ||
      ip.startsWith('::ffff:192.168.')
  }
  return true
}

async function assertPublicUrl(url, allowPrivateHosts = false) {
  if (allowPrivateHosts) return
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Host lokal/private tidak diizinkan')
  }
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('Alamat IP private tidak diizinkan')
    return
  }
  let records
  try { records = await dns.lookup(hostname, { all: true, verbatim: true }) } catch { throw new Error(`DNS gagal untuk ${hostname}`) }
  if (!records.length || records.some(r => isPrivateIp(r.address))) throw new Error(`Host ${hostname} mengarah ke jaringan private`)
}

function isSkippableReference(value) {
  const v = String(value || '').trim()
  return !v || v.startsWith('#') || /^(?:data|blob|javascript|mailto|tel|about):/i.test(v)
}

function querySuffix(url) {
  return url.search ? `__q_${sha(url.search, 8)}` : ''
}

function localPathForUrl(url, kind, rootOrigin) {
  const sameOrigin = url.origin === rootOrigin
  const prefix = sameOrigin ? '' : path.posix.join('_external', cleanSegment(url.hostname + (url.port ? `_${url.port}` : '')))
  const segments = url.pathname.split('/').filter(Boolean).map(cleanSegment)
  let pathname = segments.join('/')
  const q = querySuffix(url)

  if (kind === 'page') {
    if (!pathname) pathname = 'index.html'
    else if (url.pathname.endsWith('/')) pathname = path.posix.join(pathname, `index${q}.html`)
    else {
      const ext = path.posix.extname(pathname)
      if (!ext) pathname = path.posix.join(`${pathname}${q}`, 'index.html')
      else if (q) pathname = pathname.slice(0, -ext.length) + q + ext
    }
  } else {
    if (!pathname || url.pathname.endsWith('/')) pathname = path.posix.join(pathname || '_root', `asset${q || ''}`)
    else {
      const ext = path.posix.extname(pathname)
      pathname = ext && q ? pathname.slice(0, -ext.length) + q + ext : pathname + (!ext ? q : '')
    }
  }

  return path.posix.normalize(path.posix.join(prefix, pathname)).replace(/^\.\.\//g, '_/')
}

function relativeReference(fromLocalPath, toLocalPath, hash = '') {
  let rel = path.posix.relative(path.posix.dirname(fromLocalPath), toLocalPath)
  if (!rel.startsWith('.')) rel = `./${rel}`
  return `${rel || './'}${hash || ''}`
}

function looksLikePage(url) {
  if (url.pathname.endsWith('/')) return true
  const ext = path.posix.extname(url.pathname).toLowerCase()
  return !ext || ['.html', '.htm', '.php', '.asp', '.aspx', '.jsp', '.cfm'].includes(ext)
}

function isTextType(contentType, localPath = '') {
  const ct = String(contentType || '').toLowerCase()
  return ct.startsWith('text/') || /(?:javascript|json|xml|svg|manifest)/.test(ct) ||
    ['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.xml', '.svg'].includes(path.posix.extname(localPath).toLowerCase())
}

function normalizeContentType(value) {
  return String(value || 'application/octet-stream').split(';')[0].trim().toLowerCase()
}

function replaceAsync(text, regex, replacer) {
  const matches = []
  text.replace(regex, (...args) => {
    matches.push(replacer(...args))
    return args[0]
  })
  return Promise.all(matches).then(replacements => {
    let i = 0
    return text.replace(regex, () => replacements[i++])
  })
}

function parseSrcset(input) {
  const value = String(input || '')
  const out = []
  let current = '', quote = '', paren = 0
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (quote) {
      current += ch
      if (ch === quote && value[i - 1] !== '\\') quote = ''
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; current += ch; continue }
    if (ch === '(') paren++
    if (ch === ')') paren = Math.max(0, paren - 1)
    if (ch === ',' && paren === 0 && !/^\s*data:/i.test(current)) {
      out.push(current.trim()); current = ''; continue
    }
    current += ch
  }
  if (current.trim()) out.push(current.trim())
  return out
}

async function fetchWithRedirects(url, options, signal) {
  let current = new URL(url.href)
  for (let i = 0; i <= options.maxRedirects; i++) {
    if (signal.aborted) throw new Error('Proses dibatalkan')
    await assertPublicUrl(current, options.allowPrivateHosts)
    const response = await axios.get(current.href, {
      responseType: 'arraybuffer',
      timeout: options.requestTimeoutMs,
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400,
      signal,
      maxContentLength: options.maxFileBytes,
      maxBodyLength: options.maxFileBytes,
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36 WebToZipBot/2.0',
        'accept': '*/*',
        'accept-language': 'id-ID,id;q=0.9,en;q=0.7',
        'cache-control': 'no-cache'
      }
    })
    if (response.status >= 300 && response.status < 400 && response.headers.location) {
      current = new URL(response.headers.location, current)
      if (!['http:', 'https:'].includes(current.protocol)) throw new Error('Redirect menuju protokol yang tidak didukung')
      continue
    }
    return { response, finalUrl: current }
  }
  throw new Error('Redirect terlalu banyak')
}

class WebsiteMirror {
  constructor(startUrl, options, workDir, signal, onProgress) {
    this.startUrl = startUrl
    this.rootOrigin = startUrl.origin
    this.options = options
    this.workDir = workDir
    this.signal = signal
    this.onProgress = typeof onProgress === 'function' ? onProgress : () => {}
    this.queue = []
    this.scheduled = new Map()
    this.processed = new Set()
    this.resources = new Map()
    this.errors = []
    this.stats = { pages: 0, files: 0, bytes: 0, skipped: 0, failed: 0, externalFiles: 0 }
    this.startedAt = Date.now()
    this.entryFile = null
    this.scheduledPages = 0
    this.scheduledAssets = 0
  }

  assertAlive() {
    if (this.signal.aborted) throw new Error('Proses webtozip dibatalkan')
    if (Date.now() - this.startedAt > this.options.overallTimeoutMs) throw new Error('Proses webtozip melewati batas waktu')
  }

  enqueue(urlInput, kind = 'asset', depth = 0, parent = '') {
    let url
    try { url = urlInput instanceof URL ? new URL(urlInput.href) : new URL(urlInput) } catch { return false }
    if (!['http:', 'https:'].includes(url.protocol)) return false
    url.hash = ''
    const key = canonicalUrl(url)
    const sameOrigin = url.origin === this.rootOrigin

    if (kind === 'page') {
      if (!sameOrigin && parent !== 'embed') return false
      if (depth > this.options.maxDepth) return false
      if (!this.scheduled.has(key) && this.scheduledPages >= this.options.maxPages) return false
    } else {
      if (!sameOrigin && !this.options.includeExternalAssets) return false
      if (!this.scheduled.has(key) && this.scheduledAssets >= this.options.maxFiles) return false
    }

    if (this.scheduled.has(key)) {
      const old = this.scheduled.get(key)
      if (old.kind !== 'page' && kind === 'page' && sameOrigin) {
        old.kind = 'page'
        this.scheduledAssets = Math.max(0, this.scheduledAssets - 1)
        this.scheduledPages++
      }
      return true
    }

    const task = { key, url, kind, depth, parent }
    this.scheduled.set(key, task)
    if (kind === 'page') this.scheduledPages++
    else this.scheduledAssets++
    this.queue.push(task)
    return true
  }

  async reference(raw, baseUrl, fromLocalPath, kind = 'asset', depth = 0, parent = '') {
    if (isSkippableReference(raw)) return raw
    const original = String(raw).trim()
    let url
    try { url = new URL(original, baseUrl) } catch { return raw }
    if (!['http:', 'https:'].includes(url.protocol)) return raw
    const hash = url.hash
    url.hash = ''
    const accepted = this.enqueue(url, kind, depth, parent)
    if (!accepted) { this.stats.skipped++; return raw }
    const task = this.scheduled.get(canonicalUrl(url))
    const localPath = localPathForUrl(url, task?.kind || kind, this.rootOrigin)
    return relativeReference(fromLocalPath, localPath, hash)
  }

  async write(localPath, buffer, contentType, sourceUrl, finalUrl) {
    const normalized = path.posix.normalize(localPath).replace(/^\.\.\//g, '_/')
    const destination = path.join(this.workDir, ...normalized.split('/'))
    await fs.mkdir(path.dirname(destination), { recursive: true })
    await fs.writeFile(destination, buffer)
    this.resources.set(normalized, {
      url: sourceUrl,
      finalUrl,
      contentType: normalizeContentType(contentType),
      bytes: buffer.length
    })
  }

  async processCss(text, baseUrl, localPath, depth) {
    let output = text
    output = await replaceAsync(output, /url\(\s*(['"]?)([^)'"\s][^)]*?)\1\s*\)/gi, async (full, quote, value) => {
      const clean = String(value).trim().replace(/^['"]|['"]$/g, '')
      if (isSkippableReference(clean)) return full
      const rewritten = await this.reference(clean, baseUrl, localPath, 'asset', depth)
      return `url(${quote || ''}${rewritten}${quote || ''})`
    })
    output = await replaceAsync(output, /@import\s+(['"])([^'"]+)\1/gi, async (full, quote, value) => {
      const rewritten = await this.reference(value, baseUrl, localPath, 'asset', depth)
      return `@import ${quote}${rewritten}${quote}`
    })
    output = await replaceAsync(output, /(\/\*[#@]\s*sourceMappingURL=)([^*\s]+)(\s*\*\/)/gi, async (full, a, value, b) => {
      const rewritten = await this.reference(value, baseUrl, localPath, 'asset', depth)
      return `${a}${rewritten}${b}`
    })
    return output
  }

  async processJs(text, baseUrl, localPath, depth) {
    const rewriteSpecifier = async value => {
      const v = String(value || '').trim()
      if (!/^(?:\.{0,2}\/|https?:\/\/)/i.test(v)) return v
      return this.reference(v, baseUrl, localPath, 'asset', depth)
    }
    let output = text
    output = await replaceAsync(output, /((?:import|export)\s+(?:[^'";]*?\s+from\s*)?)(['"])([^'"]+)\2/g, async (full, lead, quote, value) => `${lead}${quote}${await rewriteSpecifier(value)}${quote}`)
    output = await replaceAsync(output, /(import\s*\(\s*)(['"])([^'"]+)\2(\s*\))/g, async (full, lead, quote, value, tail) => `${lead}${quote}${await rewriteSpecifier(value)}${quote}${tail}`)
    output = await replaceAsync(output, /(new\s+URL\s*\(\s*)(['"])([^'"]+)\2(\s*,\s*import\.meta\.url\s*\))/g, async (full, lead, quote, value, tail) => `${lead}${quote}${await rewriteSpecifier(value)}${quote}${tail}`)
    output = await replaceAsync(output, /(\/\/[#@]\s*sourceMappingURL=)(\S+)/g, async (full, lead, value) => `${lead}${await this.reference(value, baseUrl, localPath, 'asset', depth)}`)
    return output
  }

  async processManifest(text, baseUrl, localPath, depth) {
    let data
    try { data = JSON.parse(text) } catch { return text }
    const rewriteObjectArray = async arr => {
      if (!Array.isArray(arr)) return
      for (const item of arr) if (item?.src) item.src = await this.reference(item.src, baseUrl, localPath, 'asset', depth)
    }
    await rewriteObjectArray(data.icons)
    await rewriteObjectArray(data.screenshots)
    if (Array.isArray(data.shortcuts)) for (const shortcut of data.shortcuts) await rewriteObjectArray(shortcut?.icons)
    if (data.start_url) data.start_url = await this.reference(data.start_url, baseUrl, localPath, 'page', depth + 1)
    return JSON.stringify(data, null, 2)
  }

  async processHtml(html, baseUrl, localPath, depth, allowPageLinks) {
    const $ = cheerio.load(html, { decodeEntities: false })
    $('base').remove()

    const assetAttrs = [
      ['img[src]', 'src'], ['script[src]', 'src'], ['source[src]', 'src'], ['video[src]', 'src'],
      ['audio[src]', 'src'], ['track[src]', 'src'], ['embed[src]', 'src'], ['input[type="image"][src]', 'src'],
      ['object[data]', 'data'], ['svg image[href]', 'href'], ['svg image[xlink\\:href]', 'xlink:href'],
      ['svg use[href]', 'href'], ['svg use[xlink\\:href]', 'xlink:href'], ['video[poster]', 'poster']
    ]
    for (const [selector, attr] of assetAttrs) {
      for (const el of $(selector).toArray()) {
        const value = $(el).attr(attr)
        if (value) $(el).attr(attr, await this.reference(value, baseUrl, localPath, 'asset', depth))
      }
    }

    for (const el of $('[srcset]').toArray()) {
      const parts = parseSrcset($(el).attr('srcset'))
      const rewritten = []
      for (const part of parts) {
        const match = part.match(/^(\S+)(\s+.+)?$/)
        if (!match) { rewritten.push(part); continue }
        const url = await this.reference(match[1], baseUrl, localPath, 'asset', depth)
        rewritten.push(`${url}${match[2] || ''}`)
      }
      $(el).attr('srcset', rewritten.join(', '))
    }

    for (const el of $('[data-src], [data-lazy-src], [data-original]').toArray()) {
      for (const attr of ['data-src', 'data-lazy-src', 'data-original']) {
        const value = $(el).attr(attr)
        if (value) $(el).attr(attr, await this.reference(value, baseUrl, localPath, 'asset', depth))
      }
    }

    for (const el of $('link[href]').toArray()) {
      const rel = String($(el).attr('rel') || '').toLowerCase()
      const href = $(el).attr('href')
      if (!href) continue
      if (/(stylesheet|icon|preload|prefetch|modulepreload|manifest|apple-touch-icon)/.test(rel)) {
        $(el).attr('href', await this.reference(href, baseUrl, localPath, 'asset', depth))
      }
    }

    for (const el of $('iframe[src], frame[src]').toArray()) {
      const src = $(el).attr('src')
      if (!src) continue
      let target
      try { target = new URL(src, baseUrl) } catch { continue }
      const kind = target.origin === this.rootOrigin ? 'page' : 'page'
      $(el).attr('src', await this.reference(src, baseUrl, localPath, kind, depth + 1, 'embed'))
    }

    if (allowPageLinks) {
      for (const el of $('a[href], area[href]').toArray()) {
        const href = $(el).attr('href')
        if (!href || isSkippableReference(href)) continue
        let target
        try { target = new URL(href, baseUrl) } catch { continue }
        if (target.origin !== this.rootOrigin) continue
        const kind = $(el).is('[download]') || !looksLikePage(target) ? 'asset' : 'page'
        $(el).attr('href', await this.reference(href, baseUrl, localPath, kind, kind === 'page' ? depth + 1 : depth))
      }
    }

    for (const el of $('[style]').toArray()) {
      const style = $(el).attr('style')
      if (style) $(el).attr('style', await this.processCss(style, baseUrl, localPath, depth))
    }
    for (const el of $('style').toArray()) {
      const css = $(el).html()
      if (css) $(el).html(await this.processCss(css, baseUrl, localPath, depth))
    }
    for (const el of $('script:not([src])').toArray()) {
      const type = String($(el).attr('type') || '').toLowerCase()
      if (!type || type.includes('javascript') || type === 'module') {
        const js = $(el).html()
        if (js) $(el).html(await this.processJs(js, baseUrl, localPath, depth))
      }
    }

    for (const el of $('meta[http-equiv]').toArray()) {
      if (String($(el).attr('http-equiv')).toLowerCase() !== 'refresh') continue
      const content = $(el).attr('content') || ''
      const match = content.match(/^(\s*\d+\s*;\s*url\s*=\s*)(.+)$/i)
      if (match) $(el).attr('content', `${match[1]}${await this.reference(match[2].replace(/^['"]|['"]$/g, ''), baseUrl, localPath, 'page', depth + 1)}`)
    }

    if (!$('meta[charset]').length) $('head').prepend('<meta charset="utf-8">')
    $('head').append('<meta name="webtozip-source" content="manual-offline-mirror">')
    return $.html()
  }

  async processTask(task) {
    this.assertAlive()
    if (this.processed.has(task.key)) return
    this.processed.add(task.key)
    let fetched
    try {
      fetched = await fetchWithRedirects(task.url, this.options, this.signal)
      const { response, finalUrl } = fetched
      const raw = Buffer.from(response.data)
      const contentLength = Number(response.headers['content-length'] || raw.length)
      if (contentLength > this.options.maxFileBytes || raw.length > this.options.maxFileBytes) throw new Error(`File terlalu besar (${Math.ceil(raw.length / 1024 / 1024)} MB)`)
      if (this.stats.bytes + raw.length > this.options.maxTotalBytes) throw new Error('Batas total ukuran arsip tercapai')

      const contentType = normalizeContentType(response.headers['content-type'])
      const isHtml = contentType.includes('text/html') || (task.kind === 'page' && !contentType)
      const kindForPath = isHtml ? 'page' : task.kind
      const localPath = localPathForUrl(task.url, kindForPath, this.rootOrigin)
      let output = raw
      const finalBase = finalUrl

      if (isTextType(contentType, localPath)) {
        let text = raw.toString('utf8')
        if (isHtml) text = await this.processHtml(text, finalBase, localPath, task.depth, finalUrl.origin === this.rootOrigin)
        else if (contentType.includes('text/css') || localPath.endsWith('.css')) text = await this.processCss(text, finalBase, localPath, task.depth)
        else if (/javascript|ecmascript/.test(contentType) || /\.(?:m?js|cjs)$/i.test(localPath)) text = await this.processJs(text, finalBase, localPath, task.depth)
        else if (/manifest\+json/.test(contentType) || /(?:manifest\.json|\.webmanifest)$/i.test(localPath)) text = await this.processManifest(text, finalBase, localPath, task.depth)
        output = Buffer.from(text, 'utf8')
      }

      await this.write(localPath, output, contentType, task.url.href, finalUrl.href)
      this.stats.bytes += output.length
      this.stats.files++
      if (isHtml) this.stats.pages++
      if (task.url.origin !== this.rootOrigin) this.stats.externalFiles++
      if (!this.entryFile && task.key === canonicalUrl(this.startUrl)) this.entryFile = localPath
      this.onProgress({ ...this.stats, current: task.url.href, queued: this.queue.length })
    } catch (error) {
      this.stats.failed++
      const message = error?.message || String(error)
      this.errors.push({ url: task.url.href, message })
      if (task.key === canonicalUrl(this.startUrl)) throw new Error(`Gagal mengambil halaman utama: ${message}`)
    }
  }

  async discoverSitemap() {
    if (!this.options.discoverSitemap) return
    const candidates = [new URL('/sitemap.xml', this.startUrl), new URL('/sitemap_index.xml', this.startUrl)]
    for (const candidate of candidates) {
      try {
        const { response, finalUrl } = await fetchWithRedirects(candidate, this.options, this.signal)
        const ct = normalizeContentType(response.headers['content-type'])
        if (!/xml|text/.test(ct)) continue
        const xml = Buffer.from(response.data).toString('utf8')
        const locations = [...xml.matchAll(/<loc(?:\s[^>]*)?>([\s\S]*?)<\/loc>/gi)].map(m => m[1].trim().replace(/&amp;/g, '&'))
        for (const value of locations) {
          let url
          try { url = new URL(value, finalUrl) } catch { continue }
          if (url.origin !== this.rootOrigin) continue
          if (/\.xml(?:$|\?)/i.test(url.pathname)) continue
          this.enqueue(url, 'page', 1, 'sitemap')
        }
        if (locations.length) return
      } catch { /* sitemap opsional */ }
    }
  }

  async run() {
    this.enqueue(this.startUrl, 'page', 0, 'entry')
    await this.discoverSitemap()

    while (this.queue.length) {
      this.assertAlive()
      const batch = this.queue.splice(0, Math.max(1, this.options.concurrency))
      await Promise.all(batch.map(task => this.processTask(task)))
    }

    if (!this.entryFile) throw new Error('Halaman utama tidak berhasil disimpan')
    await this.writeSupportFiles()
    return { stats: this.stats, errors: this.errors, entryFile: this.entryFile, resources: this.resources }
  }

  async writeSupportFiles() {
    if (this.entryFile !== 'index.html') {
      const rootIndex = path.join(this.workDir, 'index.html')
      try { await fs.access(rootIndex) } catch {
        const launcher = `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${this.entryFile}"><title>WebToZip</title><p>Buka <a href="${this.entryFile}">${this.entryFile}</a></p>`
        await fs.writeFile(rootIndex, launcher)
      }
    }

    const manifest = {
      source: this.startUrl.href,
      createdAt: new Date().toISOString(),
      entryFile: this.entryFile,
      stats: this.stats,
      errors: this.errors,
      resources: Object.fromEntries(this.resources)
    }
    await fs.writeFile(path.join(this.workDir, 'webtozip-manifest.json'), JSON.stringify(manifest, null, 2))

    const readme = [
      'WEBTOZIP MANUAL OFFLINE MIRROR',
      '',
      `Sumber : ${this.startUrl.href}`,
      `Entry  : ${this.entryFile}`,
      '',
      'Cara membuka:',
      '1. Ekstrak ZIP.',
      '2. Jalankan: node start-server.mjs',
      '3. Buka alamat yang tampil di terminal (default http://127.0.0.1:8080).',
      '',
      'Catatan:',
      '- HTML, CSS, JavaScript statis, gambar, font, media, manifest, dan halaman internal yang ditemukan sudah dimirror.',
      '- Login, database, endpoint API, konten server-side, CAPTCHA, WebSocket, dan data yang dibuat JavaScript setelah halaman berjalan tidak dapat dijadikan statis secara penuh.',
      `- File gagal/terlewat: ${this.errors.length}. Detail ada di webtozip-manifest.json.`
    ].join('\n')
    await fs.writeFile(path.join(this.workDir, 'README-WEBTOZIP.txt'), readme)

    const server = `import http from 'node:http'\nimport fs from 'node:fs'\nimport path from 'node:path'\nimport { fileURLToPath } from 'node:url'\nconst root = path.dirname(fileURLToPath(import.meta.url))\nlet manifest = {}\ntry { manifest = JSON.parse(fs.readFileSync(path.join(root, 'webtozip-manifest.json'), 'utf8')).resources || {} } catch {}\nconst mime = ${JSON.stringify(MIME_BY_EXT)}\nconst port = Number(process.argv[2] || 8080)\nconst server = http.createServer((req, res) => {\n  let pathname = '/'\n  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch {}\n  let relative = pathname.replace(/^\\/+/, '') || 'index.html'\n  let file = path.resolve(root, relative)\n  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden') }\n  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html') } catch {}\n  if (!fs.existsSync(file)) {\n    const fallback = path.join(root, relative, 'index.html')\n    if (fs.existsSync(fallback)) file = fallback\n  }\n  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found') }\n  const rel = path.relative(root, file).split(path.sep).join('/')\n  const type = manifest[rel]?.contentType || mime[path.extname(file).toLowerCase()] || 'application/octet-stream'\n  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'access-control-allow-origin': '*' })\n  fs.createReadStream(file).pipe(res)\n})\nserver.listen(port, '127.0.0.1', () => console.log('WebToZip: http://127.0.0.1:' + port))\n`
    await fs.writeFile(path.join(this.workDir, 'start-server.mjs'), server)
  }
}

async function createZip(sourceDir, zipPath) {
  await new Promise((resolve, reject) => {
    const output = createWriteStream(zipPath)
    const archiveOptions = { zlib: { level: 9 } }
    const archive = typeof archiverModule.default === 'function'
      ? archiverModule.default('zip', archiveOptions)
      : new archiverModule.ZipArchive(archiveOptions)
    output.on('close', resolve)
    output.on('error', reject)
    archive.on('warning', error => error.code === 'ENOENT' ? null : reject(error))
    archive.on('error', reject)
    archive.pipe(output)
    archive.directory(sourceDir, false)
    const finalizing = archive.finalize()
    if (finalizing && typeof finalizing.catch === 'function') finalizing.catch(reject)
  })
}


export async function archiveWebsiteToZip(inputUrl, customOptions = {}) {
  if (activeJob) throw new Error(`WebToZip sedang memproses ${activeJob.url}`)
  const startUrl = normalizeStartUrl(inputUrl)
  const options = { ...DEFAULTS, ...customOptions }
  options.maxDepth = Math.max(0, Math.min(20, Number(options.maxDepth) || DEFAULTS.maxDepth))
  options.maxPages = Math.max(1, Math.min(2000, Number(options.maxPages) || DEFAULTS.maxPages))
  options.maxFiles = Math.max(1, Math.min(15000, Number(options.maxFiles) || DEFAULTS.maxFiles))
  options.maxTotalBytes = Math.max(10 * 1024 * 1024, Math.min(2 * 1024 * 1024 * 1024, Number(options.maxTotalBytes) || DEFAULTS.maxTotalBytes))
  options.concurrency = Math.max(1, Math.min(12, Number(options.concurrency) || DEFAULTS.concurrency))

  const controller = new AbortController()
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'elynn-webtozip-'))
  const mirrorDir = path.join(tempRoot, 'mirror')
  const zipPath = path.join(tempRoot, `${cleanSegment(startUrl.hostname)}_${Date.now()}.zip`)
  await fs.mkdir(mirrorDir, { recursive: true })
  activeJob = { url: startUrl.href, startedAt: Date.now(), controller }

  try {
    const mirror = new WebsiteMirror(startUrl, options, mirrorDir, controller.signal, customOptions.onProgress)
    const result = await mirror.run()
    await createZip(mirrorDir, zipPath)
    const zipStat = await fs.stat(zipPath)
    return {
      zipPath,
      fileName: `${cleanSegment(startUrl.hostname)}_source.zip`,
      sourceUrl: startUrl.href,
      entryFile: result.entryFile,
      stats: result.stats,
      errors: result.errors,
      zipBytes: zipStat.size,
      cleanup: () => fs.rm(tempRoot, { recursive: true, force: true })
    }
  } catch (error) {
    await fs.rm(tempRoot, { recursive: true, force: true }).catch(() => {})
    throw error
  } finally {
    activeJob = null
  }
}
