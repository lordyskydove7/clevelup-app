// ===== MAIN SCRIPT - ClevelUp - PART 1 FULL VAR =====
var BACKEND_URL="https://clevelup-backend.onrender.com";
var firebaseConfig={apiKey:"AIzaSyC4lgaubwmhqoItU9bcJDm16q3PZuUeRFM",authDomain:"clevelup-d1778.firebaseapp.com",databaseURL:"https://clevelup-d1778-default-rtdb.firebaseio.com",projectId:"clevelup-d1778",storageBucket:"clevelup-d1778.firebasestorage.app",messagingSenderId:"271560217536",appId:"1:271560217536:web:fdea83d33599f51647ae25"};
if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
var auth=firebase.auth(),db=firebase.database(),storage=null;
try{storage=firebase.storage();}catch(e){console.log('Storage no load',e);}
function safeParseArray(key){try{var v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[];}catch(e){return[];}}
var currentUser=null,myProfile={},marketCat='All',marketItems=[],cart=safeParseArray('clevel_cart'),currentChatId=null,currentChatUser=null,currentFriendUid=null,currentGCP=null,currentGCPType='group',replyTo=null,chatMedia=null,balanceHidden=false,confirmationResult=null,selectedMsg=null,selectedFriend=null,selectedChat=null,lastChatTime=0,wishlist=safeParseArray('clevel_wishlist');
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var escapeHtml=esc;
var money2=function(n){return Math.round(Number(n||0)*100)/100;};
var fmt=function(n){return'₦'+money2(n).toLocaleString('en-NG',{minimumFractionDigits:2,maximumFractionDigits:2});};
var earnMoney=fmt;
var uid=function(){return auth.currentUser?auth.currentUser.uid:'';};
var sendMoneyKey=null,sendMoneyBusy=false,withdrawKey=null,withdrawBusy=false,billRequestKey=null,billBusy=false;
function makeIdemKey(prefix){return prefix+'_'+uid()+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);}
var avatar=function(u){return(u&&u.photoURL)||(u&&u.pic)||'icon-192.png';};
function safeImg(s){var v=String(s||'');if(v.indexOf('data:')===0&&v.indexOf(';base64,')!==-1)return esc(v);if(v.indexOf('blob:')===0)return esc(v);if(/^https:\/\/(lordyskydove7\.github\.io|firebasestorage\.googleapis\.com|storage\.googleapis\.com|lh3\.googleusercontent\.com|res\.cloudinary\.com)\//.test(v))return esc(v);if(/^[A-Za-z0-9._\/-]+$/.test(v)&&v.indexOf('..')===-1)return esc(v);return'icon-192.png';}
function safeId(s){return String(s||'').replace(/[^A-Za-z0-9_-]/g,'');}
function compressImageFile(file,maxSize,quality){maxSize=maxSize||900;quality=quality||0.72;return new Promise(function(resolve,reject){var r=new FileReader();r.onerror=function(){reject(new Error('Image read failed'));};r.onload=function(){var img=new Image();img.onerror=function(){reject(new Error('Invalid image'));};img.onload=function(){var sc=Math.min(1,maxSize/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',quality));};img.src=r.result;};r.readAsDataURL(file);});}
function makeReferralCode(user){return((user&&user.uid)||'').slice(0,8).toUpperCase();}
function makeUsername(name,email){var b=String(name||email||'user').toLowerCase().split('@')[0].replace(/[^a-z0-9_]/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'').slice(0,14)||'user';return b+'_'+Math.random().toString(36).slice(2,6);}
async function syncPublicProfile(user,profile){
  if(!user||!profile)return;
  var xp=Math.max(0,Number(profile.xp)||0);
  var level=typeof levelFromXP==='function'?levelFromXP(xp):Math.max(1,Number(profile.level)||1);
  var rank=typeof rankForLevel==='function'?rankForLevel(level):(profile.rank||'Rookie');
  var data={
    name:String(profile.name||user.displayName||'User').slice(0,80),
    photoURL:profile.photoURL||profile.pic||user.photoURL||'icon-192.png',
    bio:String(profile.bio||'').slice(0,300),
    username:String(profile.username||'').replace(/^@/,'').toLowerCase(),
    referralCode:profile.referralCode||makeReferralCode(user),
    xp:xp,level:level,rank:rank,
    streak:Math.max(0,Number(profile.streak)||0),
    online:!!getSetting('settingOnline',false)&&!document.hidden,
    updatedAt:Date.now()
  };
  if(getSetting('settingLastSeen',false))data.lastSeen=Date.now();
  await db.ref('publicProfiles/'+user.uid).update(data);
}
async function ensureUsernameClaim(){if(!currentUser||!myProfile.username)return;try{var owner=(await db.ref('usernames/'+myProfile.username).once('value')).val();if(owner===currentUser.uid)return;var d=await backendJson('/api/username/change','POST',{username:myProfile.username});myProfile.username=d.username;}catch(e){console.log('Username claim:',e.message);}}
function setupAmountInputs(){['addAmount','addAmountModal','sendAmount','withdrawAmount','billAmount','opayAmount','paystackAmount','addAmountModal'].forEach(function(id){var e=$(id);if(e){e.type='number';e.step='0.01';e.min='0';e.inputMode='decimal';}});}
document.addEventListener('DOMContentLoaded',setupAmountInputs);
function toast(m){var b=$('toastBox')||$('toast');if(!b){b=document.createElement('div');b.id='toastBox';b.style.cssText='position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:99999;background:#1F1A33;color:#fff;padding:12px 16px;border-radius:12px;max-width:90%;text-align:center;display:none';document.body.appendChild(b);}b.textContent=String(m||'');b.classList.add('show');b.style.display='block';clearTimeout(b._timer);b._timer=setTimeout(function(){b.style.display='none';b.classList.remove('show');},3200);}
function giveXP(amount,reason){if(typeof awardXP==='function')awardXP(amount,reason);}
function openModal(id){var e=$(id);if(e){e.style.display='flex';e.classList.add('show');}}
function closeModal(id){var e=$(id);if(e){e.style.display='none';e.classList.remove('show');}}
document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('.modal').forEach(function(m){m.addEventListener('click',function(e){if(e.target===m)closeModal(m.id);});});});
var APP_CONFIG={paystackPublicKey:"",opayNumber:"",opayName:"ClevelUp"},configLoaded=false;
async function loadAppConfig(){
  if(configLoaded)return APP_CONFIG;
  try{
    var ctrl=typeof AbortController!=='undefined'?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},8000):null;
    var r=await fetch(BACKEND_URL+'/api/config',ctrl?{signal:ctrl.signal}:undefined);
    if(timer)clearTimeout(timer);
    if(r.ok){var d=await r.json();if(d.paystackPublicKey)APP_CONFIG.paystackPublicKey=d.paystackPublicKey;if(d.opayNumber)APP_CONFIG.opayNumber=d.opayNumber;if(d.opayName)APP_CONFIG.opayName=d.opayName;configLoaded=true;}
  }catch(e){console.log('config load fail',e);}
  return APP_CONFIG;
}
loadAppConfig();
async function authHeaders(){if(!auth.currentUser)throw new Error('Login first');return{'Content-Type':'application/json','Authorization':'Bearer '+(await auth.currentUser.getIdToken())};}
async function backendJson(path,method,body){var o={method:method||'GET',headers:await authHeaders()};if(body!==undefined)o.body=JSON.stringify(body);var r;try{r=await fetch(BACKEND_URL+path,o);}catch(e){throw new Error('Failed to fetch backend. Check network, backend fit dey wake up, retry.');}var d=await r.json().catch(function(){return{};});if(!r.ok||d.success===false)throw new Error(d.message||d.error||('Backend error '+r.status));return d;}
function getSetting(id,def){if(def===undefined)def=true;try{var s=JSON.parse(localStorage.getItem('clevel_settings')||'{}'),map={settingSound:'sound',settingPush:'push',settingChatNotif:'chatNotif',settingMarketNotif:'marketNotif',settingPublicProfile:'publicProfile',settingOnline:'online',settingLastSeen:'lastSeen',settingAllowRequests:'allowRequests',settingReadReceipt:'readReceipt',settingEnterSend:'enterSend',settingShowBalance:'showBalance'},k=map[id];if(k&&s[k]!==undefined)return s[k];}catch(e){}var e=document.getElementById(id);if(!e)return def;return e.type==='checkbox'?e.checked:e.value;}
function chk(id,def){var e=document.getElementById(id);return e?e.checked:def;}
function val(id,def){var e=document.getElementById(id);return e?e.value:def;}
function applyFontSize(s){document.body.style.fontSize=s==='small'?'13px':s==='large'?'17px':'15px';}
var themeMedia=null,themeApplyFn=null;
function setAppTheme(v){v=v||'auto';themeApplyFn=function(){var r=v==='auto'?((window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'):v;document.documentElement.dataset.theme=r;document.body.dataset.theme=r;document.body.classList.toggle('light',r==='light');document.body.classList.toggle('dark',r==='dark');};themeApplyFn();localStorage.setItem('clevel_theme',v);localStorage.setItem('clevelup_theme',v);try{if(themeMedia&&themeMedia.removeEventListener)themeMedia.removeEventListener('change',themeApplyFn);if(v==='auto'&&window.matchMedia){themeMedia=window.matchMedia('(prefers-color-scheme: dark)');if(themeMedia.addEventListener)themeMedia.addEventListener('change',themeApplyFn);}}catch(e){}}
async function saveSettings(silent){var s={publicProfile:chk('settingPublicProfile',false),online:chk('settingOnline',false),lastSeen:chk('settingLastSeen',false),photoPrivacy:val('settingPhotoPrivacy','everyone'),aboutPrivacy:val('settingAboutPrivacy','everyone'),allowRequests:chk('settingAllowRequests',true),whoMessage:val('settingWhoMessage','friends'),whoCall:val('settingWhoCall','friends'),readReceipt:chk('settingReadReceipt',false),push:chk('settingPush',true),chatNotif:chk('settingChatNotif',true),marketNotif:chk('settingMarketNotif',false),sound:chk('settingSound',true),vibrateMessage:val('settingVibrateMessage','default'),vibrateGroup:val('settingVibrateGroup','default'),vibrateCall:val('settingVibrateCall','default'),vibrateMode:val('settingVibrateMessage','default'),vibrate:val('settingVibrateMessage','default')!=='off',autoDownloadMode:val('settingAutoDownloadMode','wifi'),autoDownload:val('settingAutoDownloadMode','wifi')!=='never',enterSend:chk('settingEnterSend',true),showBalance:chk('settingShowBalance',false),lang:val('settingLang','en'),fontSize:val('settingFontSize','medium'),theme:val('settingTheme','auto'),updatedAt:Date.now()};localStorage.setItem('clevel_settings',JSON.stringify(s));applyFontSize(s.fontSize);setAppTheme(s.theme);if(currentUser){try{await db.ref('users/'+currentUser.uid+'/settings').set(s);await db.ref('publicProfiles/'+currentUser.uid+'/privacy').set({publicProfile:s.publicProfile,allowRequests:s.allowRequests,whoMessage:s.whoMessage,whoCall:s.whoCall,photo:s.photoPrivacy,about:s.aboutPrivacy});await db.ref('publicProfiles/'+currentUser.uid+'/online').set(!!s.online&&!document.hidden);}catch(e){console.log(e);}}if(!silent){notifyStyle('success');toast('Settings saved ✅');}}
function applySavedSettings(){try{var s=JSON.parse(localStorage.getItem('clevel_settings')||'{}');var set=function(id,v,d){if($(id))$(id).checked=v!==undefined?v:d;},setVal=function(id,v,d){if($(id))$(id).value=v||d;};set('settingPublicProfile',s.publicProfile,false);set('settingOnline',s.online,false);set('settingLastSeen',s.lastSeen,false);set('settingAllowRequests',s.allowRequests,true);set('settingReadReceipt',s.readReceipt,false);set('settingPush',s.push,true);set('settingChatNotif',s.chatNotif,true);set('settingMarketNotif',s.marketNotif,false);set('settingSound',s.sound,true);set('settingEnterSend',s.enterSend,true);set('settingShowBalance',s.showBalance,false);setVal('settingPhotoPrivacy',s.photoPrivacy,'everyone');setVal('settingAboutPrivacy',s.aboutPrivacy,'everyone');setVal('settingWhoMessage',s.whoMessage,'friends');setVal('settingWhoCall',s.whoCall,'friends');var old=s.vibrateMode||(s.vibrate===false?'off':'default');setVal('settingVibrateMessage',s.vibrateMessage,old);setVal('settingVibrateGroup',s.vibrateGroup,old);setVal('settingVibrateCall',s.vibrateCall,old);setVal('settingAutoDownloadMode',s.autoDownloadMode,s.autoDownload===false?'never':'wifi');setVal('settingLang',s.lang,'en');setVal('settingFontSize',s.fontSize,'medium');applyFontSize(s.fontSize||'medium');setVal('settingTheme',s.theme,'auto');setAppTheme(s.theme||'auto');}catch(e){}}
function openSettingPage(name){var m=$('settingsMenu');if(m)m.style.display='none';document.querySelectorAll('.settingPage').forEach(function(p){p.style.display='none';});var p=$('settingPage-'+name);if(p)p.style.display='block';applySavedSettings();if(name==='profile'&&myProfile){if($('editName'))$('editName').value=myProfile.name||'';if($('editBio'))$('editBio').value=myProfile.bio||'';}if(name==='account'&&typeof showBlockedUsers==='function')showBlockedUsers();if(name==='calls'&&typeof loadCallHistory==='function')loadCallHistory();if(name==='levels'&&typeof loadLeaderboard==='function')loadLeaderboard();if(name==='permissions'&&typeof checkStorage==='function')checkStorage(false);if(name==='admin'&&typeof showAdminTab==='function')showAdminTab('users');window.scrollTo(0,0);}
function closeSettingPage(){document.querySelectorAll('.settingPage').forEach(function(p){p.style.display='none';});var m=$('settingsMenu');if(m)m.style.display='block';window.scrollTo(0,0);}
function canAutoDownload(){var mode='wifi';try{mode=JSON.parse(localStorage.getItem('clevel_settings')||'{}').autoDownloadMode||'wifi';}catch(e){}if(mode==='never')return false;if(mode==='always')return true;var c=navigator.connection;if(!c)return true;if(c.saveData)return false;return c.type==='wifi'||c.effectiveType==='4g';}
var audioCtx=null;
function playTone(f,d,delay,v){try{if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();var o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+(delay||0);o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(v||0.15,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+d);}catch(e){}}
function playSound(type){type=type||'message';if(!getSetting('settingSound',true))return;if(type==='message'||type==='group'){playTone(880,.12,0,.12);playTone(1320,.10,.09,.08);}else if(type==='success'){playTone(784,.12,0,.12);playTone(1047,.16,.10,.12);}else if(type==='error'){playTone(220,.18,0,.12);playTone(185,.20,.14,.12);}else if(type==='call'){playTone(1047,.25,0,.14);playTone(880,.25,.30,.14);}else if(type==='sent')playTone(660,.08,0,.07);}
function getVibrateMode(kind){try{var s=JSON.parse(localStorage.getItem('clevel_settings')||'{}');if(kind==='call'&&s.vibrateCall)return s.vibrateCall;if(kind==='group'&&s.vibrateGroup)return s.vibrateGroup;if(s.vibrateMessage)return s.vibrateMessage;if(s.vibrateMode)return s.vibrateMode;if(s.vibrate===false)return'off';}catch(e){}return'default';}
function doVibrate(kind){if(Array.isArray(kind)){try{if(navigator.vibrate&&getVibrateMode('message')!=='off')return navigator.vibrate(kind);}catch(e){}return false;}var mode=getVibrateMode(kind);if(mode==='off')return false;var p=[80];if(kind==='call')p=mode==='long'?[500,200,500,200,500]:mode==='short'?[150,100,150]:[300,150,300,150,300];else if(kind==='group')p=mode==='long'?[200,80,200]:mode==='short'?[40,40,40]:[80,50,80];else if(kind==='notification'||kind==='message')p=mode==='long'?[250,100,250]:mode==='short'?[50]:[100,50,100];else if(kind==='error')p=[120,60,120];else p=mode==='long'?[200]:mode==='short'?[40]:[80];try{if(navigator.vibrate)return navigator.vibrate(p);}catch(e){}return false;}
function stopVibrate(){try{if(navigator.vibrate)navigator.vibrate(0);}catch(e){}}
function notifyStyle(type){playSound(type==='notification'?'message':type);doVibrate(type);}
function doPushNotify(title,body,kind){if(!getSetting('settingPush',true))return;notifyStyle(kind||'notification');try{if(typeof Notification!=='undefined'&&Notification.permission==='granted'&&document.hidden)new Notification(title,{body:body,icon:'icon-192.png'});}catch(e){}}
var callRingTimer=null,callRingTimeout=null;
function startCallRing(){stopCallRing();notifyStyle('call');callRingTimer=setInterval(function(){notifyStyle('call');},2000);callRingTimeout=setTimeout(stopCallRing,45000);}
function stopCallRing(){if(callRingTimer)clearInterval(callRingTimer);if(callRingTimeout)clearTimeout(callRingTimeout);callRingTimer=callRingTimeout=null;stopVibrate();}
// END Part 1: 1/4
// Part 1: 2/4
async function deleteMyAccount(){
  if(!currentUser)return toast('Login first');
  var myUid=currentUser.uid;
  if(prompt('Type DELETE to delete your account permanently:')!=='DELETE')return toast('Cancelled');
  try{
    var bal=money2((await db.ref('users/'+myUid+'/wallet').once('value')).val()||0);
    if(bal>0){notifyStyle('error');return toast('Withdraw your '+fmt(bal)+' balance first');}
    var providers=(currentUser.providerData||[]).map(function(p){return p.providerId;});
    if(providers.indexOf('password')!==-1){
      var pass=prompt('Enter your password to confirm:');
      if(!pass)return toast('Cancelled');
      await currentUser.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(currentUser.email,pass));
    }else if(providers.indexOf('google.com')!==-1){
      await currentUser.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
    }
    toast('Deleting account...');
    await backendJson('/api/account/delete','POST',{});
    localStorage.removeItem('clevel_settings');
    localStorage.removeItem('clevel_user');
    stopCallRing();
    toast('Account deleted');
    await auth.signOut().catch(function(){});
    setTimeout(function(){location.reload();},1000);
  }catch(e){
    console.log(e);notifyStyle('error');
    toast(e.code==='auth/wrong-password'||e.code==='auth/invalid-credential'?'Wrong password':e.code==='auth/requires-recent-login'?'Logout, login again, then delete':'Delete failed: '+(e.message||e.code||'error'));
  }
}
var autoInstallShown=false,deferredPrompt=null,installCheckTimer=null;
function isAppInstalled(){return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;}
function isIOSDevice(){return/iphone|ipad|ipod/i.test(navigator.userAgent);}
function shouldShowInstallPopup(){
  if(isAppInstalled()||!currentUser||document.body.classList.contains('on-login'))return false;
  if(localStorage.getItem('clevelup_install_dismissed')==='never'||localStorage.getItem('clevelup_installed')==='yes')return false;
  var last=localStorage.getItem('clevelup_install_last_shown');
  if(last&&Date.now()-parseInt(last)<86400000)return false;
  return isIOSDevice()||!!deferredPrompt;
}
function showAutoInstallPopup(){
  if(autoInstallShown||!shouldShowInstallPopup())return false;
  var p=isIOSDevice()?$('iosInstallModal'):$('autoInstallPopup');
  if(!p)return false;
  autoInstallShown=true;
  localStorage.setItem('clevelup_install_last_shown',Date.now().toString());
  p.classList.add('show');p.style.display='flex';
  return true;
}
function dismissInstallPopup(){
  var p=$('autoInstallPopup');
  if(p){p.classList.remove('show');p.style.display='none';}
  if($('neverShowInstall')&&$('neverShowInstall').checked)localStorage.setItem('clevelup_install_dismissed','never');
}
function closeIosInstallModal(){var m=$('iosInstallModal');if(m){m.classList.remove('show');m.style.display='none';}}
function installApp(){installAppFromPopup();}
function installAppFromPopup(){
  dismissInstallPopup();
  if(isIOSDevice()){var m=$('iosInstallModal');if(m){m.classList.add('show');m.style.display='flex';}return;}
  if(deferredPrompt){
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(r){
      if(r.outcome==='accepted'){localStorage.setItem('clevelup_installed','yes');toast('Installing... ✅');}
      deferredPrompt=null;
    }).catch(function(){deferredPrompt=null;});
  }else toast('Tap browser menu → Install App / Add to Home Screen');
}
function triggerInstallAfterLogin(){
  if(!currentUser)return;
  if(installCheckTimer)clearInterval(installCheckTimer);
  var t=0;
  installCheckTimer=setInterval(function(){
    t++;
    if(!currentUser||showAutoInstallPopup()||t>=10){clearInterval(installCheckTimer);installCheckTimer=null;}
  },3000);
}
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();deferredPrompt=e;
  if(currentUser)triggerInstallAfterLogin();
});
window.addEventListener('appinstalled',function(){
  localStorage.setItem('clevelup_installed','yes');
  dismissInstallPopup();closeIosInstallModal();toast('App installed ✅');
});
window.addEventListener('DOMContentLoaded',function(){
  applySavedSettings();
  var cs=$('callScreen');
  if(cs){cs.classList.remove('active');cs.style.display='none';}
  var p=$('autoInstallPopup');
  if(p){p.style.display='none';p.addEventListener('click',function(e){if(e.target.id==='autoInstallPopup')dismissInstallPopup();});}
  var ios=$('iosInstallModal');
  if(ios){ios.style.display='none';ios.addEventListener('click',function(e){if(e.target.id==='iosInstallModal')closeIosInstallModal();});}
});
window.addEventListener('load',function(){setTimeout(function(){hideSplash();},1800);});

var swRegistration=null,swRefreshing=false,hadSwController=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
function showUpdateBanner(){if(sessionStorage.getItem('clevel_update_dismissed'))return;var e=$('updateBanner');if(e)e.style.display='block';}
function dismissAppUpdate(){var e=$('updateBanner');if(e)e.style.display='none';sessionStorage.setItem('clevel_update_dismissed','1');}
function applyAppUpdate(){
  sessionStorage.removeItem('clevel_update_dismissed');
  if(swRegistration&&swRegistration.waiting)swRegistration.waiting.postMessage({type:'SKIP_WAITING'});
  else location.reload();
}
async function checkAppUpdate(){
  if(!('serviceWorker'in navigator))return toast('Update not supported');
  try{
    if(!swRegistration)swRegistration=await navigator.serviceWorker.ready;
    sessionStorage.removeItem('clevel_update_dismissed');
    await swRegistration.update();
    if(swRegistration.waiting){showUpdateBanner();toast('Update available');}
    else if(swRegistration.installing){
      toast('Checking update...');
      swRegistration.installing.addEventListener('statechange',function(){
        if(this.state==='installed'&&navigator.serviceWorker.controller){showUpdateBanner();toast('Update available');}
      });
    }else toast('App is up to date ✅');
  }catch(e){console.log(e);toast('Update check failed');}
}
if('serviceWorker'in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(!hadSwController||swRefreshing)return;
    swRefreshing=true;location.reload();
  });
  navigator.serviceWorker.register('firebase-messaging-sw.js').then(function(reg){
    swRegistration=reg;
    if(reg.waiting&&navigator.serviceWorker.controller)showUpdateBanner();
    reg.addEventListener('updatefound',function(){
      var w=reg.installing;if(!w)return;
      w.addEventListener('statechange',function(){
        if(w.state==='installed'&&navigator.serviceWorker.controller)showUpdateBanner();
      });
    });
    setInterval(function(){reg.update().catch(function(){});},3600000);
  }).catch(function(e){console.log('SW register error',e);});
}

var VAPID_KEY='BNjXN2-U8ULXyq67Thnq0hXhG_3adLo-1P-zzsIMW800IIUhpT8hhBLCiSyiYNTG6pHhKbpsX6Iw-H9Yxmjb8B8',fcmMessaging=null;
async function initFCM(){
  var st=function(t){if($('fcmStatus'))$('fcmStatus').textContent=t;};
  st('Enabling Push...');
  try{
    if(!currentUser)return st('Login first');
    if(!('serviceWorker'in navigator)||!('Notification'in window))return st('Push not supported');
    if(!firebase.messaging)return st('Firebase Messaging script missing');
    if(await Notification.requestPermission()!=='granted')return st('Push permission denied');
    var reg=swRegistration||await navigator.serviceWorker.register('firebase-messaging-sw.js');
    swRegistration=reg;
    fcmMessaging=firebase.messaging();
    var token=await fcmMessaging.getToken({vapidKey:VAPID_KEY,serviceWorkerRegistration:reg});
    if(!token)return st('No FCM token');
    await backendJson('/api/fcm/save-token','POST',{token:token});
    if(!window._fcmListenerAdded){
      window._fcmListenerAdded=true;
      fcmMessaging.onMessage(function(p){
        var title=(p.notification&&p.notification.title)||(p.data&&p.data.title)||'ClevelUp';
        var body=(p.notification&&p.notification.body)||(p.data&&p.data.body)||'';
        toast(title+(body?': '+body:''));
        if(p.data&&p.data.type==='incoming_call'){
          startCallRing();
          if(typeof startCallListener==='function')startCallListener();
        }else notifyStyle(p.data&&p.data.type==='group_message'?'group':'message');
        if(typeof loadNotifs==='function')loadNotifs();
        if(p.data&&p.data.type==='broadcast')loadBroadcasts(p.data.broadcastId,true);
      });
    }
    st('✅ Push Enabled');notifyStyle('success');
  }catch(e){console.log('FCM error',e);st('Push error: '+e.message);}
}
async function initFCMReal(){return initFCM();}

function showSection(id){
  document.querySelectorAll('.section').forEach(function(s){s.style.display='none';});
  document.querySelectorAll('.page').forEach(function(p){p.style.display='none';});
  var e=$(id);if(e)e.style.display='block';
  document.querySelectorAll('#bottomNav button').forEach(function(b){b.classList.toggle('active',b.dataset.sec===id);});
  if(id==='homeSec')loadBroadcasts();
  if(id==='friendsSec'&&typeof loadFriends==='function')loadFriends();
  if(id==='messengerSec'&&typeof loadChats==='function')loadChats();
  if(id==='marketSec'&&typeof renderMarketplace==='function')renderMarketplace();
  if(id==='notifSec'&&typeof loadNotifs==='function')loadNotifs();
  if(id==='groupsSec'&&typeof loadGCP==='function')loadGCP();
  if(id==='earnSec'){
    if(typeof loadEarnSummary==='function')loadEarnSummary();
    if(typeof loadMyGigOrders==='function')loadMyGigOrders();
    if(typeof loadGigs==='function')loadGigs();
    if(typeof loadSponsoredTasks==='function')loadSponsoredTasks();
    if(typeof loadEarnReferral==='function')loadEarnReferral();
  }
  if(id==='profileSec'&&typeof renderMyProfile==='function')renderMyProfile();
  if(id==='settingsSec'){closeSettingPage();applySavedSettings();}
  if((id==='walletSec'||id==='transactionsSec')&&typeof loadTransactions==='function')loadTransactions();
  window.scrollTo(0,0);
}
function getDismissedBroadcasts(){try{return JSON.parse(localStorage.getItem('dismissedBroadcasts')||'[]');}catch(e){return[];}}
function dismissBroadcast(id,event){
  if(event)event.stopPropagation();
  var d=getDismissedBroadcasts();
  if(!d.includes(id))d.push(id);
  localStorage.setItem('dismissedBroadcasts',JSON.stringify(d));
  var e=document.getElementById('broadcast-'+id);
  if(e)e.remove();
  toast('Broadcast dismissed');
}
var lastBroadcastLoad=0;
async function loadBroadcasts(highlightId,force){
  if(!currentUser&&!highlightId)return;
  if(!force&&!highlightId&&Date.now()-lastBroadcastLoad<60000)return;
  lastBroadcastLoad=Date.now();
  try{
    var home=$('homeSec');if(!home)return;
    var box=$('broadcastList');
    if(!box){box=document.createElement('div');box.id='broadcastList';home.insertBefore(box,home.firstChild);}
    var snap=await db.ref('broadcasts').limitToLast(20).once('value');
    var list=[],dismissed=getDismissedBroadcasts();
    snap.forEach(function(c){
      var b=c.val()||{};b.id=c.key;
      if(!dismissed.includes(c.key))list.push(b);
    });
    list.sort(function(a,b){return(b.time||b.createdAt||0)-(a.time||a.createdAt||0);});
    box.innerHTML=list.map(function(b){
      return '<div class="card" id="broadcast-'+safeId(b.id)+'" style="margin:8px 0;'+(highlightId===b.id?'outline:2px solid #25D366;':'')+'"><div style="display:flex;justify-content:space-between;gap:10px"><div><b>📢 '+esc(b.title||'ClevelUp')+'</b><p>'+esc(b.text||b.body||b.message||'')+'</p><small style="color:#888">'+new Date(b.time||b.createdAt||Date.now()).toLocaleString()+'</small></div><button type="button" onclick="dismissBroadcast(\''+safeId(b.id)+'\',event)">✕</button></div></div>';
    }).join('');
  }catch(e){console.log('Broadcast load fail',e);}
}
function handleDeepLink(){
  var q=new URLSearchParams(location.search),type=q.get('type')||q.get('open')||'';
  if(!type)return;
  if(type==='broadcast'){showSection('homeSec');loadBroadcasts(q.get('broadcastId'),true);}
  else if(type==='incoming_call'){showSection('messengerSec');if(typeof startCallListener==='function')startCallListener();}
  else if(type==='friend_request'||type==='friend')showSection('friendsSec');
  else showSection('notifSec');
  history.replaceState({},'',location.pathname);
}
function openSettingsPage(){showSection('settingsSec');}
function closeProfile(){showSection('homeSec');}
function showProfile(){
  if($('profileSec')){showSection('profileSec');return;}
  document.querySelectorAll('.section,.page').forEach(function(s){s.style.display='none';});
  if($('profilePage'))$('profilePage').style.display='block';
  if(typeof renderMyProfile==='function')renderMyProfile();
  window.scrollTo(0,0);
}
function tabHelper(prefix,t,keys,cb){
  keys.forEach(function(k){
    var cap=k[0].toUpperCase()+k.slice(1);
    var e=$(prefix+cap);if(e)e.style.display=k===t?'block':'none';
    var b=$(prefix+cap+'Btn');if(b)b.classList.toggle('grad2',k===t);
  });
  if(cb)cb(t);
}
function showProfileTab(t){tabHelper('profileTab',t,['posts','about','photos','market'],function(x){
  if(x==='posts'&&typeof renderMyPosts==='function')renderMyPosts();
  if(x==='about'&&typeof renderMyAbout==='function')renderMyAbout();
  if(x==='photos'&&typeof renderMyPhotos==='function')renderMyPhotos();
  if(x==='market'&&typeof renderMyMarket==='function')renderMyMarket();
});}
function showFriendTab(t){tabHelper('friendProfileTab',t,['posts','about','photos','friends','market'],function(x){
  if(currentFriendUid&&typeof renderFriendProfileTabs==='function')renderFriendProfileTabs(x);
});}
function showFriendSecTab(t){
  ['requests','friends','suggest','sent'].forEach(function(k){
    var e=$('friendSecTab'+k[0].toUpperCase()+k.slice(1));
    if(e)e.style.display=k===t?'block':'none';
  });
  var m={requests:'friendTabRequestsBtn',friends:'friendTabFriendsBtn',suggest:'friendTabSuggestBtn',sent:'friendTabSentBtn'};
  Object.keys(m).forEach(function(k){if($(m[k]))$(m[k]).classList.toggle('grad2',k===t);});
  if(t==='suggest'&&typeof loadSuggestions==='function')loadSuggestions();
}
function showChatTab(t){tabHelper('chatTab',t,['all','unread','groups','archived'],function(x){
  if(x==='unread'&&typeof loadUnreadChats==='function')loadUnreadChats();
  if(x==='groups'&&typeof loadGroupChatsList==='function')loadGroupChatsList();
  if(x==='archived'&&typeof loadArchivedChatsList==='function')loadArchivedChatsList();
  if(x==='all'&&typeof loadMessageRequests==='function')loadMessageRequests();
});}
function showAdminTab(tab){
  tab=String(tab||'users').toLowerCase();
  ['Users','Earn','Withdraws','Opay','Orders','Posts','Market','Reports','Broadcast'].forEach(function(n){
    var e=$('adminTab'+n),b=$('adminTab'+n+'Btn');
    if(e)e.style.display='none';
    if(b)b.classList.remove('grad2');
  });
  var name=tab.charAt(0).toUpperCase()+tab.slice(1);
  if($('adminTab'+name))$('adminTab'+name).style.display='block';
  if($('adminTab'+name+'Btn'))$('adminTab'+name+'Btn').classList.add('grad2');
  var fn={users:'loadAdminUsers',earn:'loadAdminEarn',opay:'loadAdminOpay',withdraws:'loadAdminWithdraws',orders:'loadAdminOrders',posts:'loadAdminPosts',market:'loadAdminMarket',reports:'loadAdminReports',broadcast:'loadAdminBroadcasts'}[tab];
  if(fn&&typeof window[fn]==='function')window[fn]();
}
function showAdminOpayTab(){showAdminTab('opay');}
function openSettingsModal(){
  openModal('settingsModal');
  if(!myProfile)return;
  var m={settingsName:'name',settingsBio:'bio',settingsUsername:'username',settingsPhone:'phone',settingsWork:'work',settingsSchool:'school',settingsLocation:'location',settingsRelationship:'relationship',editName2:'name',editBio2:'bio',editWork:'work',editSchool:'school',editLocation:'location',editRelationship:'relationship'};
  Object.keys(m).forEach(function(id){if($(id))$(id).value=myProfile[m[id]]||'';});
}
function setNavForAuth(x){document.body.classList.toggle('on-login',!x);}
function hideSplash(){
  var s=$('splashScreen');
  if(s&&s.style.display!=='none'){
    s.classList.add('hide');
    setTimeout(function(){s.style.display='none';},600);
  }
}
// END Part 1: 2/4
// Part 1: 3/4 - Auth, Wallet, Add Money
function safeCall(fn){try{if(typeof window[fn]==='function')return window[fn].apply(null,[].slice.call(arguments,1));}catch(e){console.log(fn,e);}}
function safeSound(n){try{if(typeof playSound==='function')playSound(n);}catch(e){}}
function safeVibrate(p){try{if(typeof doVibrate==='function')doVibrate(p);}catch(e){}}

async function doSignup(){
  var name=$('authName').value.trim(),
      email=$('authEmail').value.trim().toLowerCase(),
      pass=$('authPass').value,
      ref=($('referralCodeInput')?$('referralCodeInput').value:'').trim().toUpperCase();
  if(!$('agreePolicy').checked)return toast('Agree to Terms & Policy');
  if(!name||!email||pass.length<6)return toast('Fill name, email, password 6+ chars');
  try{
    var c=await auth.createUserWithEmailAndPassword(email,pass);
    var profile={name:name.slice(0,80),username:makeUsername(name,email),email:email,photoURL:'icon-192.png',bio:'',wallet:0,xp:0,level:1,rank:'Rookie',streak:0,lastStreakDate:'',referral:ref||'',referralCode:makeReferralCode(c.user),createdAt:Date.now(),online:false};
    await db.ref('users/'+c.user.uid).set(profile);
    currentUser=c.user;
    myProfile=profile;
    Promise.resolve(syncPublicProfile(c.user,profile)).catch(function(){});
    safeCall('ensureUsernameClaim');
    if(ref)localStorage.setItem('clevel_pending_ref',ref);
    safeSound('success');safeVibrate([100]);
    toast('Account created!');
    showWelcome(name);
  }catch(e){safeSound('error');toast(e.message);}
}
function toggleAuthPassword(){
  var p=$('authPass'),b=$('toggleAuthPass');
  if(!p||!b)return;
  var show=p.type==='password';
  p.type=show?'text':'password';
  b.textContent=show?'🙈':'👁️';
  b.setAttribute('aria-label',show?'Hide password':'Show password');
  p.focus();
}
async function doLogin(){
  var email=$('authEmail').value.trim().toLowerCase(),pass=$('authPass').value;
  if(!email||!pass)return toast('Enter email and password');
  try{
    await auth.signInWithEmailAndPassword(email,pass);
    safeSound('success');
  }catch(e){safeSound('error');toast(e.message);}
}
async function doGoogle(){
  if(!$('agreePolicy').checked)return toast('Agree to Terms & Policy');
  try{
    var r=await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    var snap=await db.ref('users/'+r.user.uid).once('value');
    if(!snap.exists()){
      var profile={name:(r.user.displayName||'User').slice(0,80),username:makeUsername(r.user.displayName,r.user.email),email:(r.user.email||'').toLowerCase(),photoURL:r.user.photoURL||'icon-192.png',bio:'',wallet:0,xp:0,level:1,rank:'Rookie',streak:0,lastStreakDate:'',referral:'',referralCode:makeReferralCode(r.user),createdAt:Date.now(),online:false};
      await db.ref('users/'+r.user.uid).set(profile);
      Promise.resolve(syncPublicProfile(r.user,profile)).catch(function(){});
    }
    showWelcome(r.user.displayName||'User');
  }catch(e){toast(e.message);}
}
async function logoutUser(){
  if($('appSec'))$('appSec').style.display='none';
  if($('bottomNav'))$('bottomNav').style.display='none';
  if($('adminSec'))$('adminSec').style.display='none';
  if($('adminNavBtn'))$('adminNavBtn').style.display='none';
  if($('authSec'))$('authSec').style.display='block';
  if($('loginSec'))$('loginSec').style.display='block';
  safeCall('setNavForAuth',false);
  var uid=currentUser&&currentUser.uid;
  currentUser=null;
  myProfile={};
  try{
    if(uid){
      db.ref('users/'+uid+'/online').set(false).catch(function(){});
      db.ref('publicProfiles/'+uid+'/online').set(false).catch(function(){});
    }
  }catch(e){}
  try{await auth.signOut();}catch(e){}
  toast('Logged out ✅');
}
function logoutAllDevices(){logoutUser();}
function doLogout(){logoutUser();}
function showWelcome(name){
  var w=$('welcomeOverlay');if(!w)return;
  if($('welcomeUserName'))$('welcomeUserName').textContent='Hi, '+(name||'User')+' 👋';
  w.style.display='flex';
}
function closeWelcome(){if($('welcomeOverlay'))$('welcomeOverlay').style.display='none';}

var walletListenerRef=null,txListenerRef=null;
auth.onAuthStateChanged(async function(user){
  currentUser=user||null;
  try{
    if(walletListenerRef){walletListenerRef.off();walletListenerRef=null;}
    if(txListenerRef){txListenerRef.off();txListenerRef=null;}
    if(!user){
      myProfile={};
      safeCall('stopCallRing');
      if($('adminSec'))$('adminSec').style.display='none';
      if($('adminNavBtn'))$('adminNavBtn').style.display='none';
      if($('authSec'))$('authSec').style.display='block';
      if($('loginSec'))$('loginSec').style.display='block';
      if($('appSec'))$('appSec').style.display='none';
      if($('bottomNav'))$('bottomNav').style.display='none';
      safeCall('setNavForAuth',false);
      return;
    }
    safeCall('setNavForAuth',true);
    var snap=await db.ref('users/'+user.uid).once('value');
    if(!snap.exists()){
      myProfile={name:(user.displayName||'User').slice(0,80),username:makeUsername(user.displayName,user.email),email:(user.email||'').toLowerCase(),photoURL:user.photoURL||'icon-192.png',bio:'',wallet:0,xp:0,level:1,rank:'Rookie',streak:0,lastStreakDate:'',referral:'',referralCode:makeReferralCode(user),createdAt:Date.now(),online:false};
      await db.ref('users/'+user.uid).set(myProfile);
    }else myProfile=snap.val()||{};
    myProfile.wallet=money2(myProfile.wallet||0);
    if(myProfile.banned===true){toast('Your account is banned');await auth.signOut();return;}
    if(myProfile.settings)localStorage.setItem('clevel_settings',JSON.stringify(myProfile.settings));
    safeCall('applySavedSettings');
    if(!myProfile.referralCode){myProfile.referralCode=makeReferralCode(user);db.ref('users/'+user.uid+'/referralCode').set(myProfile.referralCode).catch(function(){});}
    if(!myProfile.username){myProfile.username=makeUsername(myProfile.name,myProfile.email||user.email);db.ref('users/'+user.uid+'/username').set(myProfile.username).catch(function(){});}
    var showOnline=false,showLastSeen=false;
    try{showOnline=!!getSetting('settingOnline',false);showLastSeen=!!getSetting('settingLastSeen',false);}catch(e){}
    db.ref('users/'+user.uid+'/online').set(showOnline).catch(function(){});
    db.ref('publicProfiles/'+user.uid+'/online').set(showOnline).catch(function(){});
    db.ref('users/'+user.uid+'/online').onDisconnect().set(false);
    db.ref('publicProfiles/'+user.uid+'/online').onDisconnect().set(false);
    if(showLastSeen){
      db.ref('users/'+user.uid+'/lastSeen').onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
      db.ref('publicProfiles/'+user.uid+'/lastSeen').onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
    }
    Promise.resolve(syncPublicProfile(user,myProfile)).catch(function(){});
    safeCall('ensureUsernameClaim');
    safeCall('setupAmountInputs');
    if($('headerUserName'))$('headerUserName').textContent=myProfile.name||'User';
    try{
      if($('headerAvatar'))$('headerAvatar').src=safeImg(avatar(myProfile));
      if($('navAvatar'))$('navAvatar').src=safeImg(avatar(myProfile));
    }catch(e){}
    if($('homeWelcomeName'))$('homeWelcomeName').textContent='Welcome back 👋 '+(myProfile.name||'');
    if($('editName'))$('editName').value=myProfile.name||'';
    if($('editBio'))$('editBio').value=myProfile.bio||'';
    var isAdmin=!!myProfile.isAdmin||user.uid==='554vvF1u5DZh60ILVJFmk66P5k03';
    if($('adminSec'))$('adminSec').style.display=isAdmin?'block':'none';
    if($('adminNavBtn'))$('adminNavBtn').style.display=isAdmin?'flex':'none';
    var maskedUID=user.uid.slice(0,6)+'...'+user.uid.slice(-4);
    if($('adminUIDShow'))$('adminUIDShow').textContent='UID: '+maskedUID;
    if($('adminUIDShow2'))$('adminUIDShow2').textContent='UID: '+maskedUID;
    if($('adminDashUID'))$('adminDashUID').textContent='UID: '+maskedUID;
    if($('authSec'))$('authSec').style.display='none';
    if($('loginSec'))$('loginSec').style.display='none';
    if($('appSec'))$('appSec').style.display='block';
    if($('bottomNav'))$('bottomNav').style.display='flex';
    updateWalletUI(myProfile.wallet);
    walletListenerRef=db.ref('users/'+user.uid+'/wallet');
    walletListenerRef.on('value',function(s){myProfile.wallet=money2(s.val()||0);updateWalletUI(myProfile.wallet);});
    safeCall('showSection','homeSec');
    safeCall('loadAll');
    safeCall('initLevels');
    safeCall('handleDeepLink');
    safeCall('startCallListener');
    safeCall('triggerInstallAfterLogin');
    safeCall('loadHomeEarnCard');
    try{if(typeof ensureE2EEKeys==='function')ensureE2EEKeys().catch(function(){});}catch(e){}
  }catch(e){
    console.log('Auth load error:',e);
    toast('Failed to load profile: '+(e.message||e));
  }finally{
    safeCall('hideSplash');
  }
});
setTimeout(function(){safeCall('hideSplash');},4000);

function updateWalletUI(bal){
  bal=money2(bal);
  document.querySelectorAll('.walletBalShow').forEach(function(e){
    e.textContent=balanceHidden?'••••':fmt(bal);
  });
}
function toggleBalance(){
  balanceHidden=!balanceHidden;
  document.body.classList.toggle('hide-bal',balanceHidden);
  localStorage.setItem('hideBalance',balanceHidden?'1':'0');
  if($('eyeBtn'))$('eyeBtn').textContent=balanceHidden?'🙈':'👁️';
  updateWalletUI(myProfile.wallet||0);
}
if(localStorage.getItem('hideBalance')==='1'){
  balanceHidden=true;
  document.body.classList.add('hide-bal');
  if($('eyeBtn'))$('eyeBtn').textContent='🙈';
}
async function refreshWallet(){
  if(!currentUser)return 0;
  myProfile.wallet=money2((await db.ref('users/'+currentUser.uid+'/wallet').once('value')).val()||0);
  updateWalletUI(myProfile.wallet);
  return myProfile.wallet;
}

var allTx=[],txFilter='all';
function setTxFilter(f,btn){
  txFilter=f;
  ['txBtnAll','txBtnIn','txBtnOut'].forEach(function(id){if($(id))$(id).classList.remove('grad2');});
  if(btn)btn.classList.add('grad2');
  renderTransactions();
}
function logTransaction(){return Promise.resolve();}
function loadTransactions(){
  if(!currentUser)return;
  if(txListenerRef)txListenerRef.off();
  txListenerRef=db.ref('wallet_transactions/'+currentUser.uid).orderByChild('createdAt').limitToLast(100);
  txListenerRef.on('value',function(snap){
    allTx=[];
    snap.forEach(function(c){var t=c.val()||{};t.id=c.key;allTx.push(t);});
    allTx.reverse();
    renderTransactions();
  });
}
function renderTransactions(){
  var box=$('txList');if(!box)return;
  var q=(($('txSearch')&&$('txSearch').value)||'').toLowerCase();
  var list=allTx.filter(function(t){
    if(txFilter==='in'&&t.type!=='credit')return false;
    if(txFilter==='out'&&t.type!=='debit')return false;
    return !q||String(t.desc||'').toLowerCase().indexOf(q)!==-1||String(t.method||'').toLowerCase().indexOf(q)!==-1;
  });
  box.innerHTML=list.length?list.map(function(t){
    var isIn=t.type==='credit';
    var icon=t.category==='bill'?'🧾':t.category==='market'?'🛍️':t.category==='withdraw'?'🏧':t.category==='fund'?'💰':t.category==='send'?'💸':'💳';
    return '<div class="card" style="margin:8px 0"><div style="display:flex;justify-content:space-between;gap:10px"><div style="display:flex;gap:10px"><div style="font-size:22px">'+icon+'</div><div><b>'+esc(t.desc||'Transaction')+'</b><br><small style="color:#888">'+(t.createdAt?new Date(t.createdAt).toLocaleString():'')+' • '+esc(t.method||'')+' • '+esc(t.status||'completed')+'</small></div></div><b style="color:'+(isIn?'#25D366':'#FF5252')+';white-space:nowrap">'+(isIn?'+':'-')+fmt(t.amount)+'</b></div></div>';
  }).join(''):'<div class="empty">No transactions yet.</div>';
  if($('walletHistoryPage'))$('walletHistoryPage').innerHTML=box.innerHTML;
}
function loadAll(){
  ['loadFeed','loadStories','loadFriends','loadChats','renderMarketplace','loadGCP','loadNotifs'].forEach(function(fn){safeCall(fn);});
  try{loadTransactions();}catch(e){}
}

function setAddMoneyTab(t,btn){
  ['paystack','opay','whatsapp'].forEach(function(k){
    var e=$('addMoneyTab-'+k);
    if(e)e.style.display=k===t?'block':'none';
  });
  if(btn&&btn.parentElement)Array.prototype.forEach.call(btn.parentElement.children,function(b){b.classList.remove('grad2');});
  if(btn)btn.classList.add('grad2');
}
function cancelAddMoney(){
  var p=$('paystackBtn'),o=$('opayBtn');
  if(p){p.disabled=false;p.textContent='💳 Paystack - Card / Transfer';}
  if(o){o.disabled=false;o.textContent='OPay - Manual Transfer';}
  safeCall('closeModal','addMoneyModal');
}
function ensureAddMoneyCancelBtn(){
  var m=$('addMoneyModal');
  if(!m||$('addMoneyCancelBtn'))return;
  var box=m.querySelector('.modal-box')||m.firstElementChild||m;
  var b=document.createElement('button');
  b.id='addMoneyCancelBtn';b.type='button';b.textContent='Cancel';
  b.style.cssText='width:100%;margin-top:10px;padding:12px;border-radius:12px';
  b.onclick=cancelAddMoney;
  box.appendChild(b);
}
function openAddMoneyModal(){
  var v=($('addAmount')&&$('addAmount').value)||1000;
  if($('paystackAmount'))$('paystackAmount').value=v;
  if($('addAmountModal'))$('addAmountModal').value=v;
  safeCall('setupAmountInputs');
  ensureAddMoneyCancelBtn();
  safeCall('openModal','addMoneyModal');
}
function setAddAmount(v){
  if($('paystackAmount'))$('paystackAmount').value=v;
  if($('addAmountModal'))$('addAmountModal').value=v;
  if($('addAmount'))$('addAmount').value=v;
}
function getAddAmount(){
  var a=money2(($('paystackAmount')&&$('paystackAmount').value)||($('addAmountModal')&&$('addAmountModal').value));
  if(!a||a<100){toast('Minimum add money na ₦100.00');return null;}
  return a;
}
function ensurePaystackLoaded(){
  return new Promise(function(resolve,reject){
    if(typeof PaystackPop!=='undefined')return resolve();
    var s=document.createElement('script');
    s.src='https://js.paystack.co/v1/inline.js';
    s.onload=resolve;
    s.onerror=function(){reject(new Error('Paystack no load'));};
    document.head.appendChild(s);
    setTimeout(function(){if(typeof PaystackPop==='undefined')reject(new Error('Paystack no load'));},10000);
  });
}
async function addMoney(){
  var amt=getAddAmount();if(!amt)return;
  await loadAppConfig();
  var btn=$('paystackBtn');
  if(btn){btn.disabled=true;btn.textContent='⏳ Opening Paystack...';}
  try{
    await ensurePaystackLoaded();
    var pk=APP_CONFIG.paystackPublicKey;
    var email=(myProfile.email||(currentUser&&currentUser.email)||'').toLowerCase();
    if(!pk)throw new Error('Paystack key missing');
    if(!email)throw new Error('No email on account');
    await new Promise(function(resolve,reject){
      PaystackPop.setup({
        key:pk,email:email,amount:Math.round(amt*100),currency:'NGN',
        ref:'CLEVELUP-'+Date.now()+'-'+uid().slice(0,6),
        metadata:{uid:uid()},
        callback:function(res){
          toast('Verifying payment...');
          backendJson('/api/paystack/verify','POST',{reference:res.reference}).then(async function(){
            await refreshWallet();
            safeSound('success');safeVibrate([100,50,100]);
            toast('Payment successful '+fmt(amt));
            safeCall('closeModal','addMoneyModal');
            var pendingRef=localStorage.getItem('clevel_pending_ref');
            if(pendingRef&&typeof claimReferral==='function'){
              claimReferral(pendingRef).then(function(){localStorage.removeItem('clevel_pending_ref');}).catch(function(){});
            }
            resolve();
          }).catch(reject);
        },
        onClose:function(){reject(new Error('Paystack closed'));}
      }).openIframe();
    });
  }catch(e){
    if(e.message!=='Paystack closed')toast(e.message||'Paystack failed');
  }finally{
    if(btn){btn.disabled=false;btn.textContent='💳 Paystack - Card / Transfer';}
  }
}
function payWithPaystack(){return addMoney();}
function copyOpayAccount(){
  var n=($('opayAccountNumber')&&$('opayAccountNumber').textContent.trim())||APP_CONFIG.opayNumber||'9038622246';
  if(navigator.clipboard)navigator.clipboard.writeText(n).then(function(){toast('OPay number copied ✅');}).catch(function(){toast(n);});
  else toast(n);
}
async function addMoneyOPay(){
  var amt=money2($('opayAmount')&&$('opayAmount').value)||getAddAmount();
  if(!amt)return;
  if(amt<100)return toast('Minimum add money na ₦100.00');
  await loadAppConfig();
  var acct=APP_CONFIG.opayNumber||'9038622246';
  var sender=($('opaySenderName')&&$('opaySenderName').value.trim())||'';
  var ref=($('opayReference')&&$('opayReference').value.trim())||'';
  if(!ref){
    var msg='Transfer '+fmt(amt)+' to OPay '+acct+' ('+(APP_CONFIG.opayName||'ClevelUp')+'). Enter transfer reference/session ID:';
    ref=typeof appPrompt==='function'?await appPrompt(msg,''):prompt(msg,'');
  }
  if(!ref||!String(ref).trim())return toast('Reference required');
  var btn=$('opayBtn');
  if(btn){btn.disabled=true;btn.textContent='Submitting...';}
  try{
    var d=await backendJson('/api/opay/submit','POST',{amount:amt,ref:String(ref).trim(),senderName:sender});
    toast(d.message);
    safeCall('closeModal','addMoneyModal');
  }catch(e){toast(e.message||'OPay submit failed');}
  finally{if(btn){btn.disabled=false;btn.textContent='OPay - Manual Transfer';}}
}
function submitOpayDeposit(){return addMoneyOPay();}
function addMoneyWhatsApp(){
  var amt=money2($('paystackAmount')&&$('paystackAmount').value);
  var text='Hello ClevelUp, I wan add money to my wallet'+(amt?' ('+fmt(amt)+')':'')+'. My email na '+((myProfile&&myProfile.email)||'');
  window.open('https://wa.me/2349038622246?text='+encodeURIComponent(text),'_blank');
}
// END Part 1: 3/4
// Part 1: 4/4
document.addEventListener('input',function(e){
  if(['sendTo','sendAmount'].indexOf(e.target.id)!==-1)sendMoneyKey=null;
  if(['withdrawAmount','withdrawBank','withdrawAcct'].indexOf(e.target.id)!==-1)withdrawKey=null;
  if(['withdrawBank','withdrawAcct'].indexOf(e.target.id)!==-1){
    if($('withdrawAcctName'))$('withdrawAcctName').value='';
    if($('withdrawVerifyResult'))$('withdrawVerifyResult').textContent='';
  }
  if(['billType','billProvider','billNumber','billPlan','billAmount','billMeterType'].indexOf(e.target.id)!==-1)billRequestKey=null;
  if(e.target.id==='adminTaskReward'||e.target.id==='adminTaskSlots'){
    var r=money2($('adminTaskReward')&&$('adminTaskReward').value);
    var s=Number(($('adminTaskSlots')&&$('adminTaskSlots').value)||0);
    if($('adminTaskCost'))$('adminTaskCost').textContent='Total cost: '+earnMoney(r*s)+' ('+earnMoney(r)+' x '+s+' people)';
  }
});

async function sendMoney(){
  if(sendMoneyBusy)return toast('Processing, wait small');
  if(!currentUser)return toast('Login first');
  var to=$('sendTo').value.trim().toLowerCase(),amt=money2($('sendAmount').value);
  if(!to||!amt)return toast('Enter email & amount');
  if(to===(myProfile.email||currentUser.email||'').toLowerCase())return toast('You no fit send to yourself');
  if(amt<10)return toast('Min ₦10.00');
  if(amt>money2(myProfile.wallet||0))return toast('Insufficient balance');
  if(!confirm('Send '+fmt(amt)+' to '+to+'?'))return;
  sendMoneyBusy=true;
  if(!sendMoneyKey)sendMoneyKey=makeIdemKey('send');
  var btn=$('sendBtn');
  if(btn){btn.disabled=true;btn.textContent='Sending...';}
  try{
    await backendJson('/api/wallet/send','POST',{to:to,amount:amt,idempotencyKey:sendMoneyKey});
    sendMoneyKey=null;
    await refreshWallet().catch(function(){});
    playSound('success');giveXP(10,'Send money');
    toast('Sent '+fmt(amt));
    closeModal('sendModal');
    $('sendTo').value='';$('sendAmount').value='';
  }catch(e){toast(e.message||'Send failed');}
  finally{sendMoneyBusy=false;if(btn){btn.disabled=false;btn.textContent='Send';}}
}

async function withdrawMoney(){
  if(withdrawBusy)return toast('Processing, wait small');
  if(!currentUser)return toast('Login first');
  var amt=money2($('withdrawAmount').value);
  var acct=$('withdrawAcct').value.trim();
  if(amt<500)return toast('Min ₦500.00');
  if(amt>money2(myProfile.wallet||0))return toast('Insufficient');
  if(acct.length!==10)return toast('Enter 10-digit account');
  if(!$('withdrawAcctName').value)return toast('Verify account first');
  if(!confirm('Withdraw '+fmt(amt)+' to '+$('withdrawAcctName').value+' ('+acct+')?'))return;
  withdrawBusy=true;
  if(!withdrawKey)withdrawKey=makeIdemKey('withdraw');
  var btn=$('withdrawBtn');
  if(btn){btn.disabled=true;btn.textContent='Requesting...';}
  try{
    await backendJson('/api/withdraw/request','POST',{
      amount:amt,bank:$('withdrawBank').value,accountNumber:acct,
      accountName:$('withdrawAcctName').value,idempotencyKey:withdrawKey
    });
    withdrawKey=null;
    await refreshWallet().catch(function(){});
    playSound('success');
    toast('Withdraw requested '+fmt(amt));
    closeModal('withdrawModal');
  }catch(e){toast(e.message||'Withdraw failed');}
  finally{withdrawBusy=false;if(btn){btn.disabled=false;btn.textContent='Request Withdraw';}}
}

async function verifyBankAccount(){
  var acct=$('withdrawAcct').value.trim();
  if(acct.length!==10)return $('withdrawVerifyResult').textContent='Enter 10-digit account';
  if(!$('withdrawBank').value)return $('withdrawVerifyResult').textContent='Select bank';
  $('withdrawAcctName').value='';
  $('withdrawVerifyResult').textContent='Verifying...';
  try{
    var d=await backendJson('/api/verify-bank','POST',{bank:$('withdrawBank').value,account:acct});
    if(d.account_name){
      $('withdrawAcctName').value=d.account_name;
      $('withdrawVerifyResult').textContent='✅ '+d.account_name;
      playSound('success');
    }else $('withdrawVerifyResult').textContent='❌ '+(d.message||'Could not verify');
  }catch(e){$('withdrawVerifyResult').textContent='❌ '+(e.message||'Could not verify');}
}

function onBillTypeChange(){onBillProviderChange();}
function onBillProviderChange(){
  var plans={
    mtn:['100MB - ₦100','500MB - ₦300','1GB - ₦500','2GB - ₦1000'],
    glo:['100MB - ₦100','1GB - ₦500'],
    airtel:['1GB - ₦500','2GB - ₦1000'],
    '9mobile':['1GB - ₦500'],
    dstv:['DStv Premium - ₦37000','DStv Compact - ₦19000'],
    gotv:['GOtv Supa - ₦12400','GOtv Max - ₦8500'],
    startimes:['Nova - ₦1500','Basic - ₦3000'],
    'ikeja-electric':['₦1000','₦2000','₦5000','₦10000'],
    'eko-electric':['₦1000','₦2000','₦5000','₦10000'],
    'abuja-electric':['₦1000','₦2000','₦5000','₦10000']
  };
  if($('billVerifyResult'))$('billVerifyResult').textContent='';
  $('billPlan').innerHTML='<option value="">Select plan</option>'+(plans[$('billProvider').value]||['Custom - Enter Amount']).map(function(x){
    return '<option value="'+esc(x)+'">'+esc(x)+'</option>';
  }).join('');
}
function onBillPlanChange(){
  var t=$('billPlan').value.match(/₦([\d,]+(?:\.\d{1,2})?)/);
  if(t)$('billAmount').value=money2(t[1].replace(/,/g,'')).toFixed(2);
}
async function verifyBillNumber(){
  var n=$('billNumber').value.trim();
  if(!n)return toast('Enter number');
  $('billVerifyResult').textContent='Verifying...';
  try{
    var d=await backendJson('/api/vtpass/verify','POST',{
      serviceID:$('billProvider').value,billersCode:n,type:$('billType').value,
      meterType:($('billMeterType')&&$('billMeterType').value)||'prepaid',
      plan:($('billPlan')&&$('billPlan').value)||''
    });
    var c=d.content||d.data||{};
    $('billVerifyResult').textContent=c.Customer_Name?'✅ '+c.Customer_Name:'✅ Verified: '+n;
  }catch(e){$('billVerifyResult').textContent='❌ '+e.message;}
}
async function payBill(){
  if(billBusy)return toast('Processing, wait small');
  if(!currentUser)return toast('Login first');
  var amt=money2($('billAmount').value);
  var number=$('billNumber').value.trim();
  var plan=$('billPlan').value;
  if(!number)return toast('Enter number');
  if(!amt||amt<=0)return toast('Enter amount');
  if(amt>money2(myProfile.wallet||0)){playSound('error');return toast('Insufficient balance');}
  if(!confirm('Pay '+fmt(amt)+' for '+number+(plan?' ('+plan+')':'')+'?'))return;
  billBusy=true;
  if(!billRequestKey)billRequestKey='CLEVEL-'+Date.now()+'-'+currentUser.uid.slice(0,6)+'-'+Math.random().toString(36).slice(2,8);
  toast('Processing bill...');
  try{
    await backendJson('/api/vtpass','POST',{
      request_id:billRequestKey,
      serviceID:$('billProvider').value,
      billersCode:number,
      variation_code:'',
      amount:amt,phone:number,
      type:$('billType').value,
      meterType:($('billMeterType')&&$('billMeterType').value)||'prepaid',
      plan:plan
    });
    billRequestKey=null;
    await refreshWallet().catch(function(){});
    playSound('success');giveXP(20,'Pay bill');
    toast('Bill paid ✅ '+fmt(amt));
    closeModal('billsModal');
  }catch(e){
    await refreshWallet().catch(function(){});
    playSound('error');
    toast(e.message||'Bill failed. Check balance/transactions before retry.');
  }finally{billBusy=false;}
}

var adminUsersCache=[];
async function loadAdminUsers(){
  var box=$('adminUsersList');if(!box)return;
  box.innerHTML='<p class="empty">Loading users...</p>';
  try{
    var d=await backendJson('/api/admin/users');
    adminUsersCache=d.list||d.users||[];
  }catch(e){
    box.innerHTML='<p class="empty">Failed to load users: '+esc(e.message)+'<br><button onclick="loadAdminUsers()">Retry</button></p>';
    return;
  }
  renderAdminUsers(adminUsersCache);
  if($('statUsers'))$('statUsers').textContent=adminUsersCache.length;
  if($('adminStatUsers'))$('adminStatUsers').textContent=adminUsersCache.length;
  if($('adminStatBanned'))$('adminStatBanned').textContent=adminUsersCache.filter(function(u){return u.banned;}).length;
}
function renderAdminUsers(list){
  if(!Array.isArray(list))list=adminUsersCache||[];
  var box=$('adminUsersList');if(!box)return;
  box.innerHTML=list.length?list.map(function(u){
    var id=String(u.uid||u.id||'');
    return '<div class="card" style="margin:8px 0"><b>'+esc(u.name||'User')+'</b> '+(u.isAdmin?'🛡️':'')+(u.banned?' 🚫':'')+'<br><small style="color:#888">@'+esc(u.username||'')+'<br>'+esc(u.email||'')+'<br>UID: '+esc(id.slice(0,6)+'...'+id.slice(-4))+'</small><br>Wallet: <b>'+fmt(u.wallet||0)+'</b> • XP: <b>'+Number(u.xp||0)+'</b>'+(typeof adminBan==='function'?'<br><button onclick="adminBan(\''+safeId(id)+'\')">'+(u.banned?'Unban':'Ban')+'</button>':'')+'</div>';
  }).join(''):'<p class="empty">No users found</p>';
}
function manualSearchAdmin(){
  var q=(($('adminUserSearch')&&$('adminUserSearch').value)||'').trim().toLowerCase();
  renderAdminUsers(!q?adminUsersCache:adminUsersCache.filter(function(u){
    return [u.name,u.email,u.username,u.uid,u.id].join(' ').toLowerCase().indexOf(q)!==-1;
  }));
}
async function loadAdminOpay(){
  var box=$('adminOpayList');if(!box)return;
  box.innerHTML='<p class="empty">Loading OPay...</p>';
  try{
    var d=await backendJson('/api/admin/opay/list');
    var pending=(d.list||[]).filter(function(x){return x.status==='pending';});
    box.innerHTML=pending.length?pending.map(function(x){
      return '<div class="card" style="margin:8px 0"><b>'+esc(x.email||'')+'</b><br>Amount: '+fmt(x.amount)+'<br>Ref: '+esc(x.ref||'')+'<br>Sender: '+esc(x.senderName||'')+'<br><button class="grad" style="width:100%;margin-top:8px" onclick="adminApproveOpay(\''+safeId(x.id)+'\',this)">Approve OPay</button></div>';
    }).join(''):'<p class="empty">No pending OPay</p>';
  }catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'<br><button onclick="loadAdminOpay()">Retry</button></p>';}
}
async function adminApproveOpay(id,btn){
  if(btn&&btn.disabled)return;
  if(!confirm('You don confirm actual OPay alert? Approve?'))return;
  if(btn){btn.disabled=true;btn.textContent='Approving...';}
  try{
    var d=await backendJson('/api/admin/opay/approve','POST',{id:id});
    toast(d.message||'Approved ✅');
    loadAdminOpay();
  }catch(e){
    toast(e.message);
    if(btn){btn.disabled=false;btn.textContent='Approve OPay';}
  }
}
async function adminCreateTask(){
  try{
    var body={
      title:$('adminTaskTitle').value.trim(),
      desc:$('adminTaskDesc').value.trim(),
      link:$('adminTaskLink').value.trim(),
      reward:money2($('adminTaskReward').value),
      slots:Number($('adminTaskSlots').value)
    };
    if(!body.title||body.reward<=0||body.slots<1)return toast('Fill task title, reward and slots');
    if(body.link&&!/^https:\/\//.test(body.link))return toast('Task link must start with https://');
    if(!confirm('Publish task?\nTotal cost: '+earnMoney(body.reward*body.slots)))return;
    await backendJson('/api/admin/earn/tasks','POST',body);
    ['adminTaskTitle','adminTaskDesc','adminTaskLink','adminTaskReward','adminTaskSlots'].forEach(function(id){if($(id))$(id).value='';});
    if($('adminTaskCost'))$('adminTaskCost').textContent='Total cost: ₦0.00';
    toast('Task published ✅');
    loadAdminEarn();
  }catch(e){toast(e.message);}
}
async function loadAdminEarn(){loadAdminTasks();loadAdminTaskSubs();loadAdminGigOrders();}
async function loadAdminTasks(){
  var box=$('adminTasksList');if(!box)return;
  try{
    var snap=await db.ref('earn/sponsoredTasks').once('value'),html='';
    snap.forEach(function(c){
      var t=c.val()||{};
      html+='<div class="card" style="margin:8px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(t.title)+'</b><b>'+earnMoney(t.reward)+'</b></div><p style="font-size:13px;color:var(--muted)">'+esc(t.desc||'')+'</p><p style="font-size:12px;color:var(--muted)">Slots left: '+Number(t.slotsLeft||0)+'/'+Number(t.slots||0)+' • '+esc(t.status||'')+'</p><button style="width:100%" onclick="adminDeleteTask(\''+safeId(c.key)+'\')">Delete Task</button></div>';
    });
    box.innerHTML=html||'<p class="empty">No sponsored task yet</p>';
  }catch(e){box.innerHTML='<p class="empty">No fit load tasks</p>';}
}
async function adminDeleteTask(id){
  if(!confirm('Delete this task?'))return;
  try{await backendJson('/api/admin/earn/tasks/'+id+'/delete','POST',{});toast('Task deleted');loadAdminTasks();}
  catch(e){toast(e.message);}
}
async function loadAdminTaskSubs(){
  var box=$('adminTaskSubsList');if(!box)return;
  box.innerHTML='<p class="empty">Loading proofs...</p>';
  try{
    var list=(await backendJson('/api/admin/earn/task-submissions')).list||[];
    box.innerHTML=list.length?list.map(function(s){
      var proof=String(s.proofUrl||'');
      var ph=proof.indexOf('data:')===0
        ?'<img src="'+safeImg(proof)+'" style="width:100%;max-height:320px;object-fit:contain;border-radius:10px;margin:8px 0">'
        :/^https:\/\//.test(proof)
          ?'<p style="font-size:13px;word-break:break-all">Proof: <a href="'+esc(proof)+'" target="_blank" rel="noopener">'+esc(proof)+'</a></p>'
          :'<p style="font-size:13px;word-break:break-all">Proof: '+esc(proof)+'</p>';
      return '<div class="card" style="margin:8px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(s.name||'User')+'</b><b style="color:#25D366">'+earnMoney(s.reward)+'</b></div><p style="font-size:12px;color:var(--muted)">'+esc(s.taskTitle||'')+'<br>'+new Date(s.createdAt||Date.now()).toLocaleString()+'</p>'+ph+'<div style="display:flex;gap:8px"><button class="grad" style="flex:1" onclick="adminApproveSub(\''+safeId(s.id)+'\',this)">✅ Approve & Pay</button><button style="flex:1" onclick="adminRejectSub(\''+safeId(s.id)+'\',this)">❌ Reject</button></div></div>';
    }).join(''):'<p class="empty">No pending proof 🎉</p>';
  }catch(e){box.innerHTML='<p class="empty">No fit load proofs</p>';}
}
async function adminApproveSub(id,btn){
  if(btn&&btn.disabled)return;
  if(!confirm('Approve and pay this user?'))return;
  if(btn){btn.disabled=true;btn.textContent='Paying...';}
  try{await backendJson('/api/admin/earn/task-submissions/'+id+'/approve','POST',{});toast('Paid ✅');loadAdminEarn();}
  catch(e){toast(e.message);if(btn){btn.disabled=false;btn.textContent='✅ Approve & Pay';}}
}
async function adminRejectSub(id,btn){
  if(btn&&btn.disabled)return;
  if(!confirm('Reject this proof?'))return;
  if(btn)btn.disabled=true;
  try{await backendJson('/api/admin/earn/task-submissions/'+id+'/reject','POST',{});toast('Rejected');loadAdminEarn();}
  catch(e){toast(e.message);if(btn)btn.disabled=false;}
}
async function loadAdminGigOrders(){
  var box=$('adminGigOrdersList');if(!box)return;
  try{
    var list=(await backendJson('/api/admin/earn/gig-orders')).list||[];
    box.innerHTML=list.length?list.map(function(o){
      return '<div class="card" style="margin:8px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(o.title)+'</b><b>'+earnMoney(o.amount)+'</b></div><p style="font-size:12px;color:var(--muted)">Status: '+esc(o.status)+' • Worker collect: '+earnMoney(o.workerPay)+' • Fee: '+earnMoney(o.fee)+'<br>Buyer: '+esc(String(o.buyerUid||'').slice(0,6)+'...')+'<br>Worker: '+esc(String(o.workerUid||'').slice(0,6)+'...')+'</p></div>';
    }).join(''):'<p class="empty">No gig order yet</p>';
  }catch(e){box.innerHTML='<p class="empty">No fit load gig orders</p>';}
}
async function adminListFrom(path,boxId,empty){
  var box=$(boxId);if(!box)return[];
  box.innerHTML='<p class="empty">Loading...</p>';
  try{
    var d=await backendJson(path),list=d.list||d.items||d.data||[];
    if(!list.length)box.innerHTML='<p class="empty">'+empty+'</p>';
    return list;
  }catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'</p>';return[];}
}
async function loadAdminWithdraws(){
  var list=await adminListFrom('/api/admin/withdraw/list','adminWithdrawsList','No withdraw request');
  if(list.length&&$('adminWithdrawsList'))$('adminWithdrawsList').innerHTML=list.map(function(x){
    return '<div class="card" style="margin:8px 0"><b>'+esc(x.email||x.name||'User')+'</b><br>'+fmt(x.amount)+'<br><small>'+esc(x.bank||'')+' '+esc(x.accountNumber||'')+'<br>'+esc(x.accountName||'')+' • '+esc(x.status||'pending')+'</small>'+(x.status==='pending'&&typeof approveWithdraw==='function'?'<br><button onclick="approveWithdraw(\''+safeId(x.id)+'\')">Approve</button> <button onclick="rejectWithdraw(\''+safeId(x.id)+'\')">Reject</button>':'')+'</div>';
  }).join('');
}
async function loadAdminOrders(){
  var list=await adminListFrom('/api/admin/orders','adminOrdersList','No orders');
  if(list.length&&$('adminOrdersList'))$('adminOrdersList').innerHTML=list.map(function(x){
    return '<div class="card" style="margin:8px 0"><b>'+esc(x.title||x.productName||'Order')+'</b><br>'+fmt(x.amount||x.total||x.price)+'<br><small>'+esc(x.status||'')+' • '+new Date(x.createdAt||x.time||Date.now()).toLocaleString()+'</small></div>';
  }).join('');
}
async function loadAdminPosts(){
  var box=$('adminPostsList');if(!box)return;
  box.innerHTML='<p class="empty">Loading...</p>';
  try{
    var snap=await db.ref('posts').limitToLast(50).once('value'),list=[];
    snap.forEach(function(c){var p=c.val()||{};p.id=c.key;list.push(p);});
    list.reverse();
    box.innerHTML=list.length?list.map(function(p){
      return '<div class="card" style="margin:8px 0"><b>'+esc(p.name||p.authorName||'User')+'</b><p>'+esc(p.text||p.caption||'')+'</p><small>'+new Date(p.time||p.createdAt||Date.now()).toLocaleString()+'</small><br><button onclick="adminDeletePost(\''+safeId(p.id)+'\')">Delete Post</button></div>';
    }).join(''):'<p class="empty">No posts</p>';
  }catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'</p>';}
}
async function loadAdminMarket(){
  var box=$('adminMarketList');if(!box)return;
  box.innerHTML='<p class="empty">Loading...</p>';
  try{
    var snap=await db.ref('market').limitToLast(50).once('value'),list=[];
    snap.forEach(function(c){var p=c.val()||{};p.id=c.key;list.push(p);});
    list.reverse();
    box.innerHTML=list.length?list.map(function(p){
      return '<div class="card" style="margin:8px 0"><b>'+esc(p.title||p.name||'Product')+'</b><br>'+fmt(p.price)+'<p>'+esc(p.desc||p.description||'')+'</p><button onclick="adminDeleteMarket(\''+safeId(p.id)+'\')">Delete Product</button></div>';
    }).join(''):'<p class="empty">No market product</p>';
  }catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'</p>';}
}
async function loadAdminReports(){
  var box=$('adminReportsList');if(!box)return;
  box.innerHTML='<p class="empty">Loading...</p>';
  try{
    var snaps=await Promise.all([
      db.ref('helpReports').limitToLast(100).once('value').catch(function(){return null;}),
      db.ref('reports').limitToLast(100).once('value').catch(function(){return null;})
    ]);
    var list=[];
    snaps.forEach(function(snap,idx){
      if(snap)snap.forEach(function(c){
        var r=c.val()||{};r.id=c.key;r._path=idx===0?'helpReports':'reports';list.push(r);
      });
    });
    list.sort(function(a,b){return(b.time||b.createdAt||0)-(a.time||a.createdAt||0);});
    if($('adminStatReports'))$('adminStatReports').textContent=list.filter(function(r){return r.status!=='resolved';}).length;
    box.innerHTML=list.length?list.map(function(r){
      return '<div class="card" style="margin:8px 0"><p>'+esc(r.text||r.message||r.reason||'')+'</p><p>'+esc(r.details||'')+'</p><small>'+new Date(r.time||r.createdAt||Date.now()).toLocaleString()+' • '+esc(r.status||'open')+'</small><br><button onclick="adminResolveReport(\''+r._path+'\',\''+safeId(r.id)+'\',\''+(r.status==='resolved'?'open':'resolved')+'\')">'+(r.status==='resolved'?'Reopen':'Resolve')+'</button> <button onclick="adminDeleteNode(\''+r._path+'\',\''+safeId(r.id)+'\',loadAdminReports)">Delete</button></div>';
    }).join(''):'<p class="empty">No reports</p>';
  }catch(e){box.innerHTML='<p class="empty">'+esc(e.message)+'</p>';}
}
async function adminResolveReport(path,id,status){
  try{await db.ref(path+'/'+id+'/status').set(status);loadAdminReports();}
  catch(e){toast(e.message);}
}
async function adminDeleteNode(path,id,reload){
  if(!confirm('Delete this item?'))return;
  try{
    await db.ref(path+'/'+id).remove();
    toast('Deleted');
    if(reload)reload();
  }catch(e){toast(e.message);}
}
function adminDeletePost(id){adminDeleteNode('posts',id,loadAdminPosts);}
function adminDeleteMarket(id){adminDeleteNode('market',id,loadAdminMarket);}
// END Part 1: 4/4
// END SCRIPT PART 1 FULL VAR



