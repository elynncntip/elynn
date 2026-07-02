//---------------------[ PLUGIN: UTILITAS / WEATHER CANVAS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createCanvas } from 'canvas'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function rounded(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}
function weatherIcon(main = '') {
  const value = main.toLowerCase()
  if (value.includes('thunder')) return '⛈'
  if (value.includes('rain') || value.includes('drizzle')) return '🌧'
  if (value.includes('cloud')) return '☁'
  if (value.includes('snow')) return '❄'
  if (value.includes('mist') || value.includes('fog') || value.includes('haze')) return '🌫'
  return '☀'
}
function localTime(unix: number, offset: number) {
  if (!unix) return '-'
  return new Date((unix + (offset || 0)) * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
}
function render(data: any) {
  const W = 1280, H = 720
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createLinearGradient(0, 0, W, H)
  gradient.addColorStop(0, '#0c1830'); gradient.addColorStop(0.55, '#173a5e'); gradient.addColorStop(1, '#5a7390')
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.025 + (i % 5) * 0.012})`
    ctx.beginPath(); ctx.arc((i * 137) % W, (i * 83) % H, 20 + (i % 6) * 18, 0, Math.PI * 2); ctx.fill()
  }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 35
  rounded(ctx, 90, 80, 1100, 560, 42); ctx.fillStyle = 'rgba(6,12,24,.68)'; ctx.fill(); ctx.restore()
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; rounded(ctx, 90, 80, 1100, 560, 42); ctx.stroke()

  ctx.fillStyle = '#fff'; ctx.font = '700 46px Sans'; ctx.fillText('ELYNN WEATHER', 145, 155)
  ctx.font = '600 62px Sans'; ctx.fillText(`${weatherIcon(data.weather?.[0]?.main)}  ${data.name || 'Unknown'}`, 145, 245)
  ctx.font = '700 138px Sans'; ctx.fillText(`${Math.round(data.main?.temp ?? 0)}°`, 145, 420)
  ctx.font = '400 32px Sans'; ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillText(String(data.weather?.[0]?.description || '-').toUpperCase(), 150, 475)

  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(660, 145); ctx.lineTo(660, 565); ctx.stroke()
  const rows = [
    ['TERASA', `${Math.round(data.main?.feels_like ?? 0)}°C`],
    ['KELEMBAPAN', `${data.main?.humidity ?? '-'}%`],
    ['TEKANAN', `${data.main?.pressure ?? '-'} hPa`],
    ['ANGIN', `${data.wind?.speed ?? '-'} m/s`],
    ['JARAK PANDANG', data.visibility ? `${(data.visibility / 1000).toFixed(1)} km` : '-'],
    ['MATAHARI TERBIT', localTime(data.sys?.sunrise, data.timezone)],
    ['MATAHARI TERBENAM', localTime(data.sys?.sunset, data.timezone)]
  ]
  let y = 175
  for (const [label, value] of rows) {
    ctx.font = '400 24px Sans'; ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fillText(label, 720, y)
    ctx.font = '700 28px Sans'; ctx.fillStyle = '#fff'; ctx.fillText(value, 720, y + 36)
    y += 68
  }
  ctx.font = '400 20px Sans'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(`Updated ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`, 145, 600)
  return canvas.toBuffer('image/png')
}

const plugin: PluginDef = {
  command: 'weather', aliases: ['cuaca'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗰𝘂𝗮𝗰𝗮 𝗸𝗼𝘁𝗮 𝗱𝗮𝗹𝗮𝗺 𝗸𝗮𝗿𝘁𝘂 𝗰𝗮𝗻𝘃𝗮𝘀 𝗘𝗹𝘆𝗻𝗻', emoji: '🌤️', category: 'utilitas',
  categoryLabel: '𝗨𝗧𝗜𝗟𝗜𝗧𝗔𝗦', categoryEmoji: '🛠️', cooldown: 4000,
  async run(ctx: PluginCtx) {
    const city = ctx.text.trim()
    if (!city) return ctx.reply(ctx.sock, ctx.jid, `🌤️ *ᴡᴇᴀᴛʜᴇʀ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}weather Pekanbaru*`, ctx.msg)
    const cfg = ctx.config?.openWeather || {}
    if (!cfg.apiKey) throw new Error('openWeather.apiKey belum diatur di settings/settings-api.js')
    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get(`${String(cfg.apiBase || 'https://api.openweathermap.org/data/2.5').replace(/\/$/, '')}/weather`, {
        params: { q: city, appid: cfg.apiKey, units: 'metric', lang: 'id' }, timeout: 20000
      })
      const data = response.data
      await ctx.sendImage(ctx.sock, ctx.jid, render(data), `🌤️ *${data.name}, ${data.sys?.country || '-'}* • ${Math.round(data.main?.temp)}°C • ${data.weather?.[0]?.description || '-'}`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴄᴜᴀᴄᴀ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}
export default plugin
