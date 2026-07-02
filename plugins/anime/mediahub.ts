//---------------------[ PLUGIN: ANIME / MEDIA HUB ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import {
  cleanAnimeText,
  truncateAnimeText,
  saveAnimeFlow,
  getAnimeFlow,
  selectFlowItem,
  searchAnimeQuotes,
  searchSamehadaku,
  fetchSamehadakuLatest,
  fetchSamehadakuRelease,
  fetchSamehadakuDetail,
  fetchSamehadakuDownload,
  searchKomikindo,
  fetchKomikindoDetail,
  fetchKomikindoPages,
  searchOploverz,
  fetchOploverzOngoing,
  fetchOploverzEpisodes,
  fetchOploverzDownload,
  searchAnichin,
  fetchAnichinLatest,
  fetchAnichinPopular,
  fetchAnichinEpisodes,
  fetchAnichinDetail,
  fetchAnichinDownload
} from '../../lib/scrape/animeHub.js'

const ownerKey = (ctx: PluginCtx) => `${ctx.sender}:${ctx.jid}`
const fakeQuoted = (ctx: PluginCtx) => ctx.fakeEventCombo || ctx.msg
const trimTitle = (value: unknown, max = 70) => {
  const text = cleanAnimeText(value)
  return text.length > max ? `${text.slice(0, max - 3)}...` : text
}

function parseSelection(ctx: PluginCtx) {
  const token = String(ctx.args[0] || '').trim()
  const index = Number.parseInt(String(ctx.args[1] || ''), 10)
  return { token, index }
}

