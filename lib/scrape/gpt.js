//---------------------[ LIB: SCRAPE / GPT ] -----------------------\\
// .ai / .gpt memakai Neoxr (o3). AutoAI memakai provider GPT-5 Mini terpisah.

import config from '../../settings/settings.js'

function resolveSettings(overrides = {}) {
  const base = config?.neoxr || {}
  return {
    apiBase: String(overrides.apiBase ?? base.apiBase ?? 'https://api.neoxr.eu/api').replace(/\/$/, ''),
    apiKey: String(overrides.apiKey ?? base.apiKey ?? '').trim(),
    timeoutMs: Number(overrides.timeoutMs ?? 60000)
  }
}

export async function askGPT(prompt, options = {}) {
  const settings = resolveSettings(options)
  if (!settings.apiKey) throw new Error('Elynn AI (GPT) error: Neoxr apiKey belum diatur pada settings/settings-api.js (neoxr.apiKey)')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), settings.timeoutMs)
  try {
    const url = `${settings.apiBase}/o3?q=${encodeURIComponent(String(prompt || ''))}&apikey=${encodeURIComponent(settings.apiKey)}`
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`GPT scrape gagal: ${response.status} ${response.statusText}`)
    const data = await response.json().catch(() => null)
    if (!data || data.status === false) {
      throw new Error(`GPT scrape gagal: ${data?.msg || data?.message || 'response tidak valid'}`)
    }
    const text = data?.data?.message ?? data?.data?.response ?? data?.data
    if (!text || !String(text).trim()) throw new Error('GPT scrape gagal: respons kosong')
    return String(text).trim()
  } catch (error) {
    throw new Error(`Elynn AI (GPT) error: ${error?.message || String(error)}`)
  } finally {
    clearTimeout(timer)
  }
}

export default { askGPT }


