//---------------------[ PLUGIN: TOOLS / CEKIDCH ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

const CHANNEL_JID_PATTERN = /^\d+@newsletter$/i
const CHANNEL_LINK_PATTERN = /(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i

function findNewsletterJid(value: unknown, seen = new Set<object>()): string | null {
  if (typeof value === 'string') {
    return CHANNEL_JID_PATTERN.test(value) ? value : null
  }
  if (!value || typeof value !== 'object') return null
  if (seen.has(value as object)) return null
  seen.add(value as object)

  const record = value as Record<string, unknown>
  const directKeys = ['newsletterJid', 'newsletter_id', 'newsletterId', 'jid', 'id']
  for (const key of directKeys) {
    const candidate = record[key]
    if (typeof candidate === 'string' && CHANNEL_JID_PATTERN.test(candidate)) return candidate
  }

  for (const nested of Object.values(record)) {
    const found = findNewsletterJid(nested, seen)
    if (found) return found
  }
  return null
}

function findNewsletterByHandle(value: unknown, wantedHandle: string, seen = new Set<object>()): string | null {
  if (!value || typeof value !== 'object') return null
  if (seen.has(value as object)) return null
  seen.add(value as object)

  const record = value as Record<string, any>
  const handle = String(record.handle ?? record.thread_metadata?.handle ?? '').replace(/^@/, '').toLowerCase()
  const jid = findNewsletterJid(record)
  if (handle === wantedHandle && jid) return jid

  for (const nested of Object.values(record)) {
    const found = findNewsletterByHandle(nested, wantedHandle, seen)
    if (found) return found
  }
  return null
}

async function resolveChannelJid(ctx: any): Promise<{ jid: string | null; source: string }> {
  const rawInput = ctx.text.trim()
  const directInput = rawInput.replace(/^<|>$/g, '')

  if (CHANNEL_JID_PATTERN.test(directInput)) {
    const normalized = await ctx.normalizeLid(directInput)
    const metadata = await ctx.sock.newsletterMetadata('jid', normalized)
    return { jid: metadata?.id || normalized, source: 'ᴊɪᴅ ʏᴀɴɢ ʟᴜ ᴋɪʀɪᴍ' }
  }

  const linkMatch = rawInput.match(CHANNEL_LINK_PATTERN)
  if (linkMatch?.[1]) {
    const metadata = await ctx.sock.newsletterMetadata('invite', linkMatch[1])
    return { jid: metadata?.id || null, source: 'ʟɪɴᴋ ᴄʜᴀɴɴᴇʟ' }
  }

  const repliedJid = findNewsletterJid(ctx.quotedMessageInfo || ctx.quoted || ctx.msg)
  if (repliedJid) {
    const normalized = await ctx.normalizeLid(repliedJid)
    const metadata = await ctx.sock.newsletterMetadata('jid', normalized)
    return { jid: metadata?.id || normalized, source: 'ᴘᴇꜱᴀɴ ᴄʜᴀɴɴᴇʟ ʏᴀɴɢ ʟᴜ ʀᴇᴘʟʏ' }
  }

  const handleMatch = directInput.match(/^@([A-Za-z0-9._-]{3,})$/)
  if (handleMatch?.[1]) {
    const wantedHandle = handleMatch[1].toLowerCase()
    const subscriptions = await ctx.sock.newsletterSubscribed()
    const matchedJid = findNewsletterByHandle(subscriptions, wantedHandle)
    if (matchedJid) {
      const normalized = await ctx.normalizeLid(matchedJid)
      const metadata = await ctx.sock.newsletterMetadata('jid', normalized)
      return { jid: metadata?.id || normalized, source: `ʜᴀɴᴅʟᴇ @${wantedHandle}` }
    }
    return { jid: null, source: 'handle-not-found' }
  }

  return { jid: null, source: 'missing' }
}

const plugin: PluginDef = {
  command: 'cekidch',
  aliases: ['idch', 'cekchannelid'],
  description: '𝗖𝗘𝗞 𝗝𝗜𝗗 𝗖𝗛𝗔𝗡𝗡𝗘𝗟 𝗗𝗔𝗥𝗜 𝗥𝗘𝗣𝗟𝗬, 𝗟𝗜𝗡𝗞, 𝗔𝗧𝗔𝗨 𝗛𝗔𝗡𝗗𝗟𝗘',
  emoji: '📢',
  category: 'tools',

  async run(ctx) {
    const { sock, jid, msg, fakeEventCombo, prefix } = ctx

    try {
      const result = await resolveChannelJid(ctx)
      if (!result.jid) {
        const handleNote = result.source === 'handle-not-found'
          ? '\n\nʜᴀɴᴅʟᴇ ɪᴛᴜ ɢᴀ ᴋᴇᴛᴇᴍᴜ ᴅɪ ᴅᴀꜰᴛᴀʀ ᴄʜᴀɴɴᴇʟ ʏᴀɴɢ ᴅɪɪᴋᴜᴛɪ ᴀᴋᴜɴ ʙᴏᴛ.'
          : ''
        await ctx.reply(
          sock,
          jid,
          `> ⬣ ɢᴡ ʙᴇʟᴜᴍ ɴᴇᴍᴜ ɪᴅ ᴄʜᴀɴɴᴇʟɴʏᴀ.${handleNote}\n\nᴄᴏʙᴀ ꜱᴀʟᴀʜ ꜱᴀᴛᴜ ɪɴɪ:\n│ ʀᴇᴘʟʏ ᴘᴇꜱᴀɴ ᴅᴀʀɪ ᴄʜᴀɴɴᴇʟ ʟᴀʟᴜ ᴋᴇᴛɪᴋ \`${prefix}cekidch\`\n│ \`${prefix}cekidch https://whatsapp.com/channel/KODE\`\n│ \`${prefix}cekidch @handle\``,
          msg
        )
        return
      }

      const channelJid = await ctx.normalizeLid(result.jid)
      if (!CHANNEL_JID_PATTERN.test(channelJid)) {
        await ctx.reply(sock, jid, '> ⬣ ᴅᴀᴛᴀɴʏᴀ ᴋᴇʙᴀᴄᴀ, ᴛᴀᴘɪ ꜰᴏʀᴍᴀᴛ ɪᴅ-ɴʏᴀ ʙᴜᴋᴀɴ ᴊɪᴅ ᴄʜᴀɴɴᴇʟ ʏᴀɴɢ ᴠᴀʟɪᴅ.', msg)
        return
      }

      const button = new Button(sock)
      button
        .setTitle('📢 𝗖𝗘𝗞 𝗜𝗗 𝗖𝗛𝗔𝗡𝗡𝗘𝗟')
        .setBody(`ɪᴅ ᴄʜᴀɴɴᴇʟ ʙᴇʀʜᴀꜱɪʟ ᴅɪʙᴀᴄᴀ ᴅᴀʀɪ ${result.source}:\n\n\`${channelJid}\`\n\nᴘʀᴏꜱᴇꜱ ɪɴɪ ᴄᴜᴍᴀ ʙᴀᴄᴀ ᴍᴇᴛᴀᴅᴀᴛᴀ, ɢᴀ ʙᴜᴛᴜʜ ʜᴀᴋ ᴀᴅᴍɪɴ ᴄʜᴀɴɴᴇʟ.`)
        .setFooter('ᴛᴇᴋᴀɴ ᴛᴏᴍʙᴏʟ ʙᴜᴀᴛ ᴄᴏᴘʏ')
        .addCopy('📋 𝗖𝗢𝗣𝗬 𝗜𝗗 𝗖𝗛𝗔𝗡𝗡𝗘𝗟', channelJid)

      await button.send(jid, { quoted: fakeEventCombo || msg })
    } catch (error: any) {
      await ctx.reply(sock, jid, `> ⬣ ɢᴀɢᴀʟ ɴɢᴇᴄᴇᴋ ᴄʜᴀɴɴᴇʟɴʏᴀ: ${error?.message || 'ᴇʀʀᴏʀ ɢᴀ ᴅɪᴋᴇɴᴀʟ'}`, msg)
    }
  }
}

export default plugin