async function sendButtonSafe(ctx: PluginCtx, build: (button: Button, useImage: boolean) => void, image?: string | null) {
  const attempt = async (useImage: boolean) => {
    const btn = new Button(ctx.sock)
    if (useImage && image) btn.setImage(image)
    build(btn, useImage)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
  try {
    await attempt(Boolean(image))
  } catch (error) {
    if (!image) throw error
    await attempt(false)
  }
}

async function sendSearchList(
  ctx: PluginCtx,
  options: {
    title: string
    body: string
    footer: string
    section: string
    highlight?: string
    rows: Array<{ title: string; description: string; id: string }>
    image?: string | null
    extra?: (button: Button) => void
  }
) {
  await sendButtonSafe(ctx, btn => {
    btn.setTitle(options.title)
    btn.setBody(options.body)
    btn.setFooter(options.footer)
    const visibleRows = options.rows.slice(0, 25)
    if (visibleRows.length) {
      btn.addSelection('乂 𝗣𝗜𝗟𝗜𝗛 𝗛𝗔𝗦𝗜𝗟')
      btn.makeSection(options.section, options.highlight || '')
      for (const row of visibleRows) {
        btn.makeRow('', trimTitle(row.title), trimTitle(row.description, 90), row.id)
      }
    }
    options.extra?.(btn)
  }, options.image)
}

async function sendPagedAnimeFlow(ctx: PluginCtx, token: string, pageInput = 1) {
  const flow: any = getAnimeFlow(token, ownerKey(ctx))
  if (!flow || !Array.isArray(flow.data)) {
    await ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'animemenu'), ctx.msg)
    return
  }

  const pageSize = 25
  const totalPages = Math.max(1, Math.ceil(flow.data.length / pageSize))
  const page = Math.min(Math.max(Number(pageInput) || 1, 1), totalPages)
  const start = (page - 1) * pageSize
  const items = flow.data.slice(start, start + pageSize)
  const meta: any = flow.meta || {}

  let title = '🎞️ 𝗔𝗡𝗜𝗠𝗘 𝗟𝗜𝗦𝗧'
  let body = `> Total item: *${flow.data.length}*\n> Halaman: \`${page}/${totalPages}\``
  let footer = `${ctx.config.botName} • pilihan berlaku 30 menit`
  let section = '✦ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗣𝗜𝗟𝗜𝗛𝗔𝗡'
  let image: string | null = meta.image || null
  let sourceUrl = meta.sourceUrl || ''
  let rows: Array<{ title: string; description: string; id: string }> = []

  if (flow.type === 'same-episodes') {
    const detail = meta.detail || {}
    title = '🎬 𝗦𝗔𝗠𝗘𝗛𝗔𝗗𝗔𝗞𝗨 𝗗𝗘𝗧𝗔𝗜𝗟'
    body =
      `> *${detail.title || meta.title || 'Anime'}*\n\n` +
      `${truncateAnimeText(detail.description || 'Sinopsis belum tersedia.', 560)}\n\n` +
      `╭─〔 ✦ 𝗜𝗡𝗙𝗢 〕\n` +
      `│ ⬡ ʀᴀᴛɪɴɢ : \`${detail.rating || '-'}\`\n` +
      `│ ⬡ ɢᴇɴʀᴇ : ${(detail.genres || []).join(', ') || '-'}\n` +
      `│ ⬡ ᴇᴘɪꜱᴏᴅᴇ : *${flow.data.length}*\n` +
      `│ ⬡ ʜᴀʟᴀᴍᴀɴ : \`${page}/${totalPages}\`\n` +
      `╰────────────⬣`
    footer = 'Pilih episode untuk membuka server stream/download'
    section = '▶️ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗘𝗣𝗜𝗦𝗢𝗗𝗘'
    image = detail.thumbnail || image
    sourceUrl = detail.sourceUrl || sourceUrl
    rows = items.map((ep: any, i: number) => ({
      title: ep.title,
      description: ep.date || 'Buka server episode',
      id: `${ctx.prefix}samehadakuepisode ${token} ${start + i + 1}`
    }))
  } else if (flow.type === 'komik-chapters') {
    const detail = meta.detail || {}
    title = '📚 𝗞𝗢𝗠𝗜𝗞 𝗗𝗘𝗧𝗔𝗜𝗟'
    body =
      `> *${detail.title || meta.title || 'Komik'}*\n\n` +
      `${truncateAnimeText(detail.description || 'Deskripsi belum tersedia.', 560)}\n\n` +
      `╭─〔 ✦ 𝗜𝗡𝗙𝗢 〕\n` +
      `│ ⬡ ᴀᴜᴛʜᴏʀ : ${detail.author || '-'}\n` +
      `│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${detail.status || '-'}\`\n` +
      `│ ⬡ ɢᴇɴʀᴇ : ${(detail.genres || []).join(', ') || '-'}\n` +
      `│ ⬡ ᴄʜᴀᴘᴛᴇʀ : *${flow.data.length}*\n` +
      `│ ⬡ ʜᴀʟᴀᴍᴀɴ : \`${page}/${totalPages}\`\n` +
      `╰────────────⬣`
    footer = 'Pilih chapter untuk membaca halaman langsung di WhatsApp'
    section = '📑 𝗗𝗔𝗙𝗧𝗔𝗥 𝗖𝗛𝗔𝗣𝗧𝗘𝗥'
    image = detail.image || image
    sourceUrl = detail.sourceUrl || sourceUrl
    rows = items.map((chapter: any, i: number) => ({
      title: chapter.title,
      description: 'Baca chapter sekarang',
      id: `${ctx.prefix}komikchapter ${token} ${start + i + 1}`
    }))
  } else if (flow.type === 'oploverz-episodes') {
    const detail = meta.detail || {}
    const info = detail.information || {}
    title = '🍿 𝗢𝗣𝗟𝗢𝗩𝗘𝗥𝗭 𝗗𝗘𝗧𝗔𝗜𝗟'
    body =
      `> *${detail.title || meta.title || 'Anime'}*\n\n` +
      `${truncateAnimeText(detail.synopsis || 'Sinopsis belum tersedia.', 520)}\n\n` +
      `╭─〔 ✦ 𝗜𝗡𝗙𝗢 〕\n` +
      `│ ⬡ ꜱᴛᴀᴛᴜꜱ : ${info.Status || '-'}\n` +
      `│ ⬡ ꜱᴛᴜᴅɪᴏ : ${info.Studio || '-'}\n` +
      `│ ⬡ ɢᴇɴʀᴇ : ${info.Genre || '-'}\n` +
      `│ ⬡ ᴇᴘɪꜱᴏᴅᴇ : *${flow.data.length}*\n` +
      `│ ⬡ ʜᴀʟᴀᴍᴀɴ : \`${page}/${totalPages}\`\n` +
      `╰────────────⬣`
    footer = 'Pilih episode untuk membuka player dan server download'
    section = '▶️ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗘𝗣𝗜𝗦𝗢𝗗𝗘'
    image = detail.cover || image
    sourceUrl = detail.sourceUrl || sourceUrl
    rows = items.map((ep: any, i: number) => ({
      title: ep.title,
      description: 'Stream/download episode',
      id: `${ctx.prefix}oploverzepisode ${token} ${start + i + 1}`
    }))
  } else if (flow.type === 'anichin-episodes') {
    title = '🐉 𝗔𝗡𝗜𝗖𝗛𝗜𝗡 𝗘𝗣𝗜𝗦𝗢𝗗𝗘'
    body =
      `> *${meta.title || 'Donghua'}*\n\n` +
      `> Total episode: *${flow.data.length}*\n` +
      `> Halaman: \`${page}/${totalPages}\`\n\n` +
      `_Pilih episode untuk membuka detail dan server download._`
    footer = `${ctx.config.botName} • Donghua episode list`
    section = '▶️ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗘𝗣𝗜𝗦𝗢𝗗𝗘'
    rows = items.map((ep: any, i: number) => ({
      title: ep.title,
      description: `${ep.subStatus || '-'} • ${ep.releaseDate || '-'}`,
      id: `${ctx.prefix}anichinepisode ${token} ${start + i + 1}`
    }))
  } else {
    await ctx.reply(ctx.sock, ctx.jid, '> ❌ Jenis daftar anime tidak dikenali.', ctx.msg)
    return
  }

  await sendSearchList(ctx, {
    title,
    body,
    footer,
    section,
    rows,
    image,
    extra: btn => {
      if (page > 1) btn.addReply('◀️ 𝗦𝗘𝗕𝗘𝗟𝗨𝗠𝗡𝗬𝗔', `${ctx.prefix}animeflowpage ${token} ${page - 1}`)
      if (page < totalPages) btn.addReply('𝗦𝗘𝗟𝗔𝗡𝗝𝗨𝗧𝗡𝗬𝗔 ▶️', `${ctx.prefix}animeflowpage ${token} ${page + 1}`)
      if (sourceUrl) btn.addUrl('🌐 𝗕𝗨𝗞𝗔 𝗦𝗨𝗠𝗕𝗘𝗥', sourceUrl)
    }
  })
}

