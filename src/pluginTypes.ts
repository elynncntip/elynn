//---------------------[ SRC: PLUGINTYPES ] -----------------------\\

import type { WASocket, proto } from 'elynn-baileys'

export interface PluginCtx {

  sock: WASocket
  jid: string
  sender: string
  msg: proto.IWebMessageInfo
  text: string
  args: string[]
  cmd: string
  prefix: string
  isOwnerMsg: boolean
  isGroup: (jid: string) => boolean
  isAdmin: (participants: any[], target: any) => boolean
  isBotAdmin: (participants: any[], sock: WASocket) => boolean
  isSenderAdmin?: boolean
  botIsAdmin?: boolean
  msgText: Record<string, string>


  messageType?: string | null


  hasQuoted?: boolean


  reply: (sock: WASocket, jid: string, text: string, msg: proto.IWebMessageInfo, opts?: any) => Promise<void>
  sendImage: (sock: WASocket, jid: string, source: string | Buffer, caption?: string, quoted?: proto.IWebMessageInfo | null) => Promise<void>
  sendVideo: (sock: WASocket, jid: string, source: string | Buffer, caption?: string, quoted?: proto.IWebMessageInfo | null) => Promise<void>
  sendAudio: (sock: WASocket, jid: string, source: string | Buffer, ptt?: boolean) => Promise<void>
  sendSticker: (sock: WASocket, jid: string, source: string | Buffer, quoted?: proto.IWebMessageInfo | null) => Promise<void>
  addExifToSticker: (webpBuffer: Buffer, packname?: string, author?: string) => Buffer
  sendDocument: (sock: WASocket, jid: string, source: string | Buffer, mimetype: string, filename: string, caption?: string, quoted?: proto.IWebMessageInfo | null) => Promise<void>





  generateWAMessageFromContent: (...args: any[]) => any
  generateForwardMessageContent: (...args: any[]) => any
  proto: typeof proto
  fakeEventCombo: proto.IWebMessageInfo


  reactLoading: () => Promise<void>
  reactDone: () => Promise<void>



  getPrefix: () => string

  setPrefix: (newPrefix: string) => string


  getBotMode: () => 'self' | 'public'
  isSelfMode: () => boolean
  setBotMode: (mode: 'self' | 'public') => string


  isSimilarityEnabled: () => boolean
  setSimilarityEnabled: (value: boolean) => boolean


  axios: any
  config: {
    botName: string
    prefix: string
    ownerNumber: string[]
    channelId: string
    channelName: string
    [key: string]: any
  }


  quoted: proto.IMessage | null
  quotedKey?: any
  quotedMessageInfo?: proto.IWebMessageInfo | null
  quotedText: string
  quotedSender: string | null
  quotedType: string | null
  getTargetJid: (msg?: proto.IWebMessageInfo) => Promise<string | null>
  normalizeLid: (jid: string) => Promise<string>
  resolveJidAliases: (value: any) => Promise<string[]>
  findGroupParticipant: (participants: any[], target: any) => Promise<any | null>
  isGroupParticipantAdmin: (participants: any[], target: any) => Promise<boolean>
  getParticipantMentionJids: (participants: any[]) => string[]
  getGroupParticipantActionJid: (participants: any[], target: any) => Promise<string | null>
  getGroupAdminInfo: (jid?: string, sender?: string, msg?: proto.IWebMessageInfo) => Promise<any | null>


  groupMetadata?: any
  groupParticipants?: any[]


  getUser: (jid: string) => Promise<any>
  updateUser: (jid: string, data: any) => Promise<void>
  addExp: (jid: string, amount: number) => Promise<any> | any
  addGold: (jid: string, amount: number) => Promise<any> | any
  addItem: (jid: string, itemId: string, qty?: number) => Promise<void>
  removeItem: (jid: string, itemId: string, qty?: number) => Promise<void>
  isRegistered: (jid: string) => Promise<boolean>
  registerUser: (jid: string, name: string, age: number) => Promise<void>


  askGPT: (prompt: string, opts?: any) => Promise<string>


  util: any
  path: typeof import('path')


  [key: string]: any
}

export interface PluginDef {

  command?: string


  aliases?: string[]

  /** Command yang ditampilkan di menu ketika beberapa trigger hanya alias hasil yang sama. */
  menuCommand?: string

  /** Trigger tambahan yang memang menghasilkan mode/output berbeda dan harus tampil di menu. */
  menuVariants?: string[]


  description?: string


  emoji?: string


  category: string


  categoryLabel?: string


  categoryEmoji?: string


  isOwner?: boolean

  isPremium?: boolean


  isGroup?: boolean


  isPrivate?: boolean


  isAdmin?: boolean


  isBotAdmin?: boolean


  needsQuoted?: boolean


  cooldown?: number

  hidden?: boolean

  requiresRpgEnabled?: boolean

  ignoreFeatureBan?: boolean

  /** Gate otomatis untuk listener keamanan grup. */
  groupSecurityKey?: 'antiPromotion' | 'antiTag' | 'antiSticker' | 'antiImage' | 'antiVideo' | 'antiAudio' | 'antiBug'


  onAllMessages?: boolean


  messageTypes?: string[]


  run: (ctx: PluginCtx) => Promise<void> | void

  /** Handler listener tambahan untuk plugin yang sekaligus memiliki command. */
  runAll?: (ctx: PluginCtx) => Promise<void> | void
}
