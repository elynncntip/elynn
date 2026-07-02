//---------------------[ PLUGIN: AI / MISTRAL ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import crypto from 'crypto'

const headers = {
  'User-Agent': 'le-chat-mobile/2.3.0 (build:20300173; os_name:ios; device_category:smartphone; device_model:iPhone 14 Pro; device_manufacturer:Apple)',
  'Accept-Language': 'en',
  'Accept': '*/*',
  'Content-Type': 'application/json'
}

function generateUUID() {
  return crypto.randomUUID()
}

function parseCookies(arr: string[] | undefined) {
  return Object.fromEntries(
    (arr || []).map(c => {
      const [pair] = c.split(';')
      const i = pair.indexOf('=')
      return i < 0 ? [] : [pair.slice(0, i).trim(), pair.slice(i + 1).trim()]
    }).filter(e => e.length)
  )
}

async function getSession(axios: any) {
  const url = 'https://chat.mistral.ai/api/trpc/event.sendEventToDatalake,event.sendEventToDatalake?batch=1'
  const payload = {
    "0": { "json": { "name": "app_downloaded", "properties": {} } },
    "1": {
      "json": {
        "name": "app_started", "properties": {
          "os": "iOS", "osVersion": "17.4.1", "deviceManufacturer": "Apple", "screenWidth": 393, "screenHeight": 852, "windowWidth": 393, "windowHeight": 852, "pixelRatio": 3, "fontScale": 1, "deviceColorScheme": "light", "preferredLocale": "id-ID", "permissions": { "notifications": "undetermined", "camera": "undetermined", "mediaLibrary": "denied" }
        }
      }
    }
  }

  const res = await axios.post(url, payload, { headers })
  const jar = parseCookies(res.headers['set-cookie'])
  const cookieString = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ')

  await axios.post('https://chat.mistral.ai/api/trpc/user.acceptToS?batch=1',
    { "0": { "json": {} } },
    { headers: { ...headers, 'Cookie': cookieString } }
  )

  return { cookieString, stableIdentifier: generateUUID() }
}

async function createChat(messageText: string, auth: any, axios: any) {
  const url = `https://chat.mistral.ai/api/trpc/message.newChat?batch=1`
  const payload = {
    "0": {
      "json": {
        "files": [],
        "content": [{ "type": "text", "text": messageText }],
        "transcriptionsMetadata": null, "agentId": null, "agentsApiAgentId": null, "features": ["beta-websearch"], "integrations": [], "libraries": [], "productType": "chat", "projectId": null, "incognito": null, "chatId": null, "parentId": null, "parentVersion": null
      },
      "meta": { "values": { "transcriptionsMetadata": ["undefined"], "agentId": ["undefined"], "agentsApiAgentId": ["undefined"], "projectId": ["undefined"], "incognito": ["undefined"], "chatId": ["undefined"], "parentId": ["undefined"], "parentVersion": ["undefined"] }, "v": 1 }
    }
  }

  const r = await axios.post(url, payload, {
    headers: { ...headers, 'Cookie': auth.cookieString }
  })

  return r.data[0].result.data.json.chatId
}

async function scrapeMistral(prompt: string, auth: any, chatId: string | null, axios: any) {
  if (!auth) {
    auth = await getSession(axios)
  }

  const isNewChat = !chatId
  if (isNewChat) {
    chatId = await createChat(prompt, auth, axios)
  }

  const messageId = generateUUID()

  const payload = {
    "chatId": chatId,
    "stableAnonymousIdentifier": auth.stableIdentifier,
    "platform": "mobile",
    "clientPromptData": {
      "currentDate": new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      "userTimezone": "T+00:00 (Asia/Makassar)"
    },
    "shouldAwaitStreamBackgroundTasks": true,
    "shouldUseMessagePatch": true,
    "supportedTaskCallbacks": ["ask_user_question", "ask_user_confirmation", "collect_workflow_input", "delegate_workflow_execution", "enable_connector"],
    "features": ["beta-websearch"],
    "integrations": [],
    "libraries": [],
    "mode": isNewChat ? "start" : "append",
    "messageId": isNewChat ? undefined : messageId,
    "messageInput": isNewChat ? undefined : [{ "type": "text", "text": prompt }],
    "disabledFeatures": isNewChat ? ["memory-inference"] : undefined,
    "messageFiles": isNewChat ? undefined : []
  }

  const stream = await axios.post('https://chat.mistral.ai/api/chat', payload, {
    headers: {
      ...headers,
      'Cookie': auth.cookieString,
      'Accept': 'text/event-stream'
    },
    responseType: 'stream'
  })

  return new Promise((resolve, reject) => {
    let text = ''
    let buf = ''

    stream.data.on('data', (chunk: any) => {
      buf += chunk.toString()
      const lines = buf.split('\n')
      buf = lines.pop() || ''

      for (let line of lines) {
        line = line.trim()
        if (!line) continue

        const match = line.match(/^\d+:(.*)/)
        if (match) {
          try {
            const data = JSON.parse(match[1])
            if (data.json && data.json.patches) {
              for (const patch of data.json.patches) {
                if (patch.op === 'append' && patch.path.includes('/text')) {
                  text += patch.value
                } else if (patch.op === 'replace' && patch.path === '/contentChunks') {
                  if (Array.isArray(patch.value) && patch.value.length > 0 && patch.value[0].text) {
                    text += patch.value[0].text
                  }
                }
              }
            }
          } catch {}
        }
      }
    })

    stream.data.on('end', () => {
      resolve({ response: text.trim(), chatId, auth })
    })

    stream.data.on('error', reject)
  })
}

