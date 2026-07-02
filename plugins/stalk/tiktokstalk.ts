//---------------------[ PLUGIN: STALK / TIKTOKSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'

function number(value: any) {
  return Number(value || 0).toLocaleString('id-ID')
}

function detail(error: any) {
  const data = error?.response?.data
  return String(data?.message || data?.msg || data?.error || error?.message || error || 'unknown error')
    .replace(/\s+/g, ' ')
    .slice(0, 400)
}

const plugin: PluginDef = {
  command: 'tiktokstalk',
  aliases: ['ttstalk', 'stalktt'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗽𝗿𝗼𝗳𝗶𝗹 𝗧𝗶𝗸𝗧𝗼𝗸 𝗹𝗲𝗻𝗴𝗸𝗮𝗽',
  emoji: '🎵',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',

  async run(ctx: PluginCtx) {
    const username = String(ctx.text || '').trim().replace(/^@/, '')
    if (!username) {
      await ctx.reply(ctx.sock, ctx.jid, `Gunakan: \`${ctx.prefix}tiktokstalk tiktok\``, ctx.msg)
      return
    }

    await ctx.reactLoading()
    try {
      const response = await ctx.axios.get('https://api.pixxxry.eu.cc/stalk/tiktok', {
        params: { username },
        timeout: 60000
      })
      if (response.data?.status === false) throw new Error(response.data?.message || 'profil tidak ditemukan')
      const data = response.data?.result || response.data?.data || response.data || {}
      if (!data.username) throw new Error('response profil tidak valid')

      const profileUrl = `https://www.tiktok.com/@${data.username}`
      const body = `*${data.nickname || data.username}* ${data.verified ? '✅' : ''}\n\nUsername: @${data.username}\nPrivate: ${data.private ? 'Ya 🔒' : 'Tidak 🔓'}\nRegion: ${data.region || '-'}\nDibuat: ${data.create_time || '-'}\nFollowers: ${number(data.stats?.followers)}\nFollowing: ${number(data.stats?.following)}\nLikes: ${number(data.stats?.hearts)}\nVideo: ${number(data.stats?.videos)}\nDigg: ${number(data.stats?.digg)}\n\n*Bio*\n${data.signature || 'Tidak ada bio.'}${data.bio_link ? `\n\nBio link: ${data.bio_link}` : ''}`

      const card = new Button(ctx.sock)
      if (data.avatar) card.setImage(data.avatar)
      card
        .setTitle('🎵 𝗧𝗜𝗞𝗧𝗢𝗞 𝗦𝗧𝗔𝗟𝗞')
        .setBody(body)
        .setFooter(`Sec UID: ${data.sec_uid || '-'} • ${ctx.config.botName}`)
        .addUrl('◉ 𝗕𝗨𝗞𝗔 𝗣𝗥𝗢𝗙𝗜𝗟', profileUrl)
        .addReply('◉ 𝗦𝗧𝗔𝗟𝗞 𝗠𝗘𝗡𝗨', `${ctx.prefix}stalkmenu`)

      await card.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
    } catch (error) {
      await ctx.reply(ctx.sock, ctx.jid, `TikTok stalk gagal: ${detail(error)}`, ctx.msg)
    } finally {
      await ctx.reactDone().catch(() => {})
    }
  }
}

export default plugin
