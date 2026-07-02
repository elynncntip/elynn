//---------------------[ PLUGIN: GROUP / ANTIPROMOSI ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { ButtonV2 } from '../../lib/rich.js'
import { getGroupSecurity, setGroupSecurity } from '../../database/groupSecurity.js'

const LINK_RE = /(?:https?:\/\/|www\.)[^\s]+|(?:t\.me|wa\.me|bit\.ly|s\.id|lynk\.id|shopee\.[a-z.]+|tokopedia\.link|chat\.whatsapp\.com)\/[^\s]+/gi
const PROMO_WORDS = [
  'promo', 'diskon', 'sale', 'murah', 'jual', 'dijual', 'open order', 'ready stock',
  'stok tersedia', 'harga mulai', 'order sekarang', 'pesan sekarang', 'affiliate',
  'reseller', 'dropship', 'cuan', 'cashback', 'voucher', 'gratis ongkir', 'testimoni'
]
const AFFILIATE_RE = /(?:[?&](?:ref|aff|affiliate|utm_source|utm_campaign)=)|(?:shopee|tokopedia|lazada|tiktok)\.[^\s]+/i
const CONTACT_RE = /(?:wa|whatsapp|hubungi|order|kontak|dm)\s*[:\-]?\s*(?:\+?62|0)\d{8,13}/i

function detectedPromotion(text: string) {
  const normalized = String(text || '').toLowerCase()
  const links = normalized.match(LINK_RE) || []
  const keywordHits = PROMO_WORDS.filter(word => normalized.includes(word))
  const affiliate = AFFILIATE_RE.test(normalized)
  const contact = CONTACT_RE.test(normalized)
  const score = keywordHits.length + (links.length ? 1 : 0) + (affiliate ? 2 : 0) + (contact ? 1 : 0)
  return {
    hit: affiliate || (links.length > 0 && keywordHits.length > 0) || (keywordHits.length >= 3 && contact) || score >= 4,
    reason: affiliate ? 'tautan affiliate/promosi' : `${keywordHits.length} kata promosi, ${links.length} tautan${contact ? ', kontak jualan' : ''}`
  }
}

const command: PluginDef = {
  command: 'antipromosi',
  aliases: ['antiklan', 'antipromo', 'antipromosion', 'antipromosioff'],
  description: '𝗵𝗮𝗽𝘂𝘀 𝗽𝗿𝗼𝗺𝗼𝘀𝗶, 𝗶𝗸𝗹𝗮𝗻, 𝗱𝗮𝗻 𝘁𝗮𝘂𝘁𝗮𝗻 𝗮𝗳𝗳𝗶𝗹𝗶𝗮𝘁𝗲 𝗱𝗶 𝗴𝗿𝘂𝗽',
  emoji: '📵',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,
  isBotAdmin: true,

  async run(ctx: PluginCtx) {
    const invoked = String(ctx.cmd || '').trim().toLowerCase()
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const turnOn = invoked === 'antipromosion' || ['on', 'aktif', 'nyala'].includes(action)
    const turnOff = invoked === 'antipromosioff' || ['off', 'nonaktif', 'mati'].includes(action)

    if (turnOn || turnOff) {
      const enabled = turnOn
      setGroupSecurity(ctx.jid, 'antiPromotion', enabled)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `*ᴀɴᴛɪ ᴘʀᴏᴍᴏꜱɪ* ʙᴇʀʜᴀꜱɪʟ ${enabled ? 'ᴅɪᴀᴋᴛɪꜰᴋᴀɴ' : 'ᴅɪɴᴏɴᴀᴋᴛɪꜰᴋᴀɴ'}.`,
        ctx.msg
      )
      return
    }

    if (action) {
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `ɢᴜɴᴀᴋᴀɴ *${ctx.prefix}ᴀɴᴛɪᴘʀᴏᴍᴏꜱɪ ᴏɴ* ᴀᴛᴀᴜ *${ctx.prefix}ᴀɴᴛɪᴘʀᴏᴍᴏꜱɪ ᴏꜰꜰ*.`,
        ctx.msg
      )
      return
    }

    const enabled = getGroupSecurity(ctx.jid).antiPromotion
    const btn = new ButtonV2(ctx.sock)
    btn.setMedia({ headerType: 1 })
    btn.setBody(`📵 *ᴀɴᴛɪ ᴘʀᴏᴍᴏꜱɪ*`)
    btn.setFooter(`ꜱᴛᴀᴛᴜꜱ: ${enabled ? 'ᴀᴋᴛɪꜰ' : 'ɴᴏɴᴀᴋᴛɪꜰ'}

ꜱᴀᴀᴛ ᴀᴋᴛɪꜰ, ᴘᴇꜱᴀɴ ᴘʀᴏᴍᴏꜱɪ, ɪᴋʟᴀɴ, ᴛᴀᴜᴛᴀɴ ᴀꜰꜰɪʟɪᴀᴛᴇ, ᴅᴀɴ ᴘᴏʟᴀ ᴊᴜᴀʟᴀɴ ᴍᴇɴᴄᴜʀɪɢᴀᴋᴀɴ ᴅᴀʀɪ ᴍᴇᴍʙᴇʀ ɴᴏɴ-ᴀᴅᴍɪɴ ᴀᴋᴀɴ ᴅɪʜᴀᴘᴜꜱ.`)
    btn.addPayload({ messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 } })
    btn.addButton(
      enabled ? '✕ 𝗠𝗔𝗧𝗜𝗞𝗔𝗡' : '✓ 𝗡𝗬𝗔𝗟𝗔𝗞𝗔𝗡',
      `${ctx.prefix}antipromosi${enabled ? 'off' : 'on'}`
    )
    await btn.send(ctx.jid, { quoted: ctx.msg })
  }
}

const listener: PluginDef = {
  category: 'group',
  onAllMessages: true,
  isGroup: true,
  isBotAdmin: true,
  groupSecurityKey: 'antiPromotion',
  description: '𝗹𝗶𝘀𝘁𝗲𝗻𝗲𝗿 𝗮𝗻𝘁𝗶 𝗽𝗿𝗼𝗺𝗼𝘀𝗶',
  async run(ctx: PluginCtx) {
    const rawMsg: any = ctx.msg
    if (rawMsg?.key?.fromMe || rawMsg?.__automodHandled) return
    const detection = detectedPromotion(String(ctx.body || ctx.text || ''))
    if (!detection.hit || ctx.isSenderAdmin || ctx.isOwnerMsg) return
    rawMsg.__automodHandled = true
    const sender = await ctx.normalizeLid(ctx.sender)
    try { await ctx.sock.sendMessage(ctx.jid, { delete: ctx.msg.key }) } catch {}
    await ctx.sock.sendMessage(ctx.jid, {
      text: `📵 *ᴀɴᴛɪ ᴘʀᴏᴍᴏꜱɪ*\n\nᴘᴇꜱᴀɴ @${sender.split('@')[0]} ᴅɪʜᴀᴘᴜꜱ.\nᴅᴇᴛᴇᴋꜱɪ: ${detection.reason}.`,
      mentions: [sender]
    })
  }
}

export default [command, listener]
