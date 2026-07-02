//---------------------[ PLUGIN: VPS / DOWNGRADEVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { isSeller } from '../../lib/seller.js'
import {
  clearPendingVpsAction,
  createDropletAction,
  fetchDigitalOceanCatalog,
  formatDigitalOceanError,
  getDroplet,
  getPendingVpsAction,
  setPendingVpsAction,
  waitForAction,
  waitForDroplet
} from '../../database/vps.js'

function monthlyPrice(size: any) {
  return Number(size?.price_monthly ?? size?.monthly_price ?? Number.POSITIVE_INFINITY)
}

function isEligibleDownscale(size: any, current: any, droplet: any) {
  if (!size?.slug || size.slug === droplet?.size_slug || size.available === false) return false
  if (Array.isArray(size.regions) && size.regions.length && !size.regions.includes(droplet?.region?.slug)) return false
  const memoryOk = Number(size.memory) <= Number(current?.memory || Number.POSITIVE_INFINITY)
  const cpuOk = Number(size.vcpus) <= Number(current?.vcpus || Number.POSITIVE_INFINITY)
  const actuallySmaller = Number(size.memory) < Number(current?.memory || Number.POSITIVE_INFINITY) || Number(size.vcpus) < Number(current?.vcpus || Number.POSITIVE_INFINITY)
  const cheaper = monthlyPrice(size) < monthlyPrice(current)
  // DigitalOcean tidak mengizinkan disk diperkecil. Untuk disk:false, target plan
  // tetap harus memiliki jatah disk setara/lebih besar dari disk aktual Droplet.
  const diskSafe = Number(size.disk || 0) >= Number(droplet?.disk || 0)
  return memoryOk && cpuOk && actuallySmaller && cheaper && diskSafe
}

