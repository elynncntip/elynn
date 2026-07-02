//---------------------[ SCRAPE: ALWAYSCODEX GEMINI PRO ] -----------------------\\

import axios from 'axios'

const client = axios.create({
  baseURL: 'https://api.alwayscodex.my.id',
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
    'User-Agent': 'ElynnBot/1.2'
  }
})

export async function askAlwaysCodexGeminiPro(input) {
  const teks = String(input || '').trim()
  if (!teks) throw new Error('Pertanyaan tidak boleh kosong.')
  if (teks.length > 8_000) throw new Error('Pertanyaan terlalu panjang. Maksimal 8.000 karakter.')

  const response = await client.get('/api/ai/gemini-pro', {
    params: { teks }
  })

  const payload = response?.data
  const result = typeof payload?.result === 'string'
    ? payload.result.trim()
    : ''

  if (!payload?.status || Number(payload?.statusCode) !== 200 || !result) {
    throw new Error(
      payload?.message ||
      payload?.error ||
      'Gemini Pro tidak memberikan respons yang valid.'
    )
  }

  return {
    text: result,
    model: String(payload.model || 'gemini-2.5-pro'),
    input: String(payload.input || teks),
    timestamp: payload.timestamp || null,
    attribution: String(payload.attribution || '@alwayscodex')
  }
}
