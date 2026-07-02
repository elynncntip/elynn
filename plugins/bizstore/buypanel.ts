//---------------------[ PLUGIN: BIZSTORE / BUYPANEL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { PANEL_PACKAGES, getPanelPackage } from '../../settings/settings-harga.js'
import { getStoreSession, updateStoreSession, clearStoreSession } from '../../database/storeSessions.js'
import { createStoreCheckout, rupiah } from '../../lib/storeRuntime.js'

function validUsername(value: string) {
  return /^[a-z0-9_-]{3,24}$/i.test(value)
}

const plugin: PluginDef = {
  command: 'buypanel', aliases: ['belipanel'], description: '𝗺𝗲𝗺𝗯𝗲𝗹𝗶 𝗽𝗮𝗻𝗲𝗹 𝗵𝗼𝘀𝘁𝗶𝗻𝗴', emoji: '🖥️', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const actor = await ctx.normalizeLid(ctx.sender)
    const step = String(ctx.args[0] || '').toLowerCase()
    const value = String(ctx.args.slice(1).join(' ') || '').trim()
    if (!step) {
      const button = new Button(ctx.sock)
      button.setTitle('🖥️ 𝗕𝗨𝗬 𝗣𝗔𝗡𝗘𝗟').setBody('Pilih RAM panel. Setelah itu masukkan username. Akun dan server baru dibuat setelah pembayaran dikonfirmasi.').setFooter(ctx.config.botName)
        .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗣𝗮𝗸𝗲𝘁').makeSection('𝗣𝗮𝗸𝗲𝘁 𝗣𝗮𝗻𝗲𝗹')
      for (const [key, item] of Object.entries(PANEL_PACKAGES)) button.makeRow('PANEL HOSTING', item.label, `${rupiah(item.price)} • CPU ${item.cpu || 'Unlimited'}%`, `${ctx.prefix}buypanel spec ${key}`)
      await button.send(ctx.jid, { quoted: ctx.msg })
      return
    }
    if (step === 'spec') {
      const selected = getPanelPackage(value)
      if (!selected) return ctx.reply(ctx.sock, ctx.jid, `Paket tidak valid. Buka ulang lewat \`${ctx.prefix}buypanel\`.`, ctx.msg)
      updateStoreSession(actor, 'panel', { packageKey: selected.key })
      return ctx.reply(ctx.sock, ctx.jid, `Paket *${selected.label}* dipilih (${rupiah(selected.price)}).\nLanjutkan: \`${ctx.prefix}buypanel username namaakun\``, ctx.msg)
    }
    if (step === 'username') {
      const username = value.toLowerCase()
      if (!validUsername(username)) return ctx.reply(ctx.sock, ctx.jid, 'Username harus 3–24 karakter dan hanya boleh huruf, angka, _ atau -.', ctx.msg)
      const session = getStoreSession(actor, 'panel')
      const selected = getPanelPackage(session?.packageKey)
      if (!selected) return ctx.reply(ctx.sock, ctx.jid, `Pilih paket dulu lewat \`${ctx.prefix}buypanel\`.`, ctx.msg)
      clearStoreSession(actor)
      await createStoreCheckout(ctx, { type: 'panel', amount: selected.price, payload: { packageKey: selected.key, username } })
      return
    }
    await ctx.reply(ctx.sock, ctx.jid, `Mulai lewat \`${ctx.prefix}buypanel\`.`, ctx.msg)
  }
}
export default plugin