const plugin: PluginDef = {
  command: 'mistral',
  aliases: ['mistralai', 'lechat'],
  description: '𝗠𝗲𝗹𝗮𝗸𝘂𝗸𝗮𝗻 𝗽𝗲𝗿𝗰𝗮𝗸𝗮𝗽𝗮𝗻 𝗶𝗻𝘁𝗲𝗿𝗮𝗸𝘁𝗶𝗳 𝗯𝗲𝗿𝘀𝗮𝗺𝗮 𝗮𝘀𝗶𝘀𝘁𝗲𝗻 𝗽𝗶𝗻𝘁𝗮𝗿 𝗠𝗶𝘀𝘁𝗿𝗮𝗹 𝗔𝗜',
  emoji: '🤖',
  category: 'ai',
  categoryLabel: '𝗔𝗜',
  categoryEmoji: '🧠',
  isOwner: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  isBotAdmin: false,
  needsQuoted: false,
  cooldown: 0,
  onAllMessages: false,

  async run({ sock, jid, msg, text, reply, reactLoading, reactDone, axios, config }: PluginCtx) {
    if (!text) {
      return await reply(sock, jid, '> ⬡ *ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ*\n\nᴄᴏɴᴛᴏʜ: `.mistral jelaskan teori relativitas`', msg)
    }

    await reactLoading()
    try {
      const result: any = await scrapeMistral(text, null, null, axios)

      const captionPesan = `> 乂 *ᴍɪꜱᴛʀᴀʟ ᴀɪ ᴄʜᴀᴛ*\n\n` +
                           `• *ᴀᴜᴛʜᴏʀ:* *ᴍɪꜱᴛʀᴀʟ ᴀɪ ꜱʏꜱᴛᴇᴍ*\n` +
                           `• *ǫᴜᴇʀʏ:* _${text}_\n\n` +
                           `*ʀᴇꜱᴘᴏɴꜱ:*\n${result.response}`

      const rahasiaPesanAcaraPalsuBuffer = Buffer.from(Array.from({ length: 32 }, () => Math.floor(Math.random() * 256)))
      const kutipanPalsuInteraktifAcara = {
        key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: jid, id: 'ELYNN_MISTRAL_CORE_' + process.hrtime.bigint().toString(36).toUpperCase() },
        message: {
          messageContextInfo: { messageSecret: rahasiaPesanAcaraPalsuBuffer, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          eventMessage: {
            name: `🤖 *𝗠𝗜𝗦𝗧𝗥𝗔𝗟 𝗔𝗜 𝗔𝗦𝗦𝗜𝗦𝗧𝗔𝗡𝗧*`,
            description: `📢 ᴄʜᴀᴛ ɪᴅ: ${result.chatId}\n📅 ᴍɪꜱᴛʀᴀʟ ɴᴇᴛᴡᴏʀᴋ ꜱʏꜱᴛᴇᴍ`,
            startTime: Math.floor(new Date().getTime() / 1000) - 3600,
            endTime: Math.floor(new Date().getTime() / 1000) + 86400,
            isCanceled: false,
            extraGuestsAllowed: true,
            location: { name: `ᴍɪꜱᴛʀᴀʟ ᴘʀɪᴠᴀᴛᴇ ᴄᴏʀᴇ`, address: `https://chat.mistral.ai` }
          }
        }
      }

      await sock.sendMessage(jid, {
        text: captionPesan,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 9999999,
          forwardedNewsletterMessageInfo: { newsletterJid: config.channelId, newsletterName: config.channelName, serverMessageId: 143 }
        }
      }, { quoted: kutipanPalsuInteraktifAcara })

    } catch (err: any) {
      await reply(sock, jid, `> ❌ *ᴇʀʀᴏʀ:* ${err.message}`, msg)
    } finally {
      await reactDone()
    }
  }
}

export default plugin
