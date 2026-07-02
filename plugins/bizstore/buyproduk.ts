//---------------------[ PLUGIN: BIZSTORE / BUYPRODUK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { availableProductStock, getProductById } from '../../database/storeProducts.js'
import { createStoreCheckout } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'buyproduk', aliases: ['beliproduk'], description: '𝗺𝗲𝗺𝗯𝗲𝗹𝗶 𝗽𝗿𝗼𝗱𝘂𝗸 𝗱𝗶𝗴𝗶𝘁𝗮𝗹', emoji: '🛒', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const product = getProductById(ctx.args[0])
    if (!product) return ctx.reply(ctx.sock, ctx.jid, `Produk tidak ditemukan. Buka katalog lewat \`${ctx.prefix}produk\`.`, ctx.msg)
    if (availableProductStock(product) <= 0) return ctx.reply(ctx.sock, ctx.jid, 'Stok produk ini sedang habis.', ctx.msg)
    await createStoreCheckout(ctx, { type: 'product', amount: product.price, payload: { productId: product.id, productName: product.name, category: product.category } })
  }
}
export default plugin
