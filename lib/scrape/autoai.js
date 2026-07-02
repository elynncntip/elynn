//---------------------[ LIB: AUTOAI CLIENT ] -----------------------\\

import axios from 'axios'
import apiSettings from '../../settings/settings-api.js'

function cleanBase(value, fallback) {
  return String(value || fallback || '').replace(/\/+$/, '')
}

function scalarText(value, depth = 0) {
  if (depth > 8 || value == null) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = scalarText(item, depth + 1)
      if (text) return text
    }
    return ''
  }
  if (typeof value === 'object') {
    const preferred = [
      'content', 'answer', 'response', 'result', 'message', 'text', 'output',
      'completion', 'data', 'reply', 'choices'
    ]
    for (const key of preferred) {
      if (!(key in value)) continue
      const text = scalarText(value[key], depth + 1)
      if (text) return text
    }
    for (const item of Object.values(value)) {
      const text = scalarText(item, depth + 1)
      if (text) return text
    }
  }
  return ''
}

function openAiText(data) {
  const content = data?.choices?.[0]?.message?.content
  if (typeof content === 'string' && content.trim()) return content.trim()
  if (Array.isArray(content)) {
    const joined = content
      .map(item => typeof item === 'string' ? item : item?.text || item?.content || '')
      .filter(Boolean)
      .join('\n')
      .trim()
    if (joined) return joined
  }
  return scalarText(data)
}

function errorDetail(error) {
  const data = error?.response?.data
  return String(
    data?.error?.message || data?.message || data?.error || error?.message || error || 'unknown error'
  ).replace(/\s+/g, ' ').slice(0, 500)
}

export async function askAutoAi(prompt, overrides = {}) {
  const settings = { ...(apiSettings.autoAi || {}), ...overrides }
  const apiKey = String(settings.apiKey || '').trim()
  const apiBase = cleanBase(settings.apiBase, 'https://www.aichixia.xyz/api/v1')
  const model = String(settings.model || 'gpt-5-mini')
  const timeoutMs = Number(settings.timeoutMs || 120000)
  const maxTokens = Number(settings.maxTokens || 1024)
  const temperature = Number(settings.temperature ?? 0.7)

  let primaryError = null
  if (apiKey) {
    try {
      const response = await axios.post(
        `${apiBase}/chat/completions`,
        {
          model,
          messages: [{ role: 'user', content: String(prompt || '') }],
          temperature,
          max_tokens: maxTokens
        },
        {
          timeout: timeoutMs,
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          validateStatus: status => status >= 200 && status < 500
        }
      )

      if (response.status >= 400) {
        throw new Error(`HTTP ${response.status}: ${scalarText(response.data) || 'request ditolak'}`)
      }

      const text = openAiText(response.data)
      if (!text) throw new Error('provider utama mengembalikan jawaban kosong')
      return { text, provider: model, fallback: false }
    } catch (error) {
      primaryError = error
    }
  } else {
    primaryError = new Error('autoAi.apiKey belum diatur')
  }

  const fallbackUrl = String(
    settings.fallbackUrl || 'https://api.lexcode.biz.id/api/ai/claude/4-7-opus'
  ).trim()

  try {
    const response = await axios.get(fallbackUrl, {
      params: { text: String(prompt || '') },
      timeout: Number(settings.fallbackTimeoutMs || timeoutMs),
      headers: { Accept: 'application/json, text/plain;q=0.9, */*;q=0.8' },
      validateStatus: status => status >= 200 && status < 500
    })
    if (response.status >= 400) throw new Error(`HTTP ${response.status}`)
    const text = scalarText(response.data)
    if (!text) throw new Error('fallback mengembalikan jawaban kosong')
    return { text, provider: 'claude-4-7-opus-fallback', fallback: true }
  } catch (fallbackError) {
    throw new Error(
      `provider utama gagal (${errorDetail(primaryError)}); fallback gagal (${errorDetail(fallbackError)})`
    )
  }
}

export default { askAutoAi }
