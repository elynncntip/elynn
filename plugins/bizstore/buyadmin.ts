//---------------------[ PLUGIN: BIZSTORE / BUYADMIN ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { createStoreCheckout, rupiah } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'buyadmin', aliases: ['beliadmin'], description: '𝗺𝗲𝗺𝗯𝗲𝗹𝗶 𝗮𝗸𝘂𝗻 𝗮𝗱𝗺𝗶𝗻 𝗽𝗮𝗻𝗲𝗹', emoji: '👑', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const username = ctx.text.trim().toLowerCase()
    if (!username) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}buyadmin username\`\nAkun baru dibuat setelah pembayaran dikonfirmasi agar tidak menghasilkan akun terbengkalai.`, ctx.msg)
    if (!/^[a-z0-9_-]{3,24}$/i.test(username)) return ctx.reply(ctx.sock, ctx.jid, 'Username harus 3–24 karakter dan hanya boleh huruf, angka, _ atau -.', ctx.msg)
    const price = Math.max(0, Number(ctx.config?.store?.adminPanelPrice || 0))
    if (!price && !ctx.isOwnerMsg) return ctx.reply(ctx.sock, ctx.jid, 'Harga admin panel belum dikonfigurasi owner.', ctx.msg)
    await ctx.reply(ctx.sock, ctx.jid, `Membuat invoice admin panel untuk *${username}* senilai *${rupiah(price)}*.`, ctx.msg)
    await createStoreCheckout(ctx, { type: 'admin_panel', amount: price, payload: { username } })
  }
}
export default plugin
