//---------------------[ LIB: SCRAPE / YTPLAY ] -----------------------\\

import YouTube from 'youtube-sr'
import ytdl from '@distube/ytdl-core'

export async function searchYoutube(query) {
  const YT = YouTube.default || YouTube
  const hasil = await YT.search(query, { limit: 1, type: 'video', safeSearch: false })
  if (!hasil || hasil.length === 0) return null
  const video = hasil[0]
  return {
    url: `https://www.youtube.com/watch?v=${video.id}`,
    id: video.id,
    title: video.title,
    channel: video.channel?.name || 'Unknown',
    durationFormatted: video.durationFormatted || '00:00',
    views: video.views || 0,
    uploadedAt: video.uploadedAt || '-',
    thumbnail: video.thumbnail?.url || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`
  }
}

export async function downloadYoutubeAudio(url) {
  if (!ytdl.validateURL(url)) throw new Error('URL YouTube tidak valid')

  const info = await ytdl.getInfo(url)
  const formatAudio = ytdl.chooseFormat(info.formats, { quality: 'highestaudio', filter: 'audioonly' })
  if (!formatAudio) throw new Error('Format audio tidak ditemukan untuk video ini')

  return await new Promise((resolve, reject) => {
    const potongan = []
    const stream = ytdl.downloadFromInfo(info, { format: formatAudio })
    stream.on('data', (chunk) => potongan.push(chunk))
    stream.on('end', () => resolve(Buffer.concat(potongan)))
    stream.on('error', (err) => reject(err))
  })
}

export default { searchYoutube, downloadYoutubeAudio }