async function withLoading(ctx: PluginCtx, task: () => Promise<void>) {
  await ctx.reactLoading()
  try {
    await task()
  } finally {
    await ctx.reactDone()
  }
}

function expiredText(ctx: PluginCtx, command: string) {
  return `> ⏳ *SESI PILIHAN KEDALUWARSA*\n> Jalankan ulang \`${ctx.prefix}${command}\` untuk memuat data terbaru.`
}

const animeQuote: PluginDef = {
  command: 'animequote',
  aliases: ['quotesanime', 'quoteanime'],
  description: 'cari kutipan karakter anime berdasarkan judul atau kata kunci',
  emoji: '💬',
  category: 'anime',
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> 💬 *ANIME QUOTE SEARCH*\n> Gunakan: \`${ctx.prefix}animequote <judul anime>\`\n> Contoh: \`${ctx.prefix}animequote fate\``,
        ctx.msg)
      return
    }

    await withLoading(ctx, async () => {
      const results = (await searchAnimeQuotes(query)).slice(0, 20)
      if (!results.length) {
        await ctx.reply(ctx.sock, ctx.jid, `> 🔎 Tidak ditemukan quote untuk \`${query}\`.`, ctx.msg)
        return
      }
      const token = saveAnimeFlow(ownerKey(ctx), 'anime-quotes', results, { query })
      await sendSearchList(ctx, {
        title: '💬 𝗔𝗡𝗜𝗠𝗘 𝗤𝗨𝗢𝗧𝗘𝗦',
        body: `> 乂 *HASIL PENCARIAN*\n> Kata kunci: \`${query}\`\n> Ditemukan: *${results.length} quote*\n\n_Pilih karakter untuk membaca kutipan lengkap._`,
        footer: `${ctx.config.botName} • quote berlaku 30 menit`,
        section: '✦ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗤𝗨𝗢𝗧𝗘',
        rows: results.map((item, i) => ({
          title: `${item.character} — ${item.anime}`,
          description: `${item.episode} • ${truncateAnimeText(item.quote, 55)}`,
          id: `${ctx.prefix}animequoteview ${token} ${i + 1}`
        }))
      })
    })
  }
}

const animeQuoteView: PluginDef = {
  command: 'animequoteview',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const item: any = selectFlowItem(token, ownerKey(ctx), index, 'anime-quotes')
    if (!item) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'animequote fate'), ctx.msg)

    await sendButtonSafe(ctx, btn => {
      btn.setTitle('💬 𝗔𝗡𝗜𝗠𝗘 𝗤𝗨𝗢𝗧𝗘')
      btn.setBody(
        `> *“${item.quote}”*\n\n` +
        `╭─〔 ✦ 𝗗𝗘𝗧𝗔𝗜𝗟 〕\n` +
        `│ ⬡ ᴋᴀʀᴀᴋᴛᴇʀ : *${item.character}*\n` +
        `│ ⬡ ᴀɴɪᴍᴇ : ${item.anime}\n` +
        `│ ⬡ ᴇᴘɪꜱᴏᴅᴇ : \`${item.episode}\`\n` +
        `╰────────────⬣`
      )
      btn.setFooter(`${ctx.config.botName} • Anime Quote`)
      if (item.link) btn.addUrl('🌐 𝗕𝗨𝗞𝗔 𝗦𝗨𝗠𝗕𝗘𝗥', item.link)
      btn.addReply('🔎 𝗖𝗔𝗥𝗜 𝗟𝗔𝗚𝗜', `${ctx.prefix}animequote`)
    }, item.image)
  }
}

