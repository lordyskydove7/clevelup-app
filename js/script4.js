/* ===== SCRIPT PART 4 - E2EE + MEDIA STORAGE + OFFLINE QUEUE + CHAT BACKUP - VAR ===== */
var e2eePrivateKey=null,e2eePublicKeyB64=null,e2eePeerKeys={},e2eeDerived={},e2eeDecryptedCache={},e2eeRestorePrompted=false;
function e2eeB64(buf){var b=new Uint8Array(buf),s='';for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s);}
function e2eeUnB64(s){var bin=atob(s),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b.buffer;}
function e2eeDb(){return new Promise(function(resolve,reject){var req=indexedDB.open('clevelup_e2ee',1);req.onupgradeneeded=function(){req.result.createObjectStore('keys');};req.onsuccess=function(){resolve(req.result);};req.onerror=function(){reject(req.error);};});}
async function e2eeStore(mode,value){var dbx=await e2eeDb();return new Promise(function(resolve,reject){var tx=dbx.transaction('keys',mode==='get'?'readonly':'readwrite');var req=mode==='get'?tx.objectStore('keys').get('identity_'+uid()):tx.objectStore('keys').put(value,'identity_'+uid());req.onsuccess=function(){resolve(req.result);};req.onerror=function(){reject(req.error);};});}
async function ensureE2EEKeys(){
  if(!uid())throw new Error('Login first');
  if(e2eePrivateKey&&e2eePublicKeyB64)return e2eePublicKeyB64;
  var saved=await e2eeStore('get');
  if(saved&&saved.privateKey&&saved.publicKeyB64){
    e2eePrivateKey=saved.privateKey;e2eePublicKeyB64=saved.publicKeyB64;
    await db.ref('publicProfiles/'+uid()+'/e2eePublicKey').set(e2eePublicKeyB64).catch(function(){});
    return e2eePublicKeyB64;
  }
  var backup=(await db.ref('chatBackups/'+uid()).once('value')).val();
  if(backup&&backup.cipher){
    if(!e2eeRestorePrompted){e2eeRestorePrompted=true;toast('🔒 Chat backup found. Restore am to read old chats');setTimeout(function(){restoreChatKey();},600);}
    throw new Error('Restore chat backup first');
  }
  var pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
  e2eePrivateKey=pair.privateKey;
  e2eePublicKeyB64=e2eeB64(await crypto.subtle.exportKey('raw',pair.publicKey));
  await e2eeStore('put',{privateKey:e2eePrivateKey,publicKeyB64:e2eePublicKeyB64});
  await db.ref('publicProfiles/'+uid()+'/e2eePublicKey').set(e2eePublicKeyB64);
  toast('🔒 Encryption ready. Backup your chat key for Settings');
  return e2eePublicKeyB64;
}
async function e2eeSharedKey(peerUid){
  await ensureE2EEKeys();
  var pubB64=(await db.ref('publicProfiles/'+peerUid+'/e2eePublicKey').once('value')).val();
  if(!pubB64||typeof pubB64!=='string')throw new Error('This user never enable encryption yet. Make them open app/login first.');
  if(e2eePeerKeys[peerUid]&&e2eePeerKeys[peerUid]!==pubB64){delete e2eeDerived[peerUid];toast('⚠️ Security key don change for this user');}
  if(e2eeDerived[peerUid]&&e2eePeerKeys[peerUid]===pubB64)return e2eeDerived[peerUid];
  e2eePeerKeys[peerUid]=pubB64;
  var peerKey=await crypto.subtle.importKey('raw',e2eeUnB64(pubB64),{name:'ECDH',namedCurve:'P-256'},false,[]);
  var key=await crypto.subtle.deriveKey({name:'ECDH',public:peerKey},e2eePrivateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  e2eeDerived[peerUid]=key;return key;
}
async function encryptForPeer(text,peerUid){
  var key=await e2eeSharedKey(peerUid),iv=crypto.getRandomValues(new Uint8Array(12));
  var cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(String(text)));
  return 'enc:v1:'+e2eeB64(iv.buffer)+':'+e2eeB64(cipher);
}
function e2eeCacheKey(peerUid,payload){var h=0;for(var i=0;i<payload.length;i++)h=((h<<5)-h+payload.charCodeAt(i))|0;return peerUid+'|'+payload.length+'|'+h;}
async function decryptFromPeer(payload,peerUid){
  payload=String(payload||'');if(payload.indexOf('enc:v1:')!==0)return payload;
  var cacheKey=e2eeCacheKey(peerUid,payload);if(e2eeDecryptedCache[cacheKey])return e2eeDecryptedCache[cacheKey];
  try{
    var parts=payload.split(':'),key=await e2eeSharedKey(peerUid);
    var plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(e2eeUnB64(parts[2]))},key,e2eeUnB64(parts[3]));
    var text=new TextDecoder().decode(plain);
    if(Object.keys(e2eeDecryptedCache).length>300)e2eeDecryptedCache={};
    e2eeDecryptedCache[cacheKey]=text;return text;
  }catch(e){return '🔒 Encrypted message, no fit decrypt for this device';}
}
async function canMessageUser(peerUid){
  try{
    var p=(await db.ref('publicProfiles/'+peerUid+'/privacy').once('value')).val()||{};
    if(!p.whoMessage||p.whoMessage==='everyone')return true;
    if(p.whoMessage==='nobody')return false;
    if(p.whoMessage==='friends')return(await db.ref('friends/'+peerUid+'/'+uid()).once('value')).exists();
    return true;
  }catch(e){return true;}
}
setInterval(function(){if(uid()&&!e2eePrivateKey)ensureE2EEKeys().catch(function(){});},5000);

