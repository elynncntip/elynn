//---------------------[ PLUGIN: SUBDO / SUBDO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { isSeller } from '../../lib/seller.js'
import { isIP } from 'node:net'
import { configuredDomains, createCloudflareRecord, deleteCloudflareRecord, findDomainConfig, formatCloudflareError, listTrackedSubdomains, trackSubdomain } from '../../database/subdo.js'

function isIpv4(value: string) {
  const parts = value.split('.')
  return parts.length === 4 && parts.every(part => /^\d+$/.test(part) && Number(part) >= 0 && Number(part) <= 255)
}

function isHostname(value: string) {
  return value.length <= 253 && value.split('.').every(label => /^(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
}

function cleanHost(value: string) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].replace(/\.$/, '')
}

const plugin: PluginDef = {
  command: 'subdo', aliases: ['createsubdo'], description: '𝗺𝗲𝗺𝗯𝘂𝗮𝘁 𝗗𝗡𝗦 𝗔/𝗖𝗡𝗔𝗠𝗘 𝗖𝗹𝗼𝘂𝗱𝗳𝗹𝗮𝗿𝗲', emoji: '🌐', category: 'vps', categoryLabel: '𝗩𝗣𝗦', categoryEmoji: '🖥️', isPremium: true,
  async run(ctx: PluginCtx) {
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!isSeller(sender) && !isSeller(ctx.sender)) return ctx.reply(ctx.sock, ctx.jid, '> ⛔ ᴀᴋꜱᴇꜱ ꜱᴜʙᴅᴏᴍᴀɪɴ ʜᴀɴʏᴀ ᴜɴᴛᴜᴋ ᴏᴡɴᴇʀ/ꜱᴇʟʟᴇʀ ᴘʀᴇᴍɪᴜᴍ.', ctx.msg)
    const domains = configuredDomains()
    if (!domains.length) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ʙᴇʟᴜᴍ ᴀᴅᴀ ᴅᴏᴍᴀɪɴ ᴀᴋᴛɪꜰ ᴅɪ `database/subdo.json`.', ctx.msg)
    const parts = String(ctx.text || '').split('|').map(item => item.trim()).filter(Boolean)
    if (parts.length < 2) {
      const available = domains.map(item => `• ${item.domain}`).join('\n')
      return ctx.reply(ctx.sock, ctx.jid, `乂 *ᴄʀᴇᴀᴛᴇ ꜱᴜʙᴅᴏ*\n\n⬡ ꜰᴏʀᴍᴀᴛ: \`${ctx.prefix}subdo <IP/domain>|<subdomain>[|domain dasar]\`\n⬡ ᴄᴏɴᴛᴏʜ: \`${ctx.prefix}subdo 1.2.3.4|panel|example.com\`\n\n*ᴅᴏᴍᴀɪɴ ᴛᴇʀꜱᴇᴅɪᴀ:*\n${available}`, ctx.msg)
    }
    const target = cleanHost(parts[0])
    const requested = cleanHost(parts[1])
    let baseDomain = cleanHost(parts[2] || '')
    if (!baseDomain) {
      const exact = domains.find(item => requested === item.domain || requested.endsWith(`.${item.domain}`))
      if (exact) baseDomain = exact.domain
      else if (domains.length === 1) baseDomain = domains[0].domain
    }
    const domainConfig = findDomainConfig(baseDomain)
    if (!domainConfig) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ᴅᴏᴍᴀɪɴ ᴅᴀꜱᴀʀ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ. ᴛᴇʀꜱᴇᴅɪᴀ: ${domains.map(item => item.domain).join(', ')}`, ctx.msg)
    const fqdn = requested === baseDomain || requested.endsWith(`.${baseDomain}`) ? requested : `${requested}.${baseDomain}`
    if (!isHostname(fqdn) || fqdn === baseDomain) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ɴᴀᴍᴀ ꜱᴜʙᴅᴏᴍᴀɪɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ.', ctx.msg)
    if (!isIP(target) && !isHostname(target)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ᴛᴀʀɢᴇᴛ ʜᴀʀᴜꜱ ɪᴘᴠ4 ᴀᴛᴀᴜ ʜᴏꜱᴛɴᴀᴍᴇ ʏᴀɴɢ ᴠᴀʟɪᴅ.', ctx.msg)
    if (listTrackedSubdomains().some(item => String(item.fqdn).toLowerCase() === fqdn)) return ctx.reply(ctx.sock, ctx.jid, '> ⬣ ꜱᴜʙᴅᴏᴍᴀɪɴ ᴛᴇʀꜱᴇʙᴜᴛ ꜱᴜᴅᴀʜ ᴛᴇʀᴄᴀᴛᴀᴛ.', ctx.msg)
    try {
      await ctx.reactLoading()
      const ipVersion = isIP(target)
      const type = ipVersion === 4 ? 'A' : ipVersion === 6 ? 'AAAA' : 'CNAME'
      const created = await createCloudflareRecord(domainConfig, {
        type,
        name: fqdn,
        content: target,
        ttl: Number(domainConfig.ttl || 1),
        proxied: Boolean(domainConfig.proxied)
      })
      try {
        trackSubdomain(baseDomain, {
          recordId: created.id,
          fqdn,
          target,
          type,
          proxied: Boolean(created.proxied),
          creator: sender,
          createdAt: new Date().toISOString()
        })
      } catch (trackingError) {
        // Jangan tinggalkan record berbayar/tidak terlacak bila penyimpanan lokal gagal.
        await deleteCloudflareRecord(domainConfig, created.id).catch(() => {})
        throw trackingError
      }
      await ctx.reactDone()
      await ctx.reply(ctx.sock, ctx.jid, `乂 *ꜱᴜʙᴅᴏ ʙᴇʀʜᴀꜱɪʟ*\n\n╭─[ ✦ *ᴅɴꜱ ʀᴇᴄᴏʀᴅ* ]\n│ ⬡ ɴᴀᴍᴇ : ${fqdn}\n│ ⬡ ᴛʏᴘᴇ : ${type}\n│ ⬡ ᴛᴀʀɢᴇᴛ : ${target}\n│ ⬡ ᴘʀᴏxɪᴇᴅ : ${Boolean(created.proxied) ? 'ʏᴇꜱ' : 'ɴᴏ'}\n╰─⬣\n\nᴇʟʏɴɴ ᴀɪ`, ctx.msg)
    } catch (error: any) {
      await ctx.reactDone().catch(() => {})
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴍᴇᴍʙᴜᴀᴛ ꜱᴜʙᴅᴏᴍᴀɪɴ: ${formatCloudflareError(error)}`, ctx.msg)
    }
  }
}
export default plugin