const samehadaku: PluginDef = {
  command: 'samehadaku',
  aliases: ['samehada'],
  description: 'cari anime, episode terbaru, jadwal, dan server tontonan Samehadaku',
  emoji: '🎬',
  category: 'anime',
  async run(ctx: PluginCtx) {
    const input = ctx.text.trim()
    await withLoading(ctx, async () => {
      let results: any[] = []
      let mode = 'search'
      let label = input
      if (!input || ['latest', 'terbaru'].includes(input.toLowerCase())) {
        results = await fetchSamehadakuLatest()
        mode = 'latest'
        label = 'Anime terbaru'
      } else if (['jadwal', 'schedule', 'release'].includes(input.toLowerCase())) {
        results = await fetchSamehadakuRelease()
        mode = 'release'
        label = 'Jadwal rilis'
      } else {
        results = await searchSamehadaku(input)
      }
      results = results.slice(0, 25)
      if (!results.length) return ctx.reply(ctx.sock, ctx.jid, `> 🔎 Tidak ada hasil Samehadaku untuk \`${input || 'terbaru'}\`.`, ctx.msg)

      const token = saveAnimeFlow(ownerKey(ctx), 'same-results', results, { mode, label })
      await sendSearchList(ctx, {
        title: '🎬 𝗦𝗔𝗠𝗘𝗛𝗔𝗗𝗔𝗞𝗨',
        body:
          `> 乂 *ANIME LIBRARY*\n` +
          `> Mode: \`${label}\`\n` +
          `> Hasil: *${results.length} judul*\n\n` +
          `_Pilih judul untuk membuka sinopsis dan daftar episode._`,
        footer: `${ctx.config.botName} • Samehadaku gateway`,
        section: mode === 'release' ? '📅 𝗝𝗔𝗗𝗪𝗔𝗟 𝗥𝗜𝗟𝗜𝗦' : '🎞️ 𝗗𝗔𝗙𝗧𝗔𝗥 𝗔𝗡𝗜𝗠𝗘',
        rows: results.map((item, i) => ({
          title: item.title,
          description: mode === 'release'
            ? `${item.day || '-'} ${item.time || ''} • ⭐ ${item.score || '-'}`
            : `Episode ${item.episode || '-'} • ⭐ ${item.rating || '-'} ${item.release ? `• ${item.release}` : ''}`,
          id: `${ctx.prefix}samehadakudetail ${token} ${i + 1}`
        })),
        image: results[0]?.thumbnail || results[0]?.image,
        extra: btn => {
          btn.addReply('🆕 𝗧𝗘𝗥𝗕𝗔𝗥𝗨', `${ctx.prefix}samehadaku latest`)
          btn.addReply('📅 𝗝𝗔𝗗𝗪𝗔𝗟', `${ctx.prefix}samehadaku jadwal`)
        }
      })
    })
  }
}

const samehadakuDetail: PluginDef = {
  command: 'samehadakudetail',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'same-results')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'samehadaku'), ctx.msg)
    const link = selected.link || selected.url

    await withLoading(ctx, async () => {
      const detail = await fetchSamehadakuDetail(link)
      const episodeToken = saveAnimeFlow(ownerKey(ctx), 'same-episodes', detail.episodes, { detail })
      await sendPagedAnimeFlow(ctx, episodeToken, 1)
    })
  }
}

const samehadakuEpisode: PluginDef = {
  command: 'samehadakuepisode',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'same-episodes')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'samehadaku'), ctx.msg)

    await withLoading(ctx, async () => {
      const result = await fetchSamehadakuDownload(selected.link)
      const serverToken = saveAnimeFlow(ownerKey(ctx), 'same-servers', result.downloads, { title: result.title })
      await sendSearchList(ctx, {
        title: '▶️ 𝗦𝗔𝗠𝗘𝗛𝗔𝗗𝗔𝗞𝗨 𝗦𝗧𝗥𝗘𝗔𝗠',
        body:
          `> *${result.title}*\n\n` +
          `Server tersedia: *${result.downloads.length}*\n` +
          `_Pilih resolusi/server, lalu tekan tombol buka link._`,
        footer: `${ctx.config.botName} • gunakan link secara bertanggung jawab`,
        section: '📡 𝗣𝗜𝗟𝗜𝗛 𝗦𝗘𝗥𝗩𝗘𝗥',
        rows: result.downloads.slice(0, 25).map((server: any, i: number) => ({
          title: server.name,
          description: 'Buka server stream/download',
          id: `${ctx.prefix}samehadakuserver ${serverToken} ${i + 1}`
        })),
        extra: btn => btn.addUrl('🌐 𝗦𝗨𝗠𝗕𝗘𝗥 𝗘𝗣𝗜𝗦𝗢𝗗𝗘', result.link)
      })
    })
  }
}

