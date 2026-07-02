//---------------------[ PLUGIN: BIZSTORE / PRODUKCAT ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { availableProductStock, listProductsByCategory } from '../../database/storeProducts.js'
import { rupiah } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'produkcat', aliases: ['produkkategori'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗽𝗿𝗼𝗱𝘂𝗸 𝗽𝗲𝗿 𝗸𝗮𝘁𝗲𝗴𝗼𝗿𝗶', emoji: '📂', category: 'bizstore', hidden: true,
  async run(ctx: PluginCtx) {
    const key = String(ctx.args[0] || '').trim()
    const products = listProductsByCategory(key)
    if (!products.length) return ctx.reply(ctx.sock, ctx.jid, `Kategori tidak ditemukan. Buka ulang lewat \`${ctx.prefix}produk\`.`, ctx.msg)
    const button = new Button(ctx.sock)
    button.setTitle(`📂 ${products[0].category}`).setBody('Pilih produk untuk membuat invoice pembelian. Produk dengan stok habis tidak dapat dibeli.').setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗣𝗿𝗼𝗱𝘂𝗸').makeSection('𝗗𝗮𝗳𝘁𝗮𝗿 𝗣𝗿𝗼𝗱𝘂𝗸')
    for (const product of products.slice(0, 30)) {
      const available = availableProductStock(product)
      button.makeRow(`${available ? 'TERSEDIA' : 'HABIS'} • ${available} stok`, product.name, `${rupiah(product.price)} • ID ${product.id}`, available ? `${ctx.prefix}buyproduk ${product.id}` : `${ctx.prefix}produk`)
    }
    button.addReply('⬅ KEMBALI', `${ctx.prefix}produk`)
    await button.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
