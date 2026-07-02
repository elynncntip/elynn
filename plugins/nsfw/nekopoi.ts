//---------------------[ PLUGIN: NSFW / NEKOPOI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getRegistration } from '../../database/register.js'
import {
  searchNekopoi,
  fetchNekopoiDetail,
  saveNekopoiSearch,
  getNekopoiSearchResult,
  verifyAdultSession,
  isAdultSessionVerified
} from '../../lib/scrape/nekopoi.js'

const sessionKey = (ctx: PluginCtx) => `${ctx.jid}:${ctx.sender}`
const fakeQuoted = (ctx: PluginCtx) => ctx.fakeEventCombo || ctx.msg

function trim(value: unknown, max = 72) {
  const text = String(value || '').trim()
  return text.length > max ? `${text.slice(0, max - 3)}...` : text
}

function encodeQuery(value: string) {
  return Buffer.from(value, 'utf8').toString('base64url')
}

function decodeQuery(value: string) {
  try { return Buffer.from(value || '', 'base64url').toString('utf8') } catch { return '' }
}

async function sendAgeGate(ctx: PluginCtx, query: string) {
  const registration = getRegistration(ctx.sender)
  const age = Number(registration?.age)
  if (Number.isFinite(age) && age < 18) {
    await ctx.reply(ctx.sock, ctx.jid,
      '> ⛔ *AKSES DITOLAK*\n> Data registrasi menunjukkan usia pengguna belum mencapai 18 tahun.',
      ctx.msg)
    return
  }

  const btn = new Button(ctx.sock)
  btn.setTitle('🔞 𝗩𝗘𝗥𝗜𝗙𝗜𝗞𝗔𝗦𝗜 𝗨𝗦𝗜𝗔')
  btn.setBody(
    '> Fitur ini hanya untuk pengguna berusia *18 tahun ke atas*.\n\n' +
    'Dengan melanjutkan, kamu menyatakan telah cukup umur dan bertanggung jawab atas penggunaan fitur ini.\n\n' +
    '_Konten yang mengindikasikan anak di bawah umur, paksaan, inses, atau kekerasan seksual diblokir otomatis._'
  )
  btn.setFooter(`${ctx.config.botName} • akses berlaku 12 jam`)
  btn.addReply('✅ 𝗦𝗔𝗬𝗔 𝟭𝟴+', `${ctx.prefix}nekopoiconfirm ${encodeQuery(query)}`)
  btn.addReply('✖️ 𝗕𝗔𝗧𝗔𝗟', `${ctx.prefix}nsfwmenu`)
  await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
}

async function runSearch(ctx: PluginCtx, query: string) {
  const cleanQuery = query.trim()
  if (!cleanQuery) {
    const btn = new Button(ctx.sock)
    btn.setTitle('🔞 𝗡𝗘𝗞𝗢𝗣𝗢𝗜 𝗦𝗘𝗔𝗥𝗖𝗛')
    btn.setBody(
      '> 乂 *CARI KONTEN DEWASA*\n\n' +
      `Ketik kata kunci setelah command:\n\`${ctx.prefix}nekopoi <kata kunci>\`\n\n` +
      `Contoh:\n\`${ctx.prefix}nekopoi vanilla\`\n\n` +
      '_Hanya hasil yang lolos filter keamanan yang akan ditampilkan._'
    )
    btn.setFooter(`${ctx.config.botName} • private only • 18+`)
    btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗖𝗢𝗡𝗧𝗢𝗛', `${ctx.prefix}nekopoi vanilla`)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
    return
  }

  await ctx.reactLoading()
  try {
    const results = (await searchNekopoi(cleanQuery)).slice(0, 20)
    if (!results.length) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> 🔎 *TIDAK DITEMUKAN*\n> Tidak ada hasil aman untuk \`${cleanQuery}\`.`,
        ctx.msg)
      return
    }

    saveNekopoiSearch(sessionKey(ctx), results)
    const btn = new Button(ctx.sock)
    btn.setTitle('🔞 𝗡𝗘𝗞𝗢𝗣𝗢𝗜 𝗦𝗘𝗔𝗥𝗖𝗛')
    btn.setBody(
      `> 乂 *HASIL PENCARIAN*\n` +
      `> Query: \`${cleanQuery}\`\n` +
      `> Ditemukan: *${results.length} judul*\n\n` +
      '_Pilih judul untuk membuka poster dan server streaming._'
    )
    btn.setFooter(`${ctx.config.botName} • hasil berlaku 15 menit • 18+`)
    btn.addSelection('乂 𝗣𝗜𝗟𝗜𝗛 𝗝𝗨𝗗𝗨𝗟')
    btn.makeSection('🔞 𝗛𝗔𝗦𝗜𝗟 𝗔𝗠𝗔𝗡', '18+')
    results.forEach((item, index) => {
      btn.makeRow('', trim(item.title), `Hasil ${index + 1} • buka detail`, `${ctx.prefix}nekopoiselect ${index + 1}`)
    })
    btn.addReply('🔎 𝗖𝗔𝗥𝗜 𝗟𝗔𝗚𝗜', `${ctx.prefix}nekopoi`)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  } finally {
    await ctx.reactDone()
  }
}