const samehadakuServer: PluginDef = {
  command: 'samehadakuserver',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const item: any = selectFlowItem(token, ownerKey(ctx), index, 'same-servers')
    if (!item) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'samehadaku'), ctx.msg)
    const btn = new Button(ctx.sock)
    btn.setTitle('📡 𝗦𝗘𝗥𝗩𝗘𝗥 𝗦𝗜𝗔𝗣')
    btn.setBody(`> Server: *${item.name}*\n> Tekan tombol di bawah untuk membuka stream/download.`)
    btn.setFooter(ctx.config.botName)
    btn.addUrl('▶️ 𝗕𝗨𝗞𝗔 𝗦𝗘𝗥𝗩𝗘𝗥', item.link)
    btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗟𝗜𝗡𝗞', item.link)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
}

const komikindo: PluginDef = {
  command: 'komikindo',
  aliases: ['komik', 'mangindo'],
  description: 'cari komik, buka detail, pilih chapter, dan baca halaman langsung',
  emoji: '📚',
  category: 'anime',
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    if (!query) {
      await ctx.reply(ctx.sock, ctx.jid,
        `> 📚 *KOMIKINDO SEARCH*\n> Gunakan: \`${ctx.prefix}komikindo <judul>\`\n> Contoh: \`${ctx.prefix}komikindo solo leveling\``, ctx.msg)
      return
    }
    await withLoading(ctx, async () => {
      const results = (await searchKomikindo(query)).slice(0, 20)
      if (!results.length) return ctx.reply(ctx.sock, ctx.jid, `> 🔎 Komik \`${query}\` tidak ditemukan.`, ctx.msg)
      const token = saveAnimeFlow(ownerKey(ctx), 'komik-results', results, { query })
      await sendSearchList(ctx, {
        title: '📚 𝗞𝗢𝗠𝗜𝗞𝗜𝗡𝗗𝗢',
        body: `> 乂 *KOMIK SEARCH*\n> Query: \`${query}\`\n> Hasil: *${results.length} komik*\n\n_Pilih judul untuk membuka sinopsis dan chapter._`,
        footer: `${ctx.config.botName} • Komik reader`,
        section: '📖 𝗛𝗔𝗦𝗜𝗟 𝗞𝗢𝗠𝗜𝗞',
        rows: results.map((item, i) => ({
          title: item.title,
          description: `${item.type || 'Komik'} • ⭐ ${item.rating || '-'}`,
          id: `${ctx.prefix}komikindodetail ${token} ${i + 1}`
        })),
        image: results[0]?.image
      })
    })
  }
}

const komikindoDetail: PluginDef = {
  command: 'komikindodetail',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'komik-results')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'komikindo'), ctx.msg)
    await withLoading(ctx, async () => {
      const detail = await fetchKomikindoDetail(selected.href)
      const chapterToken = saveAnimeFlow(ownerKey(ctx), 'komik-chapters', detail.chapters, { detail })
      await sendPagedAnimeFlow(ctx, chapterToken, 1)
    })
  }
}

async function sendKomikBatch(ctx: PluginCtx, token: string, page: number) {
  const flow: any = getAnimeFlow(token, ownerKey(ctx), 'komik-pages')
  if (!flow || !Array.isArray(flow.data)) {
    await ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'komikindo'), ctx.msg)
    return
  }
  const pages = flow.data
  const batchSize = 4
  const totalBatches = Math.max(1, Math.ceil(pages.length / batchSize))
  const safePage = Math.min(Math.max(page, 1), totalBatches)
  const start = (safePage - 1) * batchSize
  const batch = pages.slice(start, start + batchSize)

  for (let i = 0; i < batch.length; i++) {
    const current = start + i + 1
    try {
      await ctx.sock.sendMessage(ctx.jid, {
        image: { url: batch[i] },
        caption: `📖 *${flow.meta?.title || 'KOMIK READER'}*\n> Halaman \`${current}/${pages.length}\``
      }, { quoted: i === 0 ? fakeQuoted(ctx) : undefined })
    } catch {
      await ctx.reply(ctx.sock, ctx.jid, `> ⚠️ Gagal memuat halaman ${current}.\n> Link: ${batch[i]}`, ctx.msg)
    }
  }

  const nav = new Button(ctx.sock)
  nav.setTitle('📖 𝗞𝗢𝗠𝗜𝗞 𝗥𝗘𝗔𝗗𝗘𝗥')
  nav.setBody(`> Batch \`${safePage}/${totalBatches}\` selesai dikirim.\n> Total halaman: *${pages.length}*`)
  nav.setFooter(ctx.config.botName)
  if (safePage > 1) nav.addReply('◀️ 𝗦𝗘𝗕𝗘𝗟𝗨𝗠𝗡𝗬𝗔', `${ctx.prefix}komikpage ${token} ${safePage - 1}`)
  if (safePage < totalBatches) nav.addReply('𝗦𝗘𝗟𝗔𝗡𝗝𝗨𝗧𝗡𝗬𝗔 ▶️', `${ctx.prefix}komikpage ${token} ${safePage + 1}`)
  await nav.send(ctx.jid, { quoted: fakeQuoted(ctx) })
}

