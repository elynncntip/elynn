//---------------------[ PLUGIN: BIZSTORE / ADDPRODUK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addProduct } from '../../database/storeProducts.js'
import { rupiah } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'addproduk', aliases: ['tambahproduk'], description: '𝗺𝗲𝗻𝗮𝗺𝗯𝗮𝗵 𝗽𝗿𝗼𝗱𝘂𝗸 𝗱𝗶𝗴𝗶𝘁𝗮𝗹', emoji: '📦', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const parts = ctx.text.split('|')
    if (parts.length < 4) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}addproduk kategori|nama produk|harga|isi produk\``, ctx.msg)
    const [category, name, price, ...content] = parts
    const product = addProduct(category, name, price, content.join('|'))
    await ctx.reply(ctx.sock, ctx.jid, `✅ Produk dibuat.\nID: ${product.id}\nKategori: ${product.category}\nNama: ${product.name}\nHarga: ${rupiah(product.price)}\nStok awal: ${product.stock.length}`, ctx.msg)
  }
}
export default plugin
