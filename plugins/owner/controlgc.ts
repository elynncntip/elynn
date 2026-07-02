//---------------------[ PLUGIN: OWNER / CONTROLGC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { setPendingInput } from '../../lib/interactiveInput.js'
import { executeKickall } from '../../lib/groupState.js'
import { downloadContentFromMessage } from 'elynn-baileys'

function inviteCode(value: string) {
  const text=String(value||'').trim(); return text.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]{15,30})/i)?.[1] || (/^[A-Za-z0-9_-]{15,30}$/.test(text)?text:'')
}
function participantJid(p:any){ return p?.id||p?.jid||p?.phoneNumber||p?.lid||'' }
function isAdmin(p:any){ return p?.admin==='admin'||p?.admin==='superadmin' }
function numberOf(jid:string){ return String(jid||'').split('@')[0].split(':')[0] }
async function resolveGroup(ctx:PluginCtx, code:string){
  const info=await ctx.sock.groupGetInviteInfo(code)
  const jid=info?.id||info?.jid
  if(!jid)throw new Error('Grup dari kode undangan tidak ditemukan')
  const metadata=await ctx.sock.groupMetadata(jid)
  const botNumbers=await botNumberSet(ctx)
  const bot=metadata.participants?.find((p:any)=>botNumbers.has(numberOf(participantJid(p))))
  return {jid,metadata,botIsAdmin:isAdmin(bot)}
}
async function botNumberSet(ctx:PluginCtx){
  const botAliases=await ctx.resolveJidAliases(ctx.sock.user?.id||ctx.sock.user?.jid||'')
  const set=new Set(botAliases.map(numberOf))
  set.add(numberOf(ctx.sock.user?.id||''))
  set.add(numberOf(ctx.sock.user?.jid||''))
  return set
}
function baseButton(ctx:PluginCtx,title:string,body:string){ const b=new Button(ctx.sock);b.setTitle(title);b.setBody(body);b.setFooter('ElynnBot Group Control');return b }
async function sendMenu(ctx:PluginCtx,code:string){
  const {metadata,botIsAdmin}=await resolveGroup(ctx,code)
  const b=baseButton(ctx,'CONTROL GROUP',`*${metadata.subject}*\n${metadata.participants?.length||0} anggota\nBot admin: ${botIsAdmin?'Ya':'Tidak'}`)
  b.addSelection('Pilih tindakan')
  b.makeSection('INFO').makeRow('INFO','Lihat PP Grup','Kirim foto profil grup',`${ctx.prefix}controlgc pp ${code}`).makeRow('INFO','Lihat Info Grup','Metadata dan status grup',`${ctx.prefix}controlgc info ${code}`)
  b.makeSection('BROADCAST').makeRow('PESAN','Hidetag','Kirim pesan dengan mention tersembunyi',`${ctx.prefix}controlgc hidetag ${code}`).makeRow('GRUP','Set Deskripsi','Ubah deskripsi grup',`${ctx.prefix}controlgc setdesc ${code}`).makeRow('LINK','Revoke Link','Reset link undangan',`${ctx.prefix}controlgc resetlink ${code}`)
  if(botIsAdmin){b.makeSection('MODERASI').makeRow('MEMBER','Kick Member','Pilih anggota non-admin',`${ctx.prefix}controlgc kicklist ${code} 0`).makeRow('MASSAL','Kickall','Keluarkan semua non-admin',`${ctx.prefix}controlgc kickall ${code}`).makeRow('MEDIA','Set PP Grup','Kirim/reply gambar berikutnya',`${ctx.prefix}controlgc setpp ${code}`).makeRow('SETTING','Mute / Unmute','Toggle announcement mode',`${ctx.prefix}controlgc mute ${code}`)}
  b.makeSection('LINK').makeRow('LINK','Ambil Link','Tampilkan link aktif',`${ctx.prefix}controlgc link ${code}`).makeRow('LINK','Reset Link','Buat link baru',`${ctx.prefix}controlgc resetlink ${code}`)
  await b.send(ctx.jid,{quoted:ctx.msg})
}
async function downloadImage(msg:any){
  let m=msg?.message||{};for(let i=0;i<5;i++){if(m.ephemeralMessage?.message)m=m.ephemeralMessage.message;else if(m.viewOnceMessage?.message)m=m.viewOnceMessage.message;else if(m.viewOnceMessageV2?.message)m=m.viewOnceMessageV2.message;else break}
  const values=Object.values(m) as any[];const quoted=values.map(v=>v?.contextInfo?.quotedMessage).find(Boolean)
  let chosen:any=null,mediaType:'image'|'document'='image'
  if((m as any).imageMessage)chosen=(m as any).imageMessage
  else if(quoted?.imageMessage)chosen=quoted.imageMessage
  else if((m as any).documentMessage?.mimetype?.startsWith('image/')){chosen=(m as any).documentMessage;mediaType='document'}
  else if(quoted?.documentMessage?.mimetype?.startsWith('image/')){chosen=quoted.documentMessage;mediaType='document'}
  if(!chosen)throw new Error('Kirim atau reply gambar')
  const stream=await downloadContentFromMessage(chosen,mediaType);const chunks:Buffer[]=[];for await(const c of stream)chunks.push(Buffer.from(c));return Buffer.concat(chunks)
}

