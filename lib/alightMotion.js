//---------------------[ LIB: ALIGHT MOTION API ] -----------------------\\

import axios from 'axios'
import config from '../settings/settings.js'

function apiConfig() {
  const apiKey = String(config?.alightMotion?.apiKey || '').trim()
  const baseUrl = String(config?.alightMotion?.apiBase || 'https://api.jerexd.my.id/api/am').replace(/\/$/, '')
  if (!apiKey) throw new Error('API key Alight Motion belum diatur di settings/settings-api.js')
  return { apiKey, baseUrl }
}

function apiError(error, fallback) {
  return new Error(error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback)
}

export async function sendAlightVerification(email) {
  const { apiKey, baseUrl } = apiConfig()
  try {
    const response = await axios.get(`${baseUrl}/send`, {
      params: { apikey: apiKey, email },
      timeout: 30000
    })
    if (!response.data?.status) throw new Error(response.data?.message || 'Gagal mengirim verifikasi')
    return response.data
  } catch (error) {
    throw apiError(error, 'Gagal mengirim verifikasi')
  }
}

export async function verifyAlightAccount(email, link) {
  const { apiKey, baseUrl } = apiConfig()
  try {
    const response = await axios.get(`${baseUrl}/verif`, {
      params: { apikey: apiKey, email, link },
      timeout: 30000
    })
    if (!response.data?.status) throw new Error(response.data?.message || 'Gagal memverifikasi akun')
    return response.data
  } catch (error) {
    throw apiError(error, 'Gagal memverifikasi akun')
  }
}

export function formatAlightDuration(duration) {
  if (!duration || duration === '-') return '1 Tahun'
  const map = {
    '1_year': '1 Tahun',
    '1y': '1 Tahun',
    '1 Tahun': '1 Tahun',
    '1_month': '1 Bulan',
    '1m': '1 Bulan',
    '1 Bulan': '1 Bulan'
  }
  return map[String(duration)] || String(duration)
}

export default { sendAlightVerification, verifyAlightAccount, formatAlightDuration }