const komikChapter: PluginDef = {
  command: 'komikchapter',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'komik-chapters')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'komikindo'), ctx.msg)
    await withLoading(ctx, async () => {
      const pages = await fetchKomikindoPages(selected.url)
      if (!pages.length) return ctx.reply(ctx.sock, ctx.jid, '> ❌ Halaman chapter tidak tersedia.', ctx.msg)
      const pageToken = saveAnimeFlow(ownerKey(ctx), 'komik-pages', pages, { title: selected.title, sourceUrl: selected.url })
      await sendKomikBatch(ctx, pageToken, 1)
    })
  }
}

const komikPage: PluginDef = {
  command: 'komikpage',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const token = String(ctx.args[0] || '')
    const page = Number.parseInt(String(ctx.args[1] || '1'), 10) || 1
    await withLoading(ctx, () => sendKomikBatch(ctx, token, page))
  }
}

const oploverz: PluginDef = {
  command: 'oploverz',
  aliases: ['oplover'],
  description: 'cari anime Oploverz, pilih episode, dan buka server streaming',
  emoji: '🍿',
  category: 'anime',
  async run(ctx: PluginCtx) {
    const query = ctx.text.trim()
    await withLoading(ctx, async () => {
      const results = (!query || ['ongoing', 'terbaru'].includes(query.toLowerCase()))
        ? await fetchOploverzOngoing()
        : await searchOploverz(query)
      const visible = results.slice(0, 25)
      if (!visible.length) return ctx.reply(ctx.sock, ctx.jid, `> 🔎 Tidak ada hasil Oploverz untuk \`${query || 'ongoing'}\`.`, ctx.msg)
      const token = saveAnimeFlow(ownerKey(ctx), 'oploverz-results', visible, { query })
      await sendSearchList(ctx, {
        title: '🍿 𝗢𝗣𝗟𝗢𝗩𝗘𝗥𝗭',
        body: `> 乂 *ANIME STREAM HUB*\n> Mode: \`${query || 'ongoing'}\`\n> Hasil: *${visible.length} judul*\n\n_Pilih anime untuk membuka daftar episode._`,
        footer: `${ctx.config.botName} • Oploverz gateway`,
        section: '🎞️ 𝗔𝗡𝗜𝗠𝗘 𝗟𝗜𝗦𝗧',
        rows: visible.map((item, i) => ({
          title: item.title,
          description: `${item.episodes} • ⭐ ${item.rating}`,
          id: `${ctx.prefix}oploverzdetail ${token} ${i + 1}`
        })),
        image: visible[0]?.image,
        extra: btn => btn.addReply('🆕 𝗢𝗡𝗚𝗢𝗜𝗡𝗚', `${ctx.prefix}oploverz ongoing`)
      })
    })
  }
}

const oploverzDetail: PluginDef = {
  command: 'oploverzdetail',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'oploverz-results')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'oploverz'), ctx.msg)
    await withLoading(ctx, async () => {
      const detail = await fetchOploverzEpisodes(selected.link)
      const episodeToken = saveAnimeFlow(ownerKey(ctx), 'oploverz-episodes', detail.episodes, { detail })
      await sendPagedAnimeFlow(ctx, episodeToken, 1)
    })
  }
}

const oploverzEpisode: PluginDef = {
  command: 'oploverzepisode',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'oploverz-episodes')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'oploverz'), ctx.msg)
    await withLoading(ctx, async () => {
      const result = await fetchOploverzDownload(selected.link)
      const links = result.links.slice(0, 25)
      const serverToken = saveAnimeFlow(ownerKey(ctx), 'oploverz-servers', links, { title: result.title })
      await sendSearchList(ctx, {
        title: '▶️ 𝗢𝗣𝗟𝗢𝗩𝗘𝗥𝗭 𝗦𝗧𝗥𝗘𝗔𝗠',
        body: `> *${result.title}*\n\n> Tanggal: \`${result.date || '-'}\`\n> Server: *${links.length}*\n\n_Pilih server atau buka player utama._`,
        footer: `${ctx.config.botName} • Anime streaming gateway`,
        section: '📡 𝗣𝗜𝗟𝗜𝗛 𝗦𝗘𝗥𝗩𝗘𝗥',
        rows: links.map((item: any, i: number) => ({
          title: `${item.host} ${item.resolution}`,
          description: 'Buka link server',
          id: `${ctx.prefix}oploverzserver ${serverToken} ${i + 1}`
        })),
        extra: btn => {
          if (result.iframe) btn.addUrl('▶️ 𝗣𝗟𝗔𝗬𝗘𝗥 𝗨𝗧𝗔𝗠𝗔', result.iframe)
          btn.addUrl('🌐 𝗦𝗨𝗠𝗕𝗘𝗥', result.sourceUrl)
        }
      })
    })
  }
}

