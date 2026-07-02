//---------------------[ SRC: EXTERNAL.D ] -----------------------\\

type Buffer = any
declare const Buffer: any

declare module 'elynn-baileys' {
  export type WASocket = any
  export const proto: any
  export const downloadContentFromMessage: any
  export const generateWAMessageFromContent: any
  export const prepareWAMessageMedia: any
  export namespace proto {
    type IWebMessageInfo = any
    type IMessage = any
  }
}

declare module 'path' {
  const path: any
  export = path
}

declare module 'node:net' {
  export function isIP(value: string): number
}

declare const process: any

declare module 'fs' {
  export const writeFileSync: any
  export const readFileSync: any
  export const existsSync: any
  export const mkdirSync: any
  export const unlinkSync: any
}

declare module 'path' {
  export const dirname: any
}

declare module 'qrcode' {
  const QRCode: {
    toBuffer(text: string, options?: Record<string, any>): Promise<Buffer>
  }
  export default QRCode
}

declare module 'sharp' {
  const sharp: any
  export default sharp
}

declare module 'node:fs' { const fs: any; export default fs; export const readFileSync: any }

declare module 'os' { const os: any; export = os }
declare module 'child_process' { export const execFile: any; export const spawn: any; export const execSync: any }
