//---------------------[ LIB: SCRAPE / DOWNLOADER ] -----------------------\\

import axios from 'axios'

export async function downloadBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 30000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36'
    }
  })
  return Buffer.from(res.data)
}

export async function fetchJSON(url, params = {}) {
  const res = await axios.get(url, {
    params,
    timeout: 15000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36',
      'Accept': 'application/json'
    }
  })
  return res.data
}

export default { downloadBuffer, fetchJSON }