const plugin:PluginDef={
  command:'controlgc',aliases:['kontrolgc'],description:'Kontrol grup penuh dari private chat',emoji:'🛡️',category:'owner',isOwner:true,isPrivate:true,
  async run(ctx:PluginCtx){
    const [first='',second='',third='']=ctx.args
    const initial=inviteCode(first)
    if(initial)return sendMenu(ctx,initial)
    const action=String(first||'').toLowerCase(),code=inviteCode(second)
    if(!action||!code)return ctx.reply(ctx.sock,ctx.jid,`> Format: \`${ctx.prefix}controlgc <link_atau_kode_grup>\``,ctx.msg)
    const {jid:groupJid,metadata,botIsAdmin}=await resolveGroup(ctx,code)
    const requireAdmin=()=>{if(!botIsAdmin)throw new Error('Bot bukan admin di grup tersebut')}
    if(action==='menu')return sendMenu(ctx,code)
    if(action==='pp'){let url='';try{url=await ctx.sock.profilePictureUrl(groupJid,'image')}catch{};if(!url)throw new Error('Foto profil grup tidak tersedia');await ctx.sendImage(ctx.sock,ctx.jid,url,`PP grup *${metadata.subject}*`,ctx.msg);return}
    if(action==='info'){let link='Tidak dapat diambil';try{link=`https://chat.whatsapp.com/${await ctx.sock.groupInviteCode(groupJid)}`}catch{};const admins=(metadata.participants||[]).filter(isAdmin).length;return ctx.reply(ctx.sock,ctx.jid,[`*INFO GRUP*`,`Nama: ${metadata.subject}`,`JID: ${groupJid}`,`Owner: ${metadata.owner||'-'}`,`Anggota: ${metadata.participants?.length||0}`,`Admin: ${admins}`,`Mode: ${metadata.announce?'Hanya admin':'Semua anggota'}`,`Restrict: ${metadata.restrict?'Aktif':'Nonaktif'}`,`Deskripsi: ${metadata.desc||'-'}`,`Link: ${link}`].join('\n'),ctx.msg)}
    if(action==='link'){requireAdmin();const link=`https://chat.whatsapp.com/${await ctx.sock.groupInviteCode(groupJid)}`;const b=baseButton(ctx,'LINK GRUP',link);b.addCopy('Salin link',link);b.addReply('Reset link',`${ctx.prefix}controlgc resetlink ${code}`);return b.send(ctx.jid,{quoted:ctx.msg})}
    if(action==='resetlink'){requireAdmin();await ctx.sock.groupRevokeInvite(groupJid);const link=`https://chat.whatsapp.com/${await ctx.sock.groupInviteCode(groupJid)}`;return ctx.reply(ctx.sock,ctx.jid,`> ✅ Link berhasil direset.\n${link}`,ctx.msg)}
    if(action==='hidetag'){requireAdmin();setPendingInput({sender:ctx.sender,jid:ctx.jid,label:'controlgc-hidetag',handler:async next=>{const text=String(next.body||'').trim();if(!text)throw new Error('Pesan tidak boleh kosong');const fresh=await ctx.sock.groupMetadata(groupJid);await ctx.sock.sendMessage(groupJid,{text,mentions:(fresh.participants||[]).map(participantJid).filter(Boolean)});await next.reply(next.sock,next.jid,`> ✅ Hidetag terkirim ke *${fresh.subject}*.`,next.msg)}});return ctx.reply(ctx.sock,ctx.jid,`Ketik pesan yang ingin dikirim: (ketik ${ctx.prefix}batal untuk membatalkan)`,ctx.msg)}
    if(action==='setdesc'){requireAdmin();setPendingInput({sender:ctx.sender,jid:ctx.jid,label:'controlgc-desc',handler:async next=>{const text=String(next.body||'').trim();if(!text)throw new Error('Deskripsi tidak boleh kosong');await ctx.sock.groupUpdateDescription(groupJid,text);await next.reply(next.sock,next.jid,'> ✅ Deskripsi grup diperbarui.',next.msg)}});return ctx.reply(ctx.sock,ctx.jid,'Ketik deskripsi grup yang baru:',ctx.msg)}
    if(action==='setpp'){requireAdmin();setPendingInput({sender:ctx.sender,jid:ctx.jid,type:'image',label:'controlgc-pp',handler:async next=>{const buffer=await downloadImage(next.msg);await ctx.sock.updateProfilePicture(groupJid,buffer);await next.reply(next.sock,next.jid,'> ✅ Foto profil grup diperbarui.',next.msg)}});return ctx.reply(ctx.sock,ctx.jid,'Kirim atau reply gambar yang akan dijadikan PP grup:',ctx.msg)}
    if(action==='mute'){requireAdmin();const next=metadata.announce?'not_announcement':'announcement';await ctx.sock.groupSettingUpdate(groupJid,next);return ctx.reply(ctx.sock,ctx.jid,`> ✅ Grup sekarang ${next==='announcement'?'dimute (hanya admin)':'dibuka untuk semua anggota'}.`,ctx.msg)}
    if(action==='kicklist'){requireAdmin();const page=Math.max(0,Number(third)||0),perPage=8;const botNumbers=await botNumberSet(ctx);const members=(metadata.participants||[]).filter((p:any)=>!isAdmin(p)&&!botNumbers.has(numberOf(participantJid(p))));const pages=Math.max(1,Math.ceil(members.length/perPage));const current=Math.min(page,pages-1);const b=baseButton(ctx,'PILIH MEMBER',`${metadata.subject}\nHalaman ${current+1}/${pages}`);b.addSelection('Pilih member');b.makeSection('MEMBER NON-ADMIN');for(const p of members.slice(current*perPage,(current+1)*perPage)){const target=participantJid(p);b.makeRow('MEMBER',`+${numberOf(target)}`,'Tap untuk langsung kick',`${ctx.prefix}controlgc kick ${code} ${target}`)}if(current>0)b.makeRow('NAVIGASI','← Prev','Halaman sebelumnya',`${ctx.prefix}controlgc kicklist ${code} ${current-1}`);if(current<pages-1)b.makeRow('NAVIGASI','Next →','Halaman berikutnya',`${ctx.prefix}controlgc kicklist ${code} ${current+1}`);return b.send(ctx.jid,{quoted:ctx.msg})}
    if(action==='kick'){requireAdmin();const target=third;const participant=(metadata.participants||[]).find((p:any)=>participantJid(p)===target||numberOf(participantJid(p))===numberOf(target));if(!participant||isAdmin(participant))throw new Error('Target tidak ditemukan atau merupakan admin');await ctx.sock.groupParticipantsUpdate(groupJid,[participantJid(participant)],'remove');return ctx.reply(ctx.sock,ctx.jid,`> ✅ +${numberOf(participantJid(participant))} dikeluarkan dari grup.`,ctx.msg)}
    if(action==='kickall'){requireAdmin();const b=baseButton(ctx,'KONFIRMASI KICKALL',`Operasi ini akan mengeluarkan semua member non-admin dari *${metadata.subject}*.`);b.addReply('Ya, kickall',`${ctx.prefix}controlgc kickallconfirm ${code}`);b.addReply('Batal',`${ctx.prefix}controlgc ${code}`);return b.send(ctx.jid,{quoted:ctx.msg})}
    if(action==='kickallconfirm'){requireAdmin();const ownerAliases=await ctx.resolveJidAliases(ctx.sender);const botAliases=await ctx.resolveJidAliases(ctx.sock.user?.id||'');const result=await executeKickall(ctx.sock,groupJid,metadata.participants,{protectedJids:[...ownerAliases,...botAliases,ctx.sender,ctx.sock.user?.id||'']});return ctx.reply(ctx.sock,ctx.jid,`> ✅ Kickall selesai. ${result.total} member dikeluarkan.`,ctx.msg)}
    throw new Error('Aksi controlgc tidak dikenal')
  }
}
export default plugin