const nekopoi: PluginDef = {
  command: 'nekopoi',
  description: 'pencarian konten dewasa dengan hasil interaktif dan filter keamanan',
  emoji: '🔞',
  category: 'nsfw',
  isPrivate: true,
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!isAdultSessionVerified(sessionKey(ctx))) {
      await sendAgeGate(ctx, query)
      return
    }
    await runSearch(ctx, query)
  }
}

const confirm: PluginDef = {
  command: 'nekopoiconfirm',
  category: 'nsfw',
  hidden: true,
  isPrivate: true,
  async run(ctx: PluginCtx) {
    const registration = getRegistration(ctx.sender)
    const age = Number(registration?.age)
    if (Number.isFinite(age) && age < 18) {
      await ctx.reply(ctx.sock, ctx.jid, '> ⛔ Usia terdaftar belum mencapai 18 tahun.', ctx.msg)
      return
    }
    verifyAdultSession(sessionKey(ctx))
    const query = decodeQuery(String(ctx.args[0] || ''))
    await runSearch(ctx, query)
  }
}

const select: PluginDef = {
  command: 'nekopoiselect',
  category: 'nsfw',
  hidden: true,
  isPrivate: true,
  async run(ctx: PluginCtx) {
    if (!isAdultSessionVerified(sessionKey(ctx))) {
      await sendAgeGate(ctx, '')
      return
    }

    const index = Number.parseInt(String(ctx.args[0] || ''), 10)
    const selected: any = getNekopoiSearchResult(sessionKey(ctx), index)
    if (!selected) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> ⏳ *HASIL KEDALUWARSA*\n> Cari ulang dengan \`${ctx.prefix}nekopoi <kata kunci>\`.`,
        ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const detail = await fetchNekopoiDetail(selected.url)
      const send = async (usePoster: boolean) => {
        const btn = new Button(ctx.sock)
        if (usePoster && detail.poster) btn.setImage(detail.poster)
        btn.setTitle('🔞 𝗡𝗘𝗞𝗢𝗣𝗢𝗜 𝗗𝗘𝗧𝗔𝗜𝗟')
        btn.setBody(
          `> *${detail.title}*\n\n` +
          `${detail.description || '_Deskripsi tidak tersedia._'}\n\n` +
          `╭─〔 ✦ 𝗦𝗧𝗥𝗘𝗔𝗠 〕\n` +
          `│ ⬡ ꜱᴇʀᴠᴇʀ : *${detail.iframes.length}*\n` +
          `│ ⬡ ᴀᴋꜱᴇꜱ : \`18+ PRIVATE\`\n` +
          `╰────────────⬣`
        )
        btn.setFooter(`${ctx.config.botName} • gunakan secara bertanggung jawab`)
        detail.iframes.slice(0, 3).forEach((url, i) => btn.addUrl(`▶️ 𝗦𝗘𝗥𝗩𝗘𝗥 ${i + 1}`, url))
        btn.addUrl('🌐 𝗦𝗨𝗠𝗕𝗘𝗥', detail.sourceUrl)
        btn.addReply('🔎 𝗖𝗔𝗥𝗜 𝗟𝗔𝗚𝗜', `${ctx.prefix}nekopoi`)
        await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
      }
      try { await send(Boolean(detail.poster)) } catch (error) {
        if (!detail.poster) throw error
        await send(false)
      }
    } finally {
      await ctx.reactDone()
    }
  }
}

export default [nekopoi, confirm, select]