const plugin: PluginDef = {
  command: 'downgradevps', aliases: ['resizevps'], description: '𝗺𝗲𝗻𝘂𝗿𝘂𝗻𝗸𝗮𝗻 𝗖𝗣𝗨/𝗥𝗔𝗠 𝗱𝗿𝗼𝗽𝗹𝗲𝘁 𝘁𝗮𝗻𝗽𝗮 𝗺𝗲𝗻𝗴𝗲𝗰𝗶𝗹𝗸𝗮𝗻 𝗱𝗶𝘀𝗸', emoji: '📉', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ᴠᴘꜱ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const id = String(ctx.args[0] || '').replace(/\D/g, '')
    const targetSlug = String(ctx.args[1] || '').trim()
    const confirmation = String(ctx.args[2] || '').toLowerCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}downgradevps <id>\`.`, ctx.msg)
    let shouldRestorePower = false
    let resizeCompleted = false
    try {
      const droplet = await getDroplet(id)
      if (!droplet) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴅʀᴏᴘʟᴇᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.', ctx.msg)
      const catalog = await fetchDigitalOceanCatalog()
      const current = catalog.sizes.find((size: any) => size.slug === droplet.size_slug) || droplet.size

      if (!targetSlug) {
        const candidates = catalog.sizes
          .filter((size: any) => isEligibleDownscale(size, current, droplet))
          .sort((a: any, b: any) => monthlyPrice(b) - monthlyPrice(a))
          .slice(0, 10)
        if (!candidates.length) {
          return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘʟᴀɴ ʟᴇʙɪʜ ᴋᴇᴄɪʟ ʏᴀɴɢ ᴍᴇᴍᴇɴᴜʜɪ ꜱʏᴀʀᴀᴛ ᴅɪꜱᴋ. ᴊɪᴋᴀ ᴅɪꜱᴋ ᴅʀᴏᴘʟᴇᴛ ᴛᴇʀʟᴀʟᴜ ʙᴇꜱᴀʀ, ᴅᴏᴡɴꜱɪᴢɪɴɢ ʜᴀʀᴜꜱ ᴅɪʟᴀᴋᴜᴋᴀɴ ʟᴇᴡᴀᴛ ᴍɪɢʀᴀꜱɪ ᴋᴇ ᴅʀᴏᴘʟᴇᴛ ʙᴀʀᴜ.', ctx.msg)
        }
        const button = new Button(ctx.sock)
        button.setTitle('📉 𝗗𝗢𝗪𝗡𝗚𝗥𝗔𝗗𝗘 𝗩𝗣𝗦')
          .setBody(`*${droplet.name}* • ${droplet.size_slug}\nᴅɪꜱᴋ ᴀᴋᴛᴜᴀʟ: *${droplet.disk} ɢʙ*\n⚠️ ᴘʀᴏꜱᴇꜱ ᴍᴇɴʏᴇʙᴀʙᴋᴀɴ ᴅᴏᴡɴᴛɪᴍᴇ ᴅᴀɴ ꜱɴᴀᴘꜱʜᴏᴛ ꜱᴀɴɢᴀᴛ ᴅɪꜱᴀʀᴀɴᴋᴀɴ.`)
          .setFooter(ctx.config.botName)
          .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗦𝗽𝗲𝗰 𝗕𝗮𝗿𝘂').makeSection('𝗖𝗣𝗨/𝗥𝗔𝗠 𝗟𝗲𝗯𝗶𝗵 𝗞𝗲𝗰𝗶𝗹')
        for (const size of candidates) {
          button.makeRow(`${size.memory} 𝗠𝗕 • ${size.vcpus} 𝘃𝗖𝗣𝗨`, size.slug, `${size.disk} 𝗚𝗕 𝗱𝗶𝘀𝗸 • $${monthlyPrice(size)} / 𝗯𝘂𝗹𝗮𝗻`, `${ctx.prefix}downgradevps ${id} ${size.slug}`)
        }
        await button.send(ctx.jid, { quoted: ctx.msg })
        return
      }

      const target = catalog.sizes.find((size: any) => size.slug === targetSlug)
      if (!target || !isEligibleDownscale(target, current, droplet)) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛᴀʀɢᴇᴛ ʙᴜᴋᴀɴ ᴅᴏᴡɴɢʀᴀᴅᴇ ʏᴀɴɢ ᴠᴀʟɪᴅ, ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ ᴅɪ ʀᴇɢɪᴏɴ, ʟᴇʙɪʜ ᴍᴀʜᴀʟ, ᴀᴛᴀᴜ ᴊᴀᴛᴀʜ ᴅɪꜱᴋɴʏᴀ ʟᴇʙɪʜ ᴋᴇᴄɪʟ ᴅᴀʀɪ ᴅɪꜱᴋ ᴀᴋᴛᴜᴀʟ ᴅʀᴏᴘʟᴇᴛ.', ctx.msg)
      }

      if (confirmation !== 'confirm') {
        setPendingVpsAction(sender, { type: 'resize', id, targetSlug, wasActive: droplet.status !== 'off' })
        const button = new Button(ctx.sock)
        button.setTitle('⚠️ 𝗞𝗢𝗡𝗙𝗜𝗥𝗠𝗔𝗦𝗜 𝗥𝗘𝗦𝗜𝗭𝗘')
          .setBody(`*${droplet.name}*\n${droplet.size_slug} ➜ ${targetSlug}\n\nʙᴏᴛ ᴀᴋᴀɴ ꜱʜᴜᴛᴅᴏᴡɴ ꜱᴇᴄᴀʀᴀ ᴀᴍᴀɴ, ʀᴇꜱɪᴢᴇ ᴄᴘᴜ/ʀᴀᴍ ᴅᴇɴɢᴀɴ ᴅɪꜱᴋ:ꜰᴀʟꜱᴇ, ʟᴀʟᴜ ᴍᴇɴɢᴇᴍʙᴀʟɪᴋᴀɴ ꜱᴛᴀᴛᴜꜱ ᴅᴀʏᴀ ᴀᴡᴀʟ. ᴅɪꜱᴋ ᴛɪᴅᴀᴋ ᴘᴇʀɴᴀʜ ᴅɪᴘᴇʀᴋᴇᴄɪʟ. ʙᴜᴀᴛ ꜱɴᴀᴘꜱʜᴏᴛ ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ.`)
          .setFooter(ctx.config.botName)
          .addReply('✅ 𝗟𝗮𝗻𝗷𝘂𝘁 𝗥𝗲𝘀𝗶𝘇𝗲', `${ctx.prefix}downgradevps ${id} ${targetSlug} confirm`)
          .addReply('✖ 𝗕𝗮𝘁𝗮𝗹', `${ctx.prefix}listvps`)
        await button.send(ctx.jid, { quoted: ctx.msg })
        return
      }

      const pending = getPendingVpsAction(sender)
      if (!pending || pending.type !== 'resize' || String(pending.id) !== id || pending.targetSlug !== targetSlug) {
        return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴋᴏɴꜰɪʀᴍᴀꜱɪ ʀᴇꜱɪᴢᴇ ꜱᴜᴅᴀʜ ᴋᴇᴅᴀʟᴜᴡᴀʀꜱᴀ.', ctx.msg)
      }
      shouldRestorePower = Boolean(pending.wasActive)
      await ctx.reactLoading()
      if (droplet.status !== 'off') {
        try {
          const shutdown = await createDropletAction(id, { type: 'shutdown' })
          await waitForAction(shutdown.id, 120000)
        } catch {
          const powerOff = await createDropletAction(id, { type: 'power_off' })
          await waitForAction(powerOff.id, 120000)
        }
        await waitForDroplet(id, item => item?.status === 'off', 120000)
      }

      // Endpoint resmi: POST /v2/droplets/{id}/actions dengan type=resize.
      // disk:false hanya mengubah CPU/RAM dan tidak pernah mengecilkan disk.
      const resize = await createDropletAction(id, { type: 'resize', size: targetSlug, disk: false })
      await waitForAction(resize.id, 240000)
      resizeCompleted = true
      clearPendingVpsAction(sender)
      if (shouldRestorePower) {
        const powerOn = await createDropletAction(id, { type: 'power_on' })
        await waitForAction(powerOn.id, 120000)
        await waitForDroplet(id, item => item?.status === 'active', 180000)
      }
      await ctx.reactDone()
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ *${droplet.name}* ʙᴇʀʜᴀꜱɪʟ ᴅɪ-ʀᴇꜱɪᴢᴇ ᴋᴇ *${targetSlug}*. ꜱᴛᴀᴛᴜꜱ ᴅᴀʏᴀ: *${shouldRestorePower ? 'ᴀᴋᴛɪꜰ ᴋᴇᴍʙᴀʟɪ' : 'ᴛᴇᴛᴀᴘ ᴍᴀᴛɪ'}*.`, ctx.msg)
    } catch (error: any) {
      if (shouldRestorePower) {
        try {
          const currentState = id ? await getDroplet(id) : null
          if (currentState?.status === 'off') {
            const recovery = await createDropletAction(id, { type: 'power_on' })
            await waitForAction(recovery.id, 120000)
          }
        } catch {}
      }
      await ctx.reactDone().catch(() => {})
      const prefix = resizeCompleted ? '> ⚠️ resize selesai, tetapi pemulihan status daya bermasalah:' : '> ❌ resize gagal:'
      await ctx.reply(ctx.sock, ctx.jid, `${prefix} ${formatDigitalOceanError(error)}.${shouldRestorePower ? ' ʙᴏᴛ ᴍᴇɴᴄᴏʙᴀ ᴍᴇɴʏᴀʟᴀᴋᴀɴ ᴋᴇᴍʙᴀʟɪ ᴅʀᴏᴘʟᴇᴛ.' : ''}`, ctx.msg)
    }
  }
}
export default plugin
