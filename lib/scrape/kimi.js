//---------------------[ LIB: SCRAPE / KIMI ] -----------------------\\
// Original scraper credit: reiz | yippie — adapted to Elynn shared settings/API architecture.

import config from '../../settings/settings.js'

function resolveSettings(overrides = {}) {
  const base = config?.kimi || {}
  const token = String(overrides.apiKey ?? overrides.token ?? process.env.KIMI_TOKEN ?? base.apiKey ?? base.token ?? '').trim()
  const apiBase = String(overrides.apiBase ?? base.apiBase ?? 'https://kimi.moonshot.cn').replace(/\/$/, '')
  return {
    token,
    apiBase,
    model: String(overrides.model ?? base.model ?? 'kimi'),
    referer: String(overrides.referer ?? base.referer ?? 'https://kimi.com/'),
    timeoutMs: Number(overrides.timeoutMs ?? base.timeoutMs ?? 120000)
  }
}

function headers(settings) {
  if (!settings.token) throw new Error('Kimi apiKey belum diatur pada settings/settings-api.js (kimi.apiKey) atau environment KIMI_TOKEN')
  return {
    Authorization: `Bearer ${settings.token}`,
    'Content-Type': 'application/json',
    Referer: settings.referer,
    'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'
  }
}

async function readError(response) {
  const raw = await response.text().catch(() => '')
  try {
    const parsed = JSON.parse(raw)
    return parsed?.message || parsed?.error?.message || parsed?.error || raw
  } catch {
    return raw || `${response.status} ${response.statusText}`
  }
}

export async function createKimiChat(name = 'elynn-ai', overrides = {}) {
  const settings = resolveSettings(overrides)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), settings.timeoutMs)
  try {
    const response = await fetch(`${settings.apiBase}/api/chat`, {
      method: 'POST',
      headers: headers(settings),
      body: JSON.stringify({ name, is_example: false }),
      signal: controller.signal
    })
    if (!response.ok) throw new Error(`Create chat gagal: ${await readError(response)}`)
    const data = await response.json()
    if (data?.error_type) throw new Error(`Create chat gagal: ${data?.message || data.error_type}`)
    if (!data?.id) throw new Error('Create chat gagal: ID percakapan tidak ditemukan')
    return String(data.id)
  } finally {
    clearTimeout(timer)
  }
}

export async function streamKimiChat(prompt, options = {}) {
  const settings = resolveSettings(options)
  const chatId = options.chatId || await createKimiChat(options.name || 'elynn-ai', settings)
  const body = {
    messages: [{ role: 'user', content: String(prompt || '') }],
    model: settings.model,
    use_search: Boolean(options.useSearch),
    ...(options.thinking ? { kimiplus_infos: [{ id: 'thinking', enabled: true }] } : {})
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), settings.timeoutMs)
  try {
    const response = await fetch(`${settings.apiBase}/api/chat/${encodeURIComponent(chatId)}/completion/stream`, {
      method: 'POST',
      headers: headers(settings),
      body: JSON.stringify(body),
      signal: controller.signal
    })
    if (!response.ok) throw new Error(`Kimi stream gagal: ${await readError(response)}`)
    if (!response.body) throw new Error('Kimi stream gagal: response body kosong')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let carry = ''
    let text = ''
    let refs = []

    const consume = line => {
      const clean = line.trimEnd()
      if (!clean.startsWith('data: ')) return
      const payload = clean.slice(6).trim()
      if (!payload || payload === '[DONE]') return
      let event
      try { event = JSON.parse(payload) } catch { return }
      if (event?.event === 'cmpl' && event?.text) text += String(event.text)
      if (event?.event === 'search_plus' && Array.isArray(event?.refs)) refs = event.refs
      if (event?.event === 'error') throw new Error(`Kimi error: ${event?.message || 'unknown error'}`)
    }

    while (true) {
      const { done, value } = await reader.read()
      carry += decoder.decode(value || new Uint8Array(), { stream: !done })
      const lines = carry.split(/\r?\n/)
      carry = lines.pop() || ''
      for (const line of lines) consume(line)
      if (done) break
    }
    if (carry.trim()) consume(carry)
    if (!text.trim()) throw new Error('Kimi mengembalikan respons kosong')
    return { chatId: String(chatId), text: text.trim(), refs }
  } finally {
    clearTimeout(timer)
  }
}

export async function askKimi(prompt, options = {}) {
  const result = await streamKimiChat(prompt, options)
  return result.text
}

export default { createKimiChat, streamKimiChat, askKimi }