const oploverzServer: PluginDef = {
  command: 'oploverzserver',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const item: any = selectFlowItem(token, ownerKey(ctx), index, 'oploverz-servers')
    if (!item) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'oploverz'), ctx.msg)
    const btn = new Button(ctx.sock)
    btn.setTitle('📡 𝗢𝗣𝗟𝗢𝗩𝗘𝗥𝗭 𝗦𝗘𝗥𝗩𝗘𝗥')
    btn.setBody(`> Host: *${item.host}*\n> Resolusi: \`${item.resolution}\``)
    btn.setFooter(ctx.config.botName)
    btn.addUrl('▶️ 𝗕𝗨𝗞𝗔 𝗦𝗘𝗥𝗩𝗘𝗥', item.link)
    btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗟𝗜𝗡𝗞', item.link)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
}

const anichin: PluginDef = {
  command: 'anichin',
  aliases: ['anichon', 'donghua'],
  description: 'cari donghua Anichin, daftar episode, detail, dan server download',
  emoji: '🐉',
  category: 'anime',
  async run(ctx: PluginCtx) {
    const input = ctx.text.trim()
    await withLoading(ctx, async () => {
      let mode = 'search'
      let results: any[]
      if (!input || ['latest', 'terbaru'].includes(input.toLowerCase())) {
        mode = 'latest'
        results = await fetchAnichinLatest()
      } else if (['popular', 'populer'].includes(input.toLowerCase())) {
        mode = 'popular'
        results = await fetchAnichinPopular()
      } else {
        results = await searchAnichin(input)
      }
      const visible = results.slice(0, 25)
      if (!visible.length) return ctx.reply(ctx.sock, ctx.jid, `> 🔎 Tidak ada hasil Anichin untuk \`${input || 'terbaru'}\`.`, ctx.msg)
      const type = mode === 'latest' ? 'anichin-latest' : 'anichin-series'
      const token = saveAnimeFlow(ownerKey(ctx), type, visible, { mode, query: input })
      await sendSearchList(ctx, {
        title: '🐉 𝗔𝗡𝗜𝗖𝗛𝗜𝗡 𝗗𝗢𝗡𝗚𝗛𝗨𝗔',
        body: `> 乂 *DONGHUA LIBRARY*\n> Mode: \`${input || 'latest'}\`\n> Hasil: *${visible.length} judul*\n\n_Pilih judul/episode untuk melanjutkan._`,
        footer: `${ctx.config.botName} • Anichin gateway`,
        section: mode === 'latest' ? '🆕 𝗘𝗣𝗜𝗦𝗢𝗗𝗘 𝗧𝗘𝗥𝗕𝗔𝗥𝗨' : '🐲 𝗗𝗢𝗡𝗚𝗛𝗨𝗔 𝗟𝗜𝗦𝗧',
        rows: visible.map((item, i) => ({
          title: item.title,
          description: mode === 'latest'
            ? `${item.episode || '-'} • ${item.type || 'Donghua'}`
            : `${item.type || 'Donghua'} • ${item.status || item.period || '-'}`,
          id: mode === 'latest'
            ? `${ctx.prefix}anichinepisode ${token} ${i + 1}`
            : `${ctx.prefix}anichinseries ${token} ${i + 1}`
        })),
        image: visible[0]?.image,
        extra: btn => {
          btn.addReply('🆕 𝗧𝗘𝗥𝗕𝗔𝗥𝗨', `${ctx.prefix}anichin latest`)
          btn.addReply('🔥 𝗣𝗢𝗣𝗨𝗟𝗘𝗥', `${ctx.prefix}anichin popular`)
        }
      })
    })
  }
}

const anichinSeries: PluginDef = {
  command: 'anichinseries',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const selected: any = selectFlowItem(token, ownerKey(ctx), index, 'anichin-series')
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'anichin'), ctx.msg)
    await withLoading(ctx, async () => {
      const episodes = await fetchAnichinEpisodes(selected.link)
      const episodeToken = saveAnimeFlow(ownerKey(ctx), 'anichin-episodes', episodes, {
        title: selected.title,
        image: selected.image,
        sourceUrl: selected.link
      })
      await sendPagedAnimeFlow(ctx, episodeToken, 1)
    })
  }
}

