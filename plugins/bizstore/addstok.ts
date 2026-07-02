//---------------------[ PLUGIN: BIZSTORE / ADDSTOK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addProductStock } from '../../database/storeProducts.js'

const plugin: PluginDef = {
  command: 'addstok', aliases: ['tambahstok'], description: '𝗺𝗲𝗻𝗮𝗺𝗯𝗮𝗵 𝘀𝘁𝗼𝗸 𝗽𝗿𝗼𝗱𝘂𝗸', emoji: '📥', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const parts = ctx.text.split('|')
    if (parts.length < 4) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}addstok kategori|nama produk|jumlah|isi produk baru\`\nUntuk kode berbeda, pisahkan isi dengan baris baru sesuai jumlah.`, ctx.msg)
    const [category, name, quantity, ...content] = parts
    const product = addProductStock(category, name, quantity, content.join('|'))
    await ctx.reply(ctx.sock, ctx.jid, `✅ Stok *${product.name}* sekarang *${product.stock.length} unit*.`, ctx.msg)
  }
}
export default plugin
