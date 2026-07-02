//---------------------[ PLUGIN: BIZSTORE / PROSES ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getTransaction, updateTransaction } from '../../database/storeTransactions.js'

const plugin: PluginDef = {
  command: 'proses', aliases: ['processtrx'], description: '𝗺𝗲𝗻𝗮𝗻𝗱𝗮𝗶 𝘁𝗿𝗮𝗻𝘀𝗮𝗸𝘀𝗶 𝘀𝗲𝗱𝗮𝗻𝗴 𝗱𝗶𝗽𝗿𝗼𝘀𝗲𝘀', emoji: '⏳', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}proses ID_TRANSAKSI\``, ctx.msg)
    const tx = getTransaction(id)
    if (!tx) return ctx.reply(ctx.sock, ctx.jid, 'Transaksi tidak ditemukan.', ctx.msg)
    if (tx.paymentMode === 'automatic' && tx.status !== 'paid') return ctx.reply(ctx.sock, ctx.jid, 'Transaksi otomatis belum terverifikasi sebagai lunas.', ctx.msg)
    if (!['pending_payment', 'paid', 'processing'].includes(tx.status)) return ctx.reply(ctx.sock, ctx.jid, `Transaksi berstatus *${tx.status}* dan tidak dapat ditandai diproses.`, ctx.msg)
    const updated = updateTransaction(id, { status: 'processing' }, 'owner-processing')
    await ctx.sock.sendMessage(updated.buyerJid, { text: `⏳ Pesanan *${updated.id}* sedang diproses oleh owner.` }).catch(() => {})
    await ctx.reply(ctx.sock, ctx.jid, `✅ Transaksi *${updated.id}* ditandai sedang diproses.`, ctx.msg)
  }
}
export default plugin
