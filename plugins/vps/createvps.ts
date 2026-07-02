//---------------------[ PLUGIN: VPS / CREATEVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import {
  clearVpsSession,
  createDroplet,
  fetchDigitalOceanCatalog,
  formatDigitalOceanError,
  getDigitalOceanSshKeyIds,
  getDroplet,
  getVpsSession,
  publicIpv4,
  updateVpsSession,
  waitForDroplet
} from '../../database/vps.js'

const PAGE_SIZE = 10

function validHostname(value: string) {
  return value.length <= 63 && /^(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(value)
}

function pageNumber(value: string) {
  return Math.max(1, Number.parseInt(value || '1', 10) || 1)
}

function slicePage<T>(values: T[], page: number) {
  const totalPages = Math.max(1, Math.ceil(values.length / PAGE_SIZE))
  const safePage = Math.min(totalPages, Math.max(1, page))
  return { items: values.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), page: safePage, totalPages }
}

function addPageButtons(button: Button, ctx: PluginCtx, route: string, page: number, totalPages: number) {
  if (page > 1) button.addReply('⬅ 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `${ctx.prefix}createvps ${route} ${page - 1}`)
  if (page < totalPages) button.addReply('𝗕𝗲𝗿𝗶𝗸𝘂𝘁𝗻𝘆𝗮 ➡', `${ctx.prefix}createvps ${route} ${page + 1}`)
}

async function allowed(ctx: PluginCtx) {
  const sender = await ctx.normalizeLid(ctx.sender)
  return isSeller(sender) || isSeller(ctx.sender)
}

async function sendSizePage(ctx: PluginCtx, catalog: any, requestedPage = 1) {
  const sizes = [...catalog.sizes]
    .sort((a: any, b: any) => Number(a.price_monthly ?? a.monthly_price ?? 0) - Number(b.price_monthly ?? b.monthly_price ?? 0))
  const { items, page, totalPages } = slicePage(sizes, requestedPage)
  const button = new Button(ctx.sock)
  button.setTitle('💎 𝗖𝗥𝗘𝗔𝗧𝗘 𝗩𝗣𝗦')
    .setBody(`ᴘɪʟɪʜ ꜱᴘᴇᴄ ʟɪᴠᴇ ᴅᴀʀɪ ᴀᴘɪ ᴅɪɢɪᴛᴀʟᴏᴄᴇᴀɴ.\nʜᴀʟᴀᴍᴀɴ *${page}/${totalPages}*`)
    .setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗥𝗔𝗠 / 𝗦𝗽𝗲𝗰').makeSection('𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻 𝗦𝗶𝘇𝗲𝘀')
  for (const size of items) {
    button.makeRow(`${size.memory} 𝗠𝗕 • ${size.vcpus} 𝘃𝗖𝗣𝗨`, size.slug, `$${size.price_monthly ?? size.monthly_price ?? '-'} / 𝗯𝘂𝗹𝗮𝗻`, `${ctx.prefix}createvps size ${size.slug}`)
  }
  addPageButtons(button, ctx, 'sizes', page, totalPages)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

async function sendRegionPage(ctx: PluginCtx, catalog: any, actor: string, requestedPage = 1) {
  const session = getVpsSession(actor)
  const size = catalog.sizes.find((item: any) => item.slug === session?.size)
  if (!size) throw new Error(`Pilih spec dulu lewat ${ctx.prefix}createvps`)
  const allowedRegions = new Set(Array.isArray(size.regions) ? size.regions : [])
  const regions: any[] = catalog.regions.filter((region: any) => !allowedRegions.size || allowedRegions.has(region.slug))
  const { items, page, totalPages } = slicePage<any>(regions, requestedPage)
  const button = new Button(ctx.sock)
  button.setTitle('🌍 𝗣𝗜𝗟𝗜𝗛 𝗥𝗘𝗚𝗜𝗢𝗡')
    .setBody(`ꜱᴘᴇᴄ: *${size.slug}* • ${size.memory} ᴍʙ • ${size.vcpus} ᴠᴄᴘᴜ\nʜᴀʟᴀᴍᴀɴ *${page}/${totalPages}*`)
    .setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗥𝗲𝗴𝗶𝗼𝗻').makeSection('𝗥𝗲𝗴𝗶𝗼𝗻 𝗔𝗸𝘁𝗶𝗳')
  for (const region of items) {
    button.makeRow(region.name || region.slug, region.slug, (region.features || []).slice(0, 4).join(', '), `${ctx.prefix}createvps region ${region.slug}`)
  }
  addPageButtons(button, ctx, 'regions', page, totalPages)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

async function sendImagePage(ctx: PluginCtx, catalog: any, actor: string, requestedPage = 1) {
  const session = getVpsSession(actor)
  if (!session?.size || !session?.region) throw new Error(`Pilih spec dan region dulu lewat ${ctx.prefix}createvps`)
  const images: any[] = catalog.images
    .filter((image: any) => !Array.isArray(image.regions) || !image.regions.length || image.regions.includes(session.region))
    .sort((a: any, b: any) => String(a.distribution).localeCompare(String(b.distribution)) || String(a.name).localeCompare(String(b.name)))
  const { items, page, totalPages } = slicePage<any>(images, requestedPage)
  const button = new Button(ctx.sock)
  button.setTitle('💿 𝗣𝗜𝗟𝗜𝗛 𝗢𝗦 / 𝗜𝗠𝗔𝗚𝗘')
    .setBody(`ʀᴇɢɪᴏɴ: *${session.region}*\nʜᴀʟᴀᴍᴀɴ *${page}/${totalPages}*`)
    .setFooter(ctx.config.botName)
    .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗢𝗦').makeSection('𝗗𝗶𝘀𝘁𝗿𝗶𝗯𝘂𝘁𝗶𝗼𝗻 𝗜𝗺𝗮𝗴𝗲𝘀')
  for (const image of items) {
    button.makeRow(image.distribution || '𝗟𝗶𝗻𝘂𝘅', image.slug, image.name || image.description || '', `${ctx.prefix}createvps image ${image.slug}`)
  }
  addPageButtons(button, ctx, 'images', page, totalPages)
  await button.send(ctx.jid, { quoted: ctx.msg })
}

const plugin: PluginDef = {
  command: 'createvps',
  aliases: ['cvps'],
  description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗩𝗣𝗦 𝗗𝗶𝗴𝗶𝘁𝗮𝗹𝗢𝗰𝗲𝗮𝗻 𝗹𝗲𝘄𝗮𝘁 𝗽𝗶𝗹𝗶𝗵𝗮𝗻 𝗶𝗻𝘁𝗲𝗿𝗮𝗸𝘁𝗶𝗳',
  emoji: '💎',
  category: 'vps',
  categoryLabel: '𝗩𝗣𝗦',
  categoryEmoji: '🖥️',
  isPremium: true,
  cooldown: 5000,
  async run(ctx: PluginCtx) {
    if (!(await allowed(ctx))) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ᴠᴘꜱ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const actor = await ctx.normalizeLid(ctx.sender)
    const step = String(ctx.args[0] || '').toLowerCase()
    const value = String(ctx.args.slice(1).join(' ') || '').trim()
    try {
      const catalog = await fetchDigitalOceanCatalog()
      if (!step || step === 'sizes') return sendSizePage(ctx, catalog, pageNumber(value))
      if (step === 'regions') return sendRegionPage(ctx, catalog, actor, pageNumber(value))
      if (step === 'images') return sendImagePage(ctx, catalog, actor, pageNumber(value))

      if (step === 'size') {
        const size = catalog.sizes.find((item: any) => item.slug === value)
        if (!size) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱɪᴢᴇ ꜱʟᴜɢ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ.', ctx.msg)
        updateVpsSession(actor, { size: size.slug, region: null, image: null, createdDropletId: null, hostname: null })
        return sendRegionPage(ctx, catalog, actor, 1)
      }

      if (step === 'region') {
        const session = getVpsSession(actor)
        const size = catalog.sizes.find((item: any) => item.slug === session?.size)
        if (!size) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴘɪʟɪʜ ꜱᴘᴇᴄ ᴅᴜʟᴜ ʟᴇᴡᴀᴛ \`${ctx.prefix}createvps\`.`, ctx.msg)
        const region = catalog.regions.find((item: any) => item.slug === value)
        const allowedRegions = new Set(Array.isArray(size.regions) ? size.regions : [])
        if (!region || (allowedRegions.size && !allowedRegions.has(region.slug))) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʀᴇɢɪᴏɴ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ ᴜɴᴛᴜᴋ ꜱᴘᴇᴄ ᴛᴇʀᴘɪʟɪʜ.', ctx.msg)
        updateVpsSession(actor, { region: region.slug, image: null, createdDropletId: null, hostname: null })
        return sendImagePage(ctx, catalog, actor, 1)
      }

      if (step === 'image') {
        const session = getVpsSession(actor)
        if (!session?.size || !session?.region) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴜʟᴀɴɢɪ ᴀʟᴜʀ ᴅᴀʀɪ \`${ctx.prefix}createvps\`.`, ctx.msg)
        const image = catalog.images.find((item: any) => item.slug === value)
        const imageAllowed = image && (!Array.isArray(image.regions) || !image.regions.length || image.regions.includes(session.region))
        if (!imageAllowed) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɪᴍᴀɢᴇ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ ᴅɪ ʀᴇɢɪᴏɴ ᴛᴇʀᴘɪʟɪʜ.', ctx.msg)
        updateVpsSession(actor, { image: image.slug, createdDropletId: null, hostname: null })
        return ctx.reply(ctx.sock, ctx.jid, `乂 *ʟᴀɴɢᴋᴀʜ ᴛᴇʀᴀᴋʜɪʀ*\n\n⬡ ᴋɪʀɪᴍ: \`${ctx.prefix}createvps hostname nama-server\`\n⬡ ʜᴏꜱᴛɴᴀᴍᴇ ʜᴀɴʏᴀ ʜᴜʀᴜꜰ, ᴀɴɢᴋᴀ, ᴅᴀɴ ᴛᴀɴᴅᴀ ᴍɪɴᴜꜱ.\n⬡ ꜱꜱʜ ᴋᴇʏ ᴡᴀᴊɪʙ ꜱᴜᴅᴀʜ ᴅɪɪꜱɪ ᴘᴀᴅᴀ ᴄᴏɴꜰɪɢ.ᴅɪɢɪᴛᴀʟᴏᴄᴇᴀɴ.ꜱꜱʜᴋᴇʏɪᴅꜱ ᴅɪ ꜱᴇᴛᴛɪɴɢꜱ.ᴊꜱ.`, ctx.msg)
      }

      if (step === 'hostname') {
        const hostname = value.toLowerCase()
        if (!validHostname(hostname)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʜᴏꜱᴛɴᴀᴍᴇ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ. ᴄᴏɴᴛᴏʜ: `elynn-vps-01`.', ctx.msg)
        const session = getVpsSession(actor)
        if (!session?.size || !session?.region || !session?.image) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴋᴏɴꜰɪɢᴜʀᴀꜱɪ ʙᴇʟᴜᴍ ʟᴇɴɢᴋᴀᴘ. ᴍᴜʟᴀɪ ᴅᴀʀɪ \`${ctx.prefix}createvps\`.`, ctx.msg)
        const size = catalog.sizes.find((item: any) => item.slug === session.size)
        const region = catalog.regions.find((item: any) => item.slug === session.region)
        const image = catalog.images.find((item: any) => item.slug === session.image)
        const sizeRegionOk = size && region && (!Array.isArray(size.regions) || !size.regions.length || size.regions.includes(region.slug))
        const imageRegionOk = image && (!Array.isArray(image.regions) || !image.regions.length || image.regions.includes(region.slug))
        if (!sizeRegionOk || !imageRegionOk) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏᴍʙɪɴᴀꜱɪ ꜱᴘᴇᴄ, ʀᴇɢɪᴏɴ, ᴅᴀɴ ɪᴍᴀɢᴇ ꜱᴜᴅᴀʜ ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ. ᴜʟᴀɴɢɪ ᴘᴇᴍɪʟɪʜᴀɴ.', ctx.msg)
        const sshKeyIds = getDigitalOceanSshKeyIds()
        if (!sshKeyIds.length) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴘᴇᴍʙᴜᴀᴛᴀɴ ᴅɪʙᴀᴛᴀʟᴋᴀɴ: ɪꜱɪ `config.digitalOcean.sshKeyIds` ᴅɪ `settings/settings-api.js` ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ ᴀɢᴀʀ ᴠᴘꜱ ᴛɪᴅᴀᴋ ᴛᴇʀᴄɪᴘᴛᴀ ᴛᴀɴᴘᴀ ᴀᴋꜱᴇꜱ ʟᴏɢɪɴ.', ctx.msg)

        await ctx.reactLoading()
        let droplet = session.createdDropletId ? await getDroplet(session.createdDropletId).catch(() => null) : null
        if (!droplet) {
          droplet = await createDroplet({ ...session, name: hostname })
          if (!droplet?.id) throw new Error('DigitalOcean tidak mengembalikan ID droplet')
          updateVpsSession(actor, { createdDropletId: droplet.id, hostname })
        }
        const ready = await waitForDroplet(droplet.id, item => item?.status === 'active' && Boolean(publicIpv4(item)))
        const ip = publicIpv4(ready)
        clearVpsSession(actor)
        const message = `乂 *ᴠᴘꜱ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴀᴛ*\n\n╭─[ ✦ *ᴄʀᴇᴅᴇɴᴛɪᴀʟ* ]\n│ ⬡ ɪᴅ : ${ready.id}\n│ ⬡ ʜᴏꜱᴛ : ${ready.name}\n│ ⬡ ɪᴘ : ${ip}\n│ ⬡ ᴜꜱᴇʀ : ʀᴏᴏᴛ\n│ ⬡ ᴀᴜᴛʜ : ꜱꜱʜ ᴋᴇʏ (${sshKeyIds.length} ᴋᴇʏ ᴛᴇʀᴘᴀꜱᴀɴɢ)\n│ ⬡ ꜱɪᴢᴇ : ${ready.size_slug}\n│ ⬡ ʀᴇɢɪᴏɴ : ${ready.region?.slug || session.region}\n╰─⬣\n\n⚠️ ɢᴜɴᴀᴋᴀɴ ᴘʀɪᴠᴀᴛᴇ ᴋᴇʏ ᴘᴀꜱᴀɴɢᴀɴ ꜱꜱʜ ᴋᴇʏ ʏᴀɴɢ ᴛᴇʀᴅᴀꜰᴛᴀʀ.\n\nᴇʟʏɴɴ ᴀɪ`
        const privateJid = await ctx.normalizeLid(ctx.sender)
        await ctx.sock.sendMessage(privateJid, { text: message })
        if (ctx.jid !== privateJid) await ctx.reply(ctx.sock, ctx.jid, '> ✅ ᴠᴘꜱ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴜᴀᴛ. ᴋʀᴇᴅᴇɴꜱɪᴀʟ ᴅɪᴋɪʀɪᴍ ᴋᴇ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.', ctx.msg)
        await ctx.reactDone()
        return
      }

      return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴍᴜʟᴀɪ ᴅᴀʀɪ \`${ctx.prefix}createvps\`.`, ctx.msg)
    } catch (error: any) {
      await ctx.reactDone().catch(() => {})
      return ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇᴍʙᴜᴀᴛ ᴠᴘꜱ: ${formatDigitalOceanError(error)}`, ctx.msg)
    }
  }
}
export default plugin
