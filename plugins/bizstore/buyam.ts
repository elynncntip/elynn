//---------------------[ PLUGIN: BIZSTORE / BUYAM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createStoreCheckout, rupiah } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'buyam', aliases: ['beliam', 'buyalightmotion'], description: '𝗺𝗲𝗺𝗯𝗲𝗹𝗶 𝗔𝗹𝗶𝗴𝗵𝘁 𝗠𝗼𝘁𝗶𝗼𝗻 𝗣𝗿𝗲𝗺𝗶𝘂𝗺', emoji: '🎬', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const email = ctx.text.trim().toLowerCase()
    const price = Math.max(0, Number(ctx.config?.store?.alightMotionPrice || 0))
    const duration = String(ctx.config?.store?.alightMotionDuration || '1 Tahun')
    if (!email) return ctx.reply(ctx.sock, ctx.jid, `🎬 *ALIGHT MOTION PREMIUM*\nDurasi: ${duration}\nHarga: ${rupiah(price)}\n\nFormat pembelian: \`${ctx.prefix}buyam email@gmail.com\`\nSetelah pembayaran, bot mengirim email verifikasi dan kamu perlu mengirim link verifikasi kembali lewat .amverif.`, ctx.msg)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ctx.reply(ctx.sock, ctx.jid, 'Format email tidak valid.', ctx.msg)
    if (!price && !ctx.isOwnerMsg) return ctx.reply(ctx.sock, ctx.jid, 'Harga Alight Motion belum dikonfigurasi owner.', ctx.msg)
    await createStoreCheckout(ctx, { type: 'alight_motion', amount: price, payload: { email, duration } })
  }
}
export default plugin
