//---------------------[ PLUGIN: BIZSTORE / BUYVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { fetchDigitalOceanCatalog } from '../../database/vps.js'
import { getStoreSession, updateStoreSession, clearStoreSession } from '../../database/storeSessions.js'
import { createStoreCheckout, rupiah } from '../../lib/storeRuntime.js'

const PAGE_SIZE = 10

function page(value: string) {
  return Math.max(1, Number.parseInt(value || '1', 10) || 1)
}

function paginate<T>(values: T[], requested: number) {
  const totalPages = Math.max(1, Math.ceil(values.length / PAGE_SIZE))
  const safe = Math.min(totalPages, requested)
  return { items: values.slice((safe - 1) * PAGE_SIZE, safe * PAGE_SIZE), page: safe, totalPages }
}

function validHostname(value: string) {
  return value.length <= 63 && /^(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(value)
}

function sellPrice(ctx: PluginCtx, size: any) {
  const usd = Number(size?.price_monthly ?? size?.monthly_price ?? 0)
  const rate = Math.max(1, Number(ctx.config?.store?.digitalOceanUsdRate || 17000))
  const markup = Math.max(0, Number(ctx.config?.store?.vpsMarkupPercent || 25))
  return Math.ceil(usd * rate * (1 + markup / 100) / 1000) * 1000
}

async function sendSizes(ctx: PluginCtx, catalog: any, requested = 1) {
  const sizes = [...catalog.sizes].sort((a: any, b: any) => Number(a.price_monthly || 0) - Number(b.price_monthly || 0))
  const paged = paginate(sizes, requested)
  const button = new Button(ctx.sock)
  button.setTitle('🖥️ 𝗕𝗨𝗬 𝗩𝗣𝗦').setBody(`Pilih spesifikasi VPS dari katalog DigitalOcean live. Harga jual mencakup kurs dan markup toko. Halaman ${paged.page}/${paged.totalPages}.`).setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗦𝗽𝗲𝗰').makeSection('𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻 𝗦𝗶𝘇𝗲𝘀')
  for (const size of paged.items as any[]) button.makeRow(`${size.memory} MB • ${size.vcpus} vCPU`, size.slug, `${rupiah(sellPrice(ctx, size))} • ${size.disk} GB disk`, `${ctx.prefix}buyvps size ${size.slug}`)
  if (paged.page > 1) button.addReply('⬅ SEBELUMNYA', `${ctx.prefix}buyvps sizes ${paged.page - 1}`)
  if (paged.page < paged.totalPages) button.addReply('BERIKUTNYA ➡', `${ctx.prefix}buyvps sizes ${paged.page + 1}`)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

async function sendRegions(ctx: PluginCtx, catalog: any, actor: string, requested = 1) {
  const session = getStoreSession(actor, 'vps')
  const size = catalog.sizes.find((item: any) => item.slug === session?.size)
  if (!size || !session?.hostname) throw new Error(`Pilih spec dan hostname dulu lewat ${ctx.prefix}buyvps`)
  const allowed = new Set(Array.isArray(size.regions) ? size.regions : [])
  const regions = catalog.regions.filter((region: any) => !allowed.size || allowed.has(region.slug))
  const paged = paginate(regions, requested)
  const button = new Button(ctx.sock)
  button.setTitle('🌍 𝗣𝗜𝗟𝗜𝗛 𝗥𝗘𝗚𝗜𝗢𝗡').setBody(`Hostname: *${session.hostname}*\nSpec: *${size.slug}*\nHalaman ${paged.page}/${paged.totalPages}`).setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗥𝗲𝗴𝗶𝗼𝗻').makeSection('𝗥𝗲𝗴𝗶𝗼𝗻 𝗧𝗲𝗿𝘀𝗲𝗱𝗶𝗮')
  for (const region of paged.items as any[]) button.makeRow('REGION', region.name || region.slug, (region.features || []).slice(0, 4).join(', '), `${ctx.prefix}buyvps region ${region.slug}`)
  if (paged.page > 1) button.addReply('⬅ SEBELUMNYA', `${ctx.prefix}buyvps regions ${paged.page - 1}`)
  if (paged.page < paged.totalPages) button.addReply('BERIKUTNYA ➡', `${ctx.prefix}buyvps regions ${paged.page + 1}`)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

async function sendImages(ctx: PluginCtx, catalog: any, actor: string, requested = 1) {
  const session = getStoreSession(actor, 'vps')
  if (!session?.size || !session?.hostname || !session?.region) throw new Error(`Lengkapi spec, hostname, dan region lewat ${ctx.prefix}buyvps`)
  const images = catalog.images.filter((image: any) => !Array.isArray(image.regions) || !image.regions.length || image.regions.includes(session.region))
    .sort((a: any, b: any) => String(a.distribution).localeCompare(String(b.distribution)) || String(a.name).localeCompare(String(b.name)))
  const paged = paginate(images, requested)
  const button = new Button(ctx.sock)
  button.setTitle('💿 𝗣𝗜𝗟𝗜𝗛 𝗢𝗦').setBody(`Region: *${session.region}*\nHalaman ${paged.page}/${paged.totalPages}`).setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗢𝗦').makeSection('𝗗𝗶𝘀𝘁𝗿𝗶𝗯𝘂𝘁𝗶𝗼𝗻 𝗜𝗺𝗮𝗴𝗲𝘀')
  for (const image of paged.items as any[]) button.makeRow(image.distribution || 'Linux', image.slug, image.name || '', `${ctx.prefix}buyvps image ${image.slug}`)
  if (paged.page > 1) button.addReply('⬅ SEBELUMNYA', `${ctx.prefix}buyvps images ${paged.page - 1}`)
  if (paged.page < paged.totalPages) button.addReply('BERIKUTNYA ➡', `${ctx.prefix}buyvps images ${paged.page + 1}`)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

const plugin: PluginDef = {
  command: 'buyvps', aliases: ['belivps'], description: '𝗺𝗲𝗺𝗯𝗲𝗹𝗶 𝗩𝗣𝗦 𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻', emoji: '☁️', category: 'bizstore', cooldown: 3000,
  async run(ctx: PluginCtx) {
    const actor = await ctx.normalizeLid(ctx.sender)
    const step = String(ctx.args[0] || '').toLowerCase()
    const value = String(ctx.args.slice(1).join(' ') || '').trim()
    try {
      const catalog = await fetchDigitalOceanCatalog()
      if (!step || step === 'sizes') return sendSizes(ctx, catalog, page(value))
      if (step === 'size') {
        const size = catalog.sizes.find((item: any) => item.slug === value)
        if (!size) return ctx.reply(ctx.sock, ctx.jid, 'Spec VPS tidak tersedia.', ctx.msg)
        updateStoreSession(actor, 'vps', { size: size.slug, price: sellPrice(ctx, size), hostname: null, region: null, image: null })
        return ctx.reply(ctx.sock, ctx.jid, `Spec *${size.slug}* dipilih (${rupiah(sellPrice(ctx, size))}).\nLanjut: \`${ctx.prefix}buyvps hostname nama-server\``, ctx.msg)
      }
      if (step === 'hostname') {
        const hostname = value.toLowerCase()
        if (!validHostname(hostname)) return ctx.reply(ctx.sock, ctx.jid, 'Hostname tidak valid. Contoh: toko-vps-01', ctx.msg)
        const session = getStoreSession(actor, 'vps')
        if (!session?.size) return ctx.reply(ctx.sock, ctx.jid, `Pilih spec dulu lewat \`${ctx.prefix}buyvps\`.`, ctx.msg)
        updateStoreSession(actor, 'vps', { hostname, region: null, image: null })
        return sendRegions(ctx, catalog, actor, 1)
      }
      if (step === 'regions') return sendRegions(ctx, catalog, actor, page(value))
      if (step === 'region') {
        const session = getStoreSession(actor, 'vps')
        const size = catalog.sizes.find((item: any) => item.slug === session?.size)
        const region = catalog.regions.find((item: any) => item.slug === value)
        const allowed = new Set(Array.isArray(size?.regions) ? size.regions : [])
        if (!size || !region || (allowed.size && !allowed.has(region.slug))) return ctx.reply(ctx.sock, ctx.jid, 'Region tidak tersedia untuk spec terpilih.', ctx.msg)
        updateStoreSession(actor, 'vps', { region: region.slug, image: null })
        return sendImages(ctx, catalog, actor, 1)
      }
      if (step === 'images') return sendImages(ctx, catalog, actor, page(value))
      if (step === 'image') {
        const session = getStoreSession(actor, 'vps')
        const image = catalog.images.find((item: any) => item.slug === value)
        if (!session?.size || !session?.hostname || !session?.region || !image) return ctx.reply(ctx.sock, ctx.jid, `Ulangi alur lewat \`${ctx.prefix}buyvps\`.`, ctx.msg)
        if (Array.isArray(image.regions) && image.regions.length && !image.regions.includes(session.region)) return ctx.reply(ctx.sock, ctx.jid, 'OS tidak tersedia di region terpilih.', ctx.msg)
        const payload = { size: session.size, hostname: session.hostname, region: session.region, image: image.slug }
        const price = Number(session.price || 0)
        clearStoreSession(actor)
        await createStoreCheckout(ctx, { type: 'vps', amount: price, payload })
        return
      }
      return ctx.reply(ctx.sock, ctx.jid, `Mulai lewat \`${ctx.prefix}buyvps\`.`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `❌ Gagal membuka alur VPS: ${error.message}`, ctx.msg)
    }
  }
}
export default plugin
