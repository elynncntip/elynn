//---------------------[ PLUGIN: BIZSTORE / SETPAY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { getStoreSettings, setPaymentMode } from '../../database/storeSettings.js'

const plugin: PluginDef = {
  command: 'setpay', aliases: ['paymentmode'], description: '𝗺𝗲𝗻𝗴𝗮𝘁𝘂𝗿 𝗺𝗼𝗱𝗲 𝗽𝗲𝗺𝗯𝗮𝘆𝗮𝗿𝗮𝗻 𝘁𝗼𝗸𝗼', emoji: '💳', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const action = String(ctx.args[0] || '').toLowerCase()
    if (['manual', 'man'].includes(action)) {
      setPaymentMode('manual')
      return ctx.reply(ctx.sock, ctx.jid, '✅ Mode pembayaran toko diubah ke *Manual*.', ctx.msg)
    }
    if (['automatic', 'otomatis', 'auto'].includes(action)) {
      setPaymentMode('automatic')
      return ctx.reply(ctx.sock, ctx.jid, '✅ Mode pembayaran toko diubah ke *Otomatis (Pakasir)*.', ctx.msg)
    }
    const current = getStoreSettings().paymentMode
    const button = new Button(ctx.sock)
    button.setTitle('💳 𝗣𝗘𝗡𝗚𝗔𝗧𝗨𝗥𝗔𝗡 𝗣𝗘𝗠𝗕𝗔𝗬𝗔𝗥𝗔𝗡').setBody(`Mode aktif: *${current === 'automatic' ? 'Otomatis / Pakasir' : 'Manual / QRIS owner'}*\n\nManual memerlukan konfirmasi owner. Otomatis membuat QRIS dinamis dan diverifikasi melalui API Pakasir.`).setFooter(ctx.config.botName)
      .addReply('🧾 MANUAL', `${ctx.prefix}setpay manual`)
      .addReply('⚡ OTOMATIS', `${ctx.prefix}setpay automatic`)
    await button.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