const anichinEpisode: PluginDef = {
  command: 'anichinepisode',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const latestSelected: any = selectFlowItem(token, ownerKey(ctx), index, 'anichin-latest')
    const seriesSelected: any = selectFlowItem(token, ownerKey(ctx), index, 'anichin-episodes')
    const selected: any = latestSelected || seriesSelected
    if (!selected) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'anichin'), ctx.msg)
    const link = selected.link || selected.url
    await withLoading(ctx, async () => {
      const [detail, download] = await Promise.all([
        fetchAnichinDetail(link).catch(() => null),
        fetchAnichinDownload(link).catch(() => ({ links: [], sourceUrl: link }))
      ])
      const links = (download?.links || []).slice(0, 25)
      const serverToken = saveAnimeFlow(ownerKey(ctx), 'anichin-servers', links, { title: selected.title })
      await sendSearchList(ctx, {
        title: '🐉 𝗔𝗡𝗜𝗖𝗛𝗜𝗡 𝗗𝗘𝗧𝗔𝗜𝗟',
        body:
          `> *${detail?.title || selected.title}*\n\n` +
          `${truncateAnimeText(detail?.synopsis || 'Sinopsis belum tersedia.', 520)}\n\n` +
          `╭─〔 ✦ 𝗜𝗡𝗙𝗢 〕\n` +
          `│ ⬡ ʀᴀᴛɪɴɢ : \`${detail?.rating || '-'}\`\n` +
          `│ ⬡ ꜱᴛᴜᴅɪᴏ : ${detail?.studio || '-'}\n` +
          `│ ⬡ ɢᴇɴʀᴇ : ${(detail?.genres || []).join(', ') || '-'}\n` +
          `│ ⬡ ꜱᴇʀᴠᴇʀ : *${links.length}*\n` +
          `╰────────────⬣`,
        footer: 'Pilih resolusi/host untuk membuka link',
        section: '📡 𝗗𝗢𝗪𝗡𝗟𝗢𝗔𝗗 𝗦𝗘𝗥𝗩𝗘𝗥',
        rows: links.map((item: any, i: number) => ({
          title: `${item.host} ${item.resolution}`,
          description: 'Buka link server',
          id: `${ctx.prefix}anichinserver ${serverToken} ${i + 1}`
        })),
        image: detail?.thumbnail || selected.image || selected.thumbnail,
        extra: btn => btn.addUrl('🌐 𝗦𝗨𝗠𝗕𝗘𝗥', link)
      })
    })
  }
}

const animeFlowPage: PluginDef = {
  command: 'animeflowpage',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const token = String(ctx.args[0] || '').trim()
    const page = Number.parseInt(String(ctx.args[1] || '1'), 10) || 1
    await withLoading(ctx, () => sendPagedAnimeFlow(ctx, token, page))
  }
}

const anichinServer: PluginDef = {
  command: 'anichinserver',
  category: 'anime',
  hidden: true,
  async run(ctx: PluginCtx) {
    const { token, index } = parseSelection(ctx)
    const item: any = selectFlowItem(token, ownerKey(ctx), index, 'anichin-servers')
    if (!item) return ctx.reply(ctx.sock, ctx.jid, expiredText(ctx, 'anichin'), ctx.msg)
    const btn = new Button(ctx.sock)
    btn.setTitle('📡 𝗔𝗡𝗜𝗖𝗛𝗜𝗡 𝗦𝗘𝗥𝗩𝗘𝗥')
    btn.setBody(`> Host: *${item.host}*\n> Resolusi: \`${item.resolution}\``)
    btn.setFooter(ctx.config.botName)
    btn.addUrl('▶️ 𝗕𝗨𝗞𝗔 𝗦𝗘𝗥𝗩𝗘𝗥', item.link)
    btn.addCopy('📋 𝗦𝗔𝗟𝗜𝗡 𝗟𝗜𝗡𝗞', item.link)
    await btn.send(ctx.jid, { quoted: fakeQuoted(ctx) })
  }
}

export default [
  animeQuote,
  animeQuoteView,
  samehadaku,
  samehadakuDetail,
  samehadakuEpisode,
  samehadakuServer,
  komikindo,
  komikindoDetail,
  komikChapter,
  komikPage,
  oploverz,
  oploverzDetail,
  oploverzEpisode,
  oploverzServer,
  anichin,
  anichinSeries,
  anichinEpisode,
  animeFlowPage,
  anichinServer
]