/* Chat Backup */
async function e2eePasswordKey(password,salt){
  var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:210000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function backupChatKey(){
  if(!uid())return toast('Login first');
  var password=await appPrompt('Create backup password, minimum 8 characters. If you forget am, backup loss.','');
  if(!password||password.length<8)return toast('Password must be 8+ characters');
  var confirmPass=await appPrompt('Confirm backup password','');
  if(password!==confirmPass)return toast('Password no match');
  return guard(async function(){
    await ensureE2EEKeys();
    var rawPrivate;
    try{rawPrivate=await crypto.subtle.exportKey('pkcs8',e2eePrivateKey);}
    catch(e){return toast('Old key no fit backup. Clear app data, login again, then backup before chatting.');}
    var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    var wrapKey=await e2eePasswordKey(password,salt);
    var cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},wrapKey,rawPrivate);
    await db.ref('chatBackups/'+uid()).set({type:'e2ee-key-v1',publicKey:e2eePublicKeyB64,salt:e2eeB64(salt.buffer),iv:e2eeB64(iv.buffer),cipher:e2eeB64(cipher),updatedAt:Date.now()});
    if(window.giveXP)giveXP(20,'Chat backup');
    toast('Chat backup saved 🔒');
  });
}
async function restoreChatKey(){
  if(!uid())return toast('Login first');
  var password=await appPrompt('Enter your chat backup password','');
  if(!password)return;
  return guard(async function(){
    var b=(await db.ref('chatBackups/'+uid()).once('value')).val();
    if(!b||!b.cipher)return toast('No chat backup found');
    var wrapKey=await e2eePasswordKey(password,new Uint8Array(e2eeUnB64(b.salt))),rawPrivate;
    try{rawPrivate=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(e2eeUnB64(b.iv))},wrapKey,e2eeUnB64(b.cipher));}
    catch(e){return toast('Wrong backup password');}
    e2eePrivateKey=await crypto.subtle.importKey('pkcs8',rawPrivate,{name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);
    e2eePublicKeyB64=b.publicKey;e2eeDerived={};e2eePeerKeys={};e2eeDecryptedCache={};encImgCache={};e2eeRestorePrompted=false;
    await e2eeStore('put',{privateKey:e2eePrivateKey,publicKeyB64:e2eePublicKeyB64});
    await db.ref('publicProfiles/'+uid()+'/e2eePublicKey').set(e2eePublicKeyB64);
    if(window.giveXP)giveXP(10,'Restore backup');
    toast('Chat backup restored ✅');
    if(currentChatUser&&$('messengerChatWindow')&&$('messengerChatWindow').style.display!=='none')openChat(currentChatUser);
  });
}

