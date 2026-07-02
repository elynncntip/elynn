//---------------------[ PLUGIN: BIZSTORE / PRODUK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { listProductCategories } from '../../database/storeProducts.js'

const plugin: PluginDef = {
  command: 'produk', aliases: ['katalog', 'catalog'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗸𝗮𝘁𝗮𝗹𝗼𝗴 𝗽𝗿𝗼𝗱𝘂𝗸 𝗱𝗶𝗴𝗶𝘁𝗮𝗹', emoji: '🛍️', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const categories = listProductCategories()
    if (!categories.length) return ctx.reply(ctx.sock, ctx.jid, 'Belum ada produk yang dijual.', ctx.msg)
    const button = new Button(ctx.sock)
    button.setTitle('🛍️ 𝗞𝗔𝗧𝗔𝗟𝗢𝗚 𝗣𝗥𝗢𝗗𝗨𝗞').setBody('Pilih kategori, lalu pilih produk yang ingin dibeli. Stok diperbarui otomatis setelah pesanan selesai.').setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗞𝗮𝘁𝗲𝗴𝗼𝗿𝗶').makeSection('𝗞𝗮𝘁𝗲𝗴𝗼𝗿𝗶 𝗣𝗿𝗼𝗱𝘂𝗸')
    for (const category of categories) button.makeRow('KATEGORI', category.name, `${category.productCount} produk • ${category.stockCount} total stok`, `${ctx.prefix}produkcat ${category.key}`)
    await button.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
