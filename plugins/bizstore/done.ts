//---------------------[ PLUGIN: BIZSTORE / DONE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getTransaction } from '../../database/storeTransactions.js'
import { completeStoreTransaction } from '../../lib/storeRuntime.js'

const plugin: PluginDef = {
  command: 'done', aliases: ['donetrx'], description: '𝗺𝗲𝗻𝘆𝗲𝗹𝗲𝘀𝗮𝗶𝗸𝗮𝗻 𝘁𝗿𝗮𝗻𝘀𝗮𝗸𝘀𝗶 𝗽𝗿𝗼𝗱𝘂𝗸/𝗷𝗮𝘀𝗮', emoji: '✅', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const id = String(ctx.args[0] || '').toUpperCase()
    if (!id) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}done ID_TRANSAKSI\`\nPanel gunakan \`${ctx.prefix}donepanel ID\`, VPS gunakan \`${ctx.prefix}donevps ID\`.`, ctx.msg)
    const tx = getTransaction(id)
    if (!tx) return ctx.reply(ctx.sock, ctx.jid, 'Transaksi tidak ditemukan.', ctx.msg)
    if (tx.type === 'panel') return ctx.reply(ctx.sock, ctx.jid, `Gunakan \`${ctx.prefix}donepanel ${id}\` untuk transaksi panel.`, ctx.msg)
    if (tx.type === 'vps') return ctx.reply(ctx.sock, ctx.jid, `Gunakan \`${ctx.prefix}donevps ${id}\` untuk transaksi VPS.`, ctx.msg)
    const allowed = tx.paymentMode === 'automatic' ? ['paid', 'processing'] : ['pending_payment', 'paid', 'processing']
    const completed = await completeStoreTransaction(ctx.sock, id, { expectedType: tx.type, allowedStatuses: allowed })
    await ctx.reply(ctx.sock, ctx.jid, `✅ Transaksi *${completed.id}* sekarang berstatus *${completed.status}*.`, ctx.msg)
  }
}
export default plugin