/* Media Storage - Cloudinary */
var CLOUDINARY_CLOUD='znbfozge';
var CLOUDINARY_PRESET='clevelup';
function dataUrlToBlob(dataUrl){var parts=dataUrl.split(','),mime=(parts[0].match(/:(.*?);/)||[])[1]||'image/jpeg',bin=atob(parts[1]),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);return new Blob([arr],{type:mime});}
async function cloudinaryUpload(file,type,filename){
  var fd=new FormData();
  fd.append('file',file,filename);
  fd.append('upload_preset',CLOUDINARY_PRESET);
  fd.append('folder','clevelup/'+uid());
  var r=await fetch('https://api.cloudinary.com/v1_1/'+CLOUDINARY_CLOUD+'/'+type+'/upload',{method:'POST',body:fd});
  var d=await r.json();
  if(!d.secure_url)throw new Error((d.error&&d.error.message)||'Cloudinary upload failed');
  return d.secure_url;
}
async function uploadCloudinaryImage(file){
  return cloudinaryUpload(file,'image','image_'+Date.now()+'.jpg');
}
async function uploadPublicImage(dataUrl){
  if(!dataUrl||typeof dataUrl!=='string'||dataUrl.indexOf('data:')!==0)return dataUrl||'';
  return uploadCloudinaryImage(dataUrlToBlob(dataUrl));
}
async function uploadEncryptedChatCipher(cipher,ivB64){
  var url=await cloudinaryUpload(new Blob([cipher],{type:'application/octet-stream'}),'raw','chat_'+Date.now()+'.bin');
  return 'encimg:v1:'+ivB64+':'+url;
}
async function uploadEncryptedChatImage(dataUrl,peerUid){
  var blob=dataUrlToBlob(dataUrl),key=await e2eeSharedKey(peerUid),iv=crypto.getRandomValues(new Uint8Array(12));
  var cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,await blob.arrayBuffer());
  return uploadEncryptedChatCipher(cipher,e2eeB64(iv.buffer));
}
async function encryptChatImage(dataUrl,peerUid){return uploadEncryptedChatImage(dataUrl,peerUid);}
var encImgCache={};
async function decryptChatImage(value,peerUid){
  if(!value||value.indexOf('encimg:v1:')!==0)return value||'';
  if(encImgCache[value])return encImgCache[value];
  try{
    var rest=value.slice(10),sep=rest.indexOf(':'),ivB64=rest.slice(0,sep),url=rest.slice(sep+1);
    var cipher=await (await fetch(url)).arrayBuffer(),key=await e2eeSharedKey(peerUid);
    var plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(e2eeUnB64(ivB64))},key,cipher);
    if(Object.keys(encImgCache).length>100){Object.values(encImgCache).forEach(function(u){URL.revokeObjectURL(u);});encImgCache={};}
    var objUrl=URL.createObjectURL(new Blob([plain],{type:'image/jpeg'}));encImgCache[value]=objUrl;return objUrl;
  }catch(e){return 'icon-192.png';}
}

