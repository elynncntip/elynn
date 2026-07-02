//---------------------[ PLUGIN: STALK / ROBLOXSTALK ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const presenceType: Record<number, string> = {
  0: 'Offline 💤',
  1: 'Online 🟢',
  2: 'In Game 🎮',
  3: 'In Studio 🛠️'
}

const pluginStalk: PluginDef = {
  command: 'robloxstalk',
  aliases: ['rblxstalk', 'rbxstalk', 'stalkroblox', 'stalkrbx'],
  description: '𝗺𝗲𝗻𝗰𝗮𝗿𝗶 𝗶𝗻𝗳𝗼𝗿𝗺𝗮𝘀𝗶 𝗽𝗿𝗼𝗳𝗶𝗹 𝗱𝗮𝗻 𝘀𝘁𝗮𝘁𝗶𝘀𝘁𝗶𝗸 𝗮𝗸𝘂𝗻 𝗿𝗼𝗯𝗹𝗼𝘅',
  emoji: '🎮',
  category: 'stalk',
  categoryLabel: '𝗦𝗧𝗔𝗟𝗞',
  categoryEmoji: '🕵️',
  isOwner: false,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, prefix, sender, fakeEventCombo, config, reactLoading, reactDone } = ctx

    if (!text) {
      await reply(sock, jid, `> ⬣ ʜᴀʀᴀᴘ ᴍᴀꜱᴜᴋᴋᴀɴ ᴜꜱᴇʀɴᴀᴍᴇ ʀᴏʙʟᴏx ʏᴀɴɢ ɪɴɢɪɴ ᴅɪꜱᴛᴀʟᴋ.\n> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}robloxstalk Linkmon99\``, msg)
      return
    }

    if (typeof reactLoading === 'function') {
      await reactLoading()
    } else {
      await sock.sendMessage(jid, { react: { text: '⏳', key: msg.key } })
    }

    try {
      const username = text.trim()

      const searchRes = await fetch(`https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(username)}&limit=10`)
      const searchJson = await searchRes.json()

      if (!searchJson.data || !searchJson.data.length) {
        await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴜꜱᴇʀɴᴀᴍᴇ ʀᴏʙʟᴏx \`${username}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ.`, mentions: [sender] }, { quoted: msg })
        if (typeof reactDone === 'function') await reactDone()
        return
      }

      const userId = searchJson.data[0].id

      const [detail, avatar, followers, following, friends, groups, games, badges, inventory] = await Promise.all([
        fetch(`https://users.roblox.com/v1/users/${userId}`).then(r => r.json()),
        fetch(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png`).then(r => r.json()),
        fetch(`https://friends.roblox.com/v1/users/${userId}/followers/count`).then(r => r.json()),
        fetch(`https://friends.roblox.com/v1/users/${userId}/followings/count`).then(r => r.json()),
        fetch(`https://friends.roblox.com/v1/users/${userId}/friends/count`).then(r => r.json()),
        fetch(`https://groups.roblox.com/v2/users/${userId}/groups/roles`).then(r => r.json()),
        fetch(`https://games.roblox.com/v2/users/${userId}/games?limit=50`).then(r => r.json()),
        fetch(`https://badges.roblox.com/v1/users/${userId}/badges?limit=50`).then(r => r.json()),
        fetch(`https://inventory.roblox.com/v1/users/${userId}/assets/collectibles?limit=50`).then(r => r.json()).catch(() => null)
      ])

      let presence = null
      try {
        const pres = await fetch(`https://presence.roblox.com/v1/presence/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userIds: [userId] }),
        })
        const presJson = await pres.json()
        presence = presJson.userPresences?.[0] || null
      } catch (e) {}

      const rblxData = {
        id: detail.id,
        username: detail.name,
        displayName: detail.displayName,
        description: detail.description,
        created: detail.created,
        verified: searchJson.data[0].hasVerifiedBadge,
        avatar: avatar.data?.[0]?.imageUrl || config.menuImage,
        social: {
          followers: followers.count || 0,
          following: following.count || 0,
          friends: friends.count || 0,
        },
        groups: groups.data || [],
        games: games.data || [],
        badges: badges.data || [],
        inventory: inventory?.data || [],
        presence
      }

      const topGroups = rblxData.groups.slice(0, 5).map((v: any) => `│ ⬡ \`${v.group.name}\` (${v.group.memberCount} members)`).join('\n') || '│ ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ɢʀᴏᴜᴘ'
      const topGames = rblxData.games.slice(0, 5).map((v: any) => `│ ⬡ \`${v.name}\` (${(v.placeVisits || 0).toLocaleString()} visits)`).join('\n') || '│ ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ɢᴀᴍᴇ'
      const topBadges = rblxData.badges.slice(0, 5).map((v: any) => `│ ⬡ \`${v.name}\` (${v.statistics?.awardedCount?.toLocaleString() || 0} awarded)`).join('\n') || '│ ⬡ ᴛɪᴅᴀᴋ ᴀᴅᴀ ʙᴀᴅɢᴇꜱ'
      const topInventory = Array.isArray(rblxData.inventory) && rblxData.inventory.length > 0
        ? rblxData.inventory.slice(0, 5).map((v: any) => `│ ⬡ \`${v.name}\` (RAP: ${v.recentAveragePrice?.toLocaleString() || '-'})`).join('\n')
        : '│ ⬡ ᴘʀɪᴠᴀᴛᴇ / ᴋᴏꜱᴏɴɢ'

      const presInfo = rblxData.presence
        ? `│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`${presenceType[rblxData.presence.userPresenceType] || 'Unknown'}\`\n│ ⬡ ʟᴏᴄᴀᴛɪᴏɴ : \`${rblxData.presence.lastLocation || '-'}\`\n│ ⬡ ɢᴀᴍᴇ ɪᴅ : \`${rblxData.presence.gameId || '-'}\``
        : '│ ⬡ ꜱᴛᴀᴛᴜꜱ : \`ᴛɪᴅᴀᴋ ᴛᴇʀꜱᴇᴅɪᴀ\`'

      const tglDibuat = rblxData.created ? new Date(rblxData.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'

      const rich = new AIRich(sock)
      rich.setTitle('乂 𝗥𝗢𝗕𝗟𝗢𝗫 𝗦𝗧𝗔𝗟𝗞')
      rich.setFooter(`✦ ${config.botName}`)
      rich.setContextInfo({
        isForwarded: true,
        forwardingScore: 9999999,
        forwardedNewsletterMessageInfo: {
          newsletterJid: config.channelId,
          newsletterName: config.channelName,
          serverMessageId: 143
        }
      })

      rich.addImage(rblxData.avatar)

      const tabelProfil = [
        ['Profile Information', 'Detail Data'],
        ['ID Account', rblxData.id.toString()],
        ['Username', rblxData.username],
        ['Display Name', rblxData.displayName],
        ['Verified', rblxData.verified ? 'Yes ✅' : 'No ❌'],
        ['Created At', tglDibuat]
      ]

      const tabelSosial = [
        ['Social Network', 'Count'],
        ['Friends', rblxData.social.friends.toLocaleString('id-ID')],
        ['Followers', rblxData.social.followers.toLocaleString('id-ID')],
        ['Following', rblxData.social.following.toLocaleString('id-ID')]
      ]

      rich.addTable(tabelProfil)
      rich.addTable(tabelSosial)

      let teksStatistik = `> 乂 ᴀᴄᴛɪᴠɪᴛʏ ꜱᴛᴀᴛᴜꜱ\n`
      teksStatistik += `╭─[ ✦ ᴘʀᴇꜱᴇɴᴄᴇ ]\n`
      teksStatistik += `${presInfo}\n`
      teksStatistik += `╰─⬣\n\n`

      teksStatistik += `> 乂 ʙɪᴏɢʀᴀꜰɪ 📝\n`
      teksStatistik += `${rblxData.description?.substring(0, 300) || 'ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴅᴇꜱᴋʀɪᴘꜱɪ.'}\n\n`

      teksStatistik += `> 乂 ᴛᴏᴘ ɢʀᴏᴜᴘꜱ (${rblxData.groups.length})\n`
      teksStatistik += `╭─[ ✦ ʟɪꜱᴛ ]\n${topGroups}\n╰─⬣\n\n`

      teksStatistik += `> 乂 ᴛᴏᴘ ɢᴀᴍᴇꜱ (${rblxData.games.length})\n`
      teksStatistik += `╭─[ ✦ ʟɪꜱᴛ ]\n${topGames}\n╰─⬣\n\n`

      teksStatistik += `> 乂 ᴛᴏᴘ ʙᴀᴅɢᴇꜱ (${rblxData.badges.length})\n`
      teksStatistik += `╭─[ ✦ ʟɪꜱᴛ ]\n${topBadges}\n╰─⬣\n\n`

      teksStatistik += `> 乂 ɪɴᴠᴇɴᴛᴏʀʏ\n`
      teksStatistik += `╭─[ ✦ ʟɪꜱᴛ ]\n${topInventory}\n╰─⬣`

      rich.addText(teksStatistik.trim())
      rich.addSuggest([`https://roblox.com/users/${rblxData.id}/profile`])

      try {
        await rich.send(jid, { quoted: fakeEventCombo })
      } catch (errRich) {
        let fallbackText = `> 乂 ʀᴏʙʟᴏx ꜱᴛᴀʟᴋ\n`
        fallbackText += `╭─[ ✦ ɪɴꜰᴏʀᴍᴀꜱɪ ]\n`
        fallbackText += `│ ⬡ ɪᴅ : \`${rblxData.id}\`\n`
        fallbackText += `│ ⬡ ᴜꜱᴇʀɴᴀᴍᴇ : \`${rblxData.username}\`\n`
        fallbackText += `│ ⬡ ᴅɪꜱᴘʟᴀʏ : \`${rblxData.displayName}\`\n`
        fallbackText += `│ ⬡ ᴠᴇʀɪꜰɪᴇᴅ : \`${rblxData.verified ? 'ʏᴇꜱ' : 'ɴᴏ'}\`\n`
        fallbackText += `│ ⬡ ᴅɪʙᴜᴀᴛ : \`${tglDibuat}\`\n`
        fallbackText += `╰─⬣\n\n`
        fallbackText += `╭─[ ✦ ꜱᴏᴄɪᴀʟ ]\n`
        fallbackText += `│ ⬡ ꜰʀɪᴇɴᴅꜱ : \`${rblxData.social.friends.toLocaleString('id-ID')}\`\n`
        fallbackText += `│ ⬡ ꜰᴏʟʟᴏᴡᴇʀꜱ : \`${rblxData.social.followers.toLocaleString('id-ID')}\`\n`
        fallbackText += `│ ⬡ ꜰᴏʟʟᴏᴡɪɴɢ : \`${rblxData.social.following.toLocaleString('id-ID')}\`\n`
        fallbackText += `╰─⬣\n\n${teksStatistik.trim()}`

        await sock.sendMessage(jid, {
          image: { url: rblxData.avatar },
          caption: fallbackText,
          contextInfo: {
            isForwarded: true,
            forwardingScore: 9999999,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.channelId,
              newsletterName: config.channelName,
              serverMessageId: 143
            }
          }
        }, { quoted: fakeEventCombo })
      }

    } catch (errorRblxStalk) {
      console.error(errorRblxStalk)
      await sock.sendMessage(jid, { text: `> ❌ @${sender.split('@')[0]} ᴛᴇʀᴊᴀᴅɪ ᴋᴇꜱᴀʟᴀʜᴀɴ ᴊᴀʀɪɴɢᴀɴ ᴀᴛᴀᴜ ꜱᴇʀᴠᴇʀ ᴀᴘɪ ᴛɪᴍᴇᴏᴜᴛ.`, mentions: [sender] }, { quoted: msg })
    }

    if (typeof reactDone === 'function') {
      await reactDone()
    } else {
      await sock.sendMessage(jid, { react: { text: '✅', key: msg.key } })
    }
  }
}

export default pluginStalk
