//---------------------[ PLUGIN: BIZSTORE / DONEVPS ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getTransaction } from '../../database/storeTransactions.js'
import { completeStoreTransaction } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'donevps', aliases: ['selesaivps'], description: '𝗺𝗲𝗻𝘆𝗲𝗹𝗲𝘀𝗮𝗶𝗸𝗮𝗻 𝘁𝗿𝗮𝗻𝘀𝗮𝗸𝘀𝗶 𝗩𝗣𝗦', emoji: '✅', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}donevps ID_TRANSAKSI\``, ctx.msg)
    const tx = getTransaction(id)
    if (!tx) return ctx.reply(ctx.sock, ctx.jid, 'Transaksi tidak ditemukan.', ctx.msg)
    const allowed = tx.paymentMode === 'automatic' ? ['paid', 'processing'] : ['pending_payment', 'paid', 'processing']
    const completed = await completeStoreTransaction(ctx.sock, id, { expectedType: 'vps', allowedStatuses: allowed })
    await ctx.reply(ctx.sock, ctx.jid, `✅ VPS transaksi *${completed.id}* selesai dibuat dan dikirim ke private chat pembeli.`, ctx.msg)
  }
}
export default plugin