/* Offline Queue */
function outboxDb(){return new Promise(function(resolve,reject){var req=indexedDB.open('clevelup_outbox',1);req.onupgradeneeded=function(){req.result.createObjectStore('queue',{keyPath:'id'});};req.onsuccess=function(){resolve(req.result);};req.onerror=function(){reject(req.error);};});}
async function outboxPut(item){var dbx=await outboxDb();return new Promise(function(resolve,reject){var req=dbx.transaction('queue','readwrite').objectStore('queue').put(item);req.onsuccess=function(){resolve();};req.onerror=function(){reject(req.error);};});}
async function outboxAdd(item){
  if(!item.id)item.id='msg_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);
  if(!await canMessageUser(item.to))throw new Error('This user no dey accept messages from you 🔒');
  if(item.imageData){
    var blob=dataUrlToBlob(item.imageData),key=await e2eeSharedKey(item.to),iv=crypto.getRandomValues(new Uint8Array(12));
    var cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,await blob.arrayBuffer());
    item.imageCipher=e2eeB64(cipher);item.imageIv=e2eeB64(iv.buffer);delete item.imageData;
  }
  item.attempts=item.attempts||0;
  return outboxPut(item);
}
async function outboxAll(){var dbx=await outboxDb();return new Promise(function(resolve,reject){var req=dbx.transaction('queue','readonly').objectStore('queue').getAll();req.onsuccess=function(){resolve(req.result||[]);};req.onerror=function(){reject(req.error);};});}
async function outboxDelete(id){var dbx=await outboxDb();return new Promise(function(resolve){var req=dbx.transaction('queue','readwrite').objectStore('queue').delete(id);req.onsuccess=function(){resolve();};req.onerror=function(){resolve();};});}
var flushingOutbox=false;
async function flushOutbox(){
  if(flushingOutbox||!uid()||!navigator.onLine)return;
  flushingOutbox=true;
  try{
    var items=(await outboxAll()).filter(function(x){return x.from===uid();}).sort(function(a,b){return a.time-b.time;});
    for(var i=0;i<items.length;i++){
      var it=items[i];
      try{
        if(!await canMessageUser(it.to)){await outboxDelete(it.id);continue;}
        var image=it.uploadedImage||'';
        if(!image&&it.imageCipher){
          image=await uploadEncryptedChatCipher(e2eeUnB64(it.imageCipher),it.imageIv);
          it.uploadedImage=image;delete it.imageCipher;delete it.imageIv;await outboxPut(it);
        }
        if(!image&&it.imageData){
          image=await uploadEncryptedChatImage(it.imageData,it.to);
          it.uploadedImage=image;delete it.imageData;await outboxPut(it);
        }
        await db.ref('chats/'+it.chatId+'/'+it.id).set({from:it.from,to:it.to,text:it.text||'',image:image,time:it.time,replyTo:it.replyTo||'',encrypted:!!it.text});
        await db.ref('userChats/'+it.to+'/'+it.from).update({name:it.fromName,lastText:it.preview,lastMessage:it.preview,time:it.time}).catch(function(){});
        await db.ref('userChats/'+it.from+'/'+it.to).update({lastText:it.preview,lastMessage:it.preview,time:it.time}).catch(function(){});
        await outboxDelete(it.id);
      }catch(e){
        it.attempts=(it.attempts||0)+1;
        if(it.attempts>=8){await outboxDelete(it.id);toast('One queued message failed after many retries');continue;}
        await outboxPut(it).catch(function(){});
        break;
      }
    }
    if(items.length&&currentChatUser&&$('messengerChatWindow')&&$('messengerChatWindow').style.display!=='none')openChat(currentChatUser);
  }finally{flushingOutbox=false;}
}
window.addEventListener('online',function(){toast('Back online, sending queued messages');flushOutbox();});
setInterval(flushOutbox,10000);

/* E2EE session reset + publish saved key */
var e2eeSessionUid=null;
setInterval(function(){
  var currentUid=uid()||null;
  if(currentUid!==e2eeSessionUid){
    e2eeSessionUid=currentUid;
    e2eePrivateKey=null;
    e2eePublicKeyB64=null;
    e2eePeerKeys={};
    e2eeDerived={};
    e2eeDecryptedCache={};
    Object.values(encImgCache).forEach(function(u){URL.revokeObjectURL(u);});
    encImgCache={};
    e2eeRestorePrompted=false;
    if(currentUid)ensureE2EEKeys().catch(function(){});
  }
},2000);

/* Prevent accidental page editing */
document.designMode='off';
if(document.body)document.body.removeAttribute('contenteditable');
document.querySelectorAll('[contenteditable]').forEach(function(el){
  if(el.tagName!=='INPUT'&&el.tagName!=='TEXTAREA')el.removeAttribute('contenteditable');
});
/* END SCRIPT PART 4 */
