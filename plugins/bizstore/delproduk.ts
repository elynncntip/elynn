//---------------------[ PLUGIN: BIZSTORE / DELPRODUK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { deleteProduct } from '../../database/storeProducts.js'

const plugin: PluginDef = {
  command: 'delproduk', aliases: ['hapusproduk'], description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗽𝗿𝗼𝗱𝘂𝗸 𝗱𝗮𝗻 𝘀𝘁𝗼𝗸', emoji: '🗑️', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const [category, name] = ctx.text.split('|').map(value => value.trim())
    if (!category || !name) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}delproduk kategori|nama produk\``, ctx.msg)
    const removed = deleteProduct(category, name)
    await ctx.reply(ctx.sock, ctx.jid, removed ? `✅ Produk *${removed.name}* beserta ${removed.stock.length} stok dihapus.` : '❌ Produk tidak ditemukan.', ctx.msg)
  }
}
export default plugin
