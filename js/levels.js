// ClevelUp Levels & XP - Corrected
(function(){
'use strict';
var RANKS=[{min:1,name:'Rookie'},{min:3,name:'Explorer'},{min:5,name:'Rising Star'},{min:8,name:'Pro'},{min:12,name:'Expert'},{min:16,name:'Master'},{min:20,name:'Legend'},{min:30,name:'SupaStar'}];
function rankFor(level){var r=RANKS[0].name;RANKS.forEach(function(x){if(level>=x.min)r=x.name;});return r;}
function xpForLevel(level){var n=Math.max(1,level)-1;return n*n*100;}
function levelFromXP(xp){xp=Math.max(0,Number(xp)||0);return Math.floor(Math.sqrt(xp/100))+1;}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function setText(id,text){var el=document.getElementById(id);if(el)el.textContent=text;}
function setWidth(id,pct){var el=document.getElementById(id);if(el)el.style.width=Math.max(0,Math.min(100,pct))+'%';}
function streakHTML(streak){
  streak=Math.max(0,Number(streak)||0);
  var days=['M','T','W','T','F','S','S'];
  var done=streak%7===0&&streak>0?7:streak%7;
  var html='<span style="font-size:13px">🔥 '+streak+' day streak</span>';
  days.forEach(function(d,i){html+='<span class="streak-dot'+(i<done?' done':'')+'">'+d+'</span>';});
  return html;
}
function updateLevelUI(xp,streak){
  xp=Math.max(0,Number(xp)||0);
  streak=Math.max(0,Number(streak)||0);
  var level=levelFromXP(xp),rank=rankFor(level);
  var start=xpForLevel(level),next=xpForLevel(level+1);
  var pct=next>start?((xp-start)/(next-start))*100:100;
  var xpText=xp.toLocaleString()+' XP';
  var nextText=(next-xp).toLocaleString()+' XP to Lv.'+(level+1);
  setText('headerLevel','⭐ Lv.'+level);
  setText('homeLevel',level);setText('homeRank',rank);
  setText('homeXpText',xpText);setText('homeXpNext',nextText);setWidth('homeXpFill',pct);
  setText('profileLevel',level);setText('profileRank',rank);
  setText('profileXpText',xpText);setText('profileXpNext',nextText);setWidth('profileXpFill',pct);
  setText('settingsLevelNum',level);setText('settingsRank',rank);
  setText('settingsXpText',xpText);setText('settingsXpNext',nextText);setWidth('settingsXpFill',pct);
  setText('settingsLevel','Lv.'+level+' • '+rank+' • Leaderboard, streak');
  var s1=document.getElementById('streakRow');if(s1)s1.innerHTML=streakHTML(streak);
  var s2=document.getElementById('settingsStreakRow');if(s2)s2.innerHTML=streakHTML(streak);
  window.myXP=xp;window.myLevel=level;window.myRank=rank;window.myStreak=streak;
  if(window.myProfile){myProfile.xp=xp;myProfile.level=level;myProfile.rank=rank;myProfile.streak=streak;}
  return{level:level,rank:rank,xp:xp,streak:streak};
}
function showXPToast(amount,reason){
  var box=document.getElementById('xpToast');if(!box)return;
  box.textContent='+'+amount+' XP'+(reason?' • '+reason:'');
  box.style.display='block';box.classList.remove('show');
  void box.offsetWidth;box.classList.add('show');
  clearTimeout(box._t);
  box._t=setTimeout(function(){box.classList.remove('show');box.style.display='none';},2600);
}
function showLevelUp(level){
  setText('levelUpNum','Level '+level);
  setText('levelUpRank',rankFor(level));
  if(typeof window.openModal==='function')window.openModal('levelUpModal');
  else{var m=document.getElementById('levelUpModal');if(m)m.style.display='flex';}
  if(navigator.vibrate)navigator.vibrate([80,40,80]);
}
function getUID(){
  if(window.currentUser&&window.currentUser.uid)return window.currentUser.uid;
  try{var u=firebase.auth().currentUser;return u?u.uid:null;}catch(e){return null;}
}
function getDB(){
  if(window.db)return window.db;
  try{return firebase.database();}catch(e){return null;}
}
window.awardXP=function(amount,reason){
  amount=Math.round(Number(amount)||0);
  if(amount<=0||amount>100)return Promise.resolve(false);
  var uid=getUID(),db=getDB();
  if(!uid||!db)return Promise.resolve(false);
  var oldLevel=levelFromXP(window.myXP||0);
  return db.ref('users/'+uid+'/xp').transaction(function(cur){
    return Math.max(0,Number(cur)||0)+amount;
  }).then(function(res){
    var newXP=res&&res.snapshot?Number(res.snapshot.val())||0:(window.myXP||0)+amount;
    var info=updateLevelUI(newXP,window.myStreak||0);
    db.ref('users/'+uid).update({level:info.level,rank:info.rank}).catch(function(){});
    db.ref('publicProfiles/'+uid).update({xp:newXP,level:info.level,rank:info.rank,streak:window.myStreak||0}).catch(function(){});
    showXPToast(amount,reason);
    if(info.level>oldLevel)showLevelUp(info.level);
    return true;
  }).catch(function(){return false;});
};
if(typeof window.giveXP!=='function')window.giveXP=window.awardXP;

function dateKey(offset){
  var d=new Date();d.setDate(d.getDate()+(offset||0));
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
var streakBusy=false;
window.checkDailyStreak=function(){
  var uid=getUID(),db=getDB();
  if(!uid||!db||streakBusy)return;
  var today=dateKey(0);
  if(localStorage.getItem('clevel_streak_'+uid)===today)return;
  streakBusy=true;
  db.ref('users/'+uid).once('value').then(function(snap){
    var u=snap.val()||{};
    if(u.lastStreakDate===today){
      localStorage.setItem('clevel_streak_'+uid,today);
      updateLevelUI(u.xp||0,u.streak||0);
      return null;
    }
    var streak=u.lastStreakDate===dateKey(-1)?(Number(u.streak)||0)+1:1;
    var bonus=Math.min(20,10+(streak-1)*2);
    return db.ref('users/'+uid).update({streak:streak,lastStreakDate:today}).then(function(){
      localStorage.setItem('clevel_streak_'+uid,today);
      if(window.myProfile)myProfile.lastStreakDate=today;
      updateLevelUI(u.xp||0,streak);
      db.ref('publicProfiles/'+uid).update({streak:streak}).catch(function(){});
      return window.awardXP(bonus,'Daily login 🔥');
    });
  }).catch(function(){}).then(function(){streakBusy=false;});
};

var listeningUID=null,levelRef=null;
function stopLevels(){
  if(levelRef){levelRef.off();levelRef=null;}
  listeningUID=null;
}
window.initLevels=function(){
  var uid=getUID(),db=getDB();
  if(!uid||!db)return;
  if(listeningUID===uid&&levelRef)return;
  stopLevels();
  listeningUID=uid;
  levelRef=db.ref('users/'+uid);
  levelRef.on('value',function(snap){
    if(listeningUID!==uid)return;
    var u=snap.val()||{};
    updateLevelUI(u.xp||0,u.streak||0);
  });
  window.checkDailyStreak();
};

function ensureLeaderboardButtons(){
  var box=document.getElementById('leaderboardList');
  if(!box||document.getElementById('leaderboardBtns'))return;
  var bar=document.createElement('div');
  bar.id='leaderboardBtns';
  bar.style.cssText='display:flex;gap:10px;margin:10px 0';
  bar.innerHTML=
    '<button type="button" id="leaderboardRefreshBtn" style="flex:1;padding:12px;border-radius:12px">🔄 Refresh</button>'+
    '<button type="button" id="leaderboardCancelBtn" style="flex:1;padding:12px;border-radius:12px">Cancel</button>';
  box.parentNode.insertBefore(bar,box);
  document.getElementById('leaderboardRefreshBtn').onclick=function(){
    window.loadLeaderboard();
  };
  document.getElementById('leaderboardCancelBtn').onclick=function(){
    var modal=box.closest('.modal');
    if(modal){modal.style.display='none';return;}
    if(typeof window.closeModal==='function'){
      var m=box.closest('[id$="Modal"]');
      if(m){window.closeModal(m.id);return;}
    }
    if(typeof window.showSection==='function')window.showSection('homeSec');
    else box.innerHTML='';
  };
}

window.loadLeaderboard=function(){
  var box=document.getElementById('leaderboardList'),db=getDB();
  if(!box)return;
  ensureLeaderboardButtons();
  if(!db){box.innerHTML='<p class="empty">Firebase no ready</p>';return;}
  box.innerHTML='<p class="empty">Loading...</p>';
  var done=false;
  var timer=setTimeout(function(){
    if(!done)box.innerHTML='<p class="empty">Leaderboard timeout. Check network / Firebase Rules.</p>';
  },8000);
  db.ref('publicProfiles').limitToFirst(200).once('value').then(function(snap){
    done=true;clearTimeout(timer);
    var rows=[];
    snap.forEach(function(child){
      var u=child.val()||{};
      rows.push({uid:child.key,name:u.name||u.username||'User',username:u.username||'',pic:u.photoURL||'',xp:Math.max(0,Number(u.xp)||0)});
    });
    rows.sort(function(a,b){return b.xp-a.xp;});
    rows=rows.slice(0,20);
    if(!rows.length){box.innerHTML='<p class="empty">No XP yet. Be first! 🚀</p>';return;}
    var medals=['🥇','🥈','🥉'],myUID=getUID();
    box.innerHTML=rows.map(function(r,i){
      var level=levelFromXP(r.xp);
      var pic=r.pic
        ?'<img src="'+esc(r.pic)+'" alt="" style="width:42px;height:42px;border-radius:50%;object-fit:cover;flex-shrink:0">'
        :'<div style="width:42px;height:42px;border-radius:50%;background:var(--card2);display:flex;align-items:center;justify-content:center;flex-shrink:0">👤</div>';
      return '<div class="card" style="display:flex;align-items:center;gap:10px;margin:8px 0;'+(r.uid===myUID?'border:1px solid #F59E0B;':'')+'">'
        +'<b style="width:34px;text-align:center">'+(medals[i]||(i+1))+'</b>'+pic
        +'<div style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(r.name)+(r.uid===myUID?' (You)':'')+'</b>'
        +'<small style="color:var(--muted)">'+(r.username?'@'+esc(r.username)+' • ':'')+'⭐ Lv.'+level+' • '+esc(rankFor(level))+'</small></div>'
        +'<b style="color:#F59E0B">'+r.xp.toLocaleString()+' XP</b></div>';
    }).join('');
  }).catch(function(e){
    done=true;clearTimeout(timer);
    console.log('Leaderboard error:',e);
    box.innerHTML='<p class="empty">Leaderboard no load: '+esc(e.message||e)+'</p>';
  });
};

window.updateLevelUI=updateLevelUI;
window.levelFromXP=levelFromXP;
window.rankForLevel=rankFor;
window.stopLevels=stopLevels;

try{
  firebase.auth().onAuthStateChanged(function(user){
    if(user)setTimeout(window.initLevels,300);
    else{stopLevels();updateLevelUI(0,0);}
  });
}catch(e){}
document.addEventListener('DOMContentLoaded',function(){
  updateLevelUI(window.myXP||0,window.myStreak||0);
  ensureLeaderboardButtons();
});
})();
