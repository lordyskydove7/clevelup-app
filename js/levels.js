// ClevelUp Levels & XP
(function () {
  'use strict';

  var RANKS = [
    { min: 1, name: 'Rookie' },
    { min: 3, name: 'Explorer' },
    { min: 5, name: 'Rising Star' },
    { min: 8, name: 'Pro' },
    { min: 12, name: 'Expert' },
    { min: 16, name: 'Master' },
    { min: 20, name: 'Legend' },
    { min: 30, name: 'SupaStar' }
  ];

  function rankFor(level) {
    var r = RANKS[0].name;
    RANKS.forEach(function (x) { if (level >= x.min) r = x.name; });
    return r;
  }

  // Level 1: 0 XP, Lv2: 100, Lv3: 400, Lv4: 900, Lv5: 1600...
  function xpForLevel(level) {
    var n = Math.max(1, level) - 1;
    return n * n * 100;
  }

  function levelFromXP(xp) {
    xp = Math.max(0, Number(xp) || 0);
    return Math.floor(Math.sqrt(xp / 100)) + 1;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setWidth(id, pct) {
    var el = document.getElementById(id);
    if (el) el.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function streakHTML(streak) {
    streak = Math.max(0, Number(streak) || 0);
    var days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var done = streak % 7 === 0 && streak > 0 ? 7 : streak % 7;
    var html = '<span style="font-size:13px">🔥 ' + streak + ' day streak</span>';
    days.forEach(function (d, i) {
      html += '<span class="streak-dot' + (i < done ? ' done' : '') + '">' + d + '</span>';
    });
    return html;
  }

  function updateLevelUI(xp, streak) {
    xp = Math.max(0, Number(xp) || 0);
    var level = levelFromXP(xp);
    var rank = rankFor(level);
    var start = xpForLevel(level);
    var next = xpForLevel(level + 1);
    var pct = next > start ? ((xp - start) / (next - start)) * 100 : 100;
    var xpText = xp.toLocaleString() + ' XP';
    var nextText = (next - xp).toLocaleString() + ' XP to Lv.' + (level + 1);

    setText('headerLevel', '⭐ Lv.' + level);
    setText('homeLevel', level);
    setText('homeRank', rank);
    setText('homeXpText', xpText);
    setText('homeXpNext', nextText);
    setWidth('homeXpFill', pct);

    setText('profileLevel', level);
    setText('profileRank', rank);
    setText('profileXpText', xpText);
    setText('profileXpNext', nextText);
    setWidth('profileXpFill', pct);

    setText('settingsLevelNum', level);
    setText('settingsRank', rank);
    setText('settingsXpText', xpText);
    setText('settingsXpNext', nextText);
    setWidth('settingsXpFill', pct);
    setText('settingsLevel', 'Lv.' + level + ' • ' + rank + ' • Leaderboard, streak');

    var s1 = document.getElementById('streakRow');
    if (s1) s1.innerHTML = streakHTML(streak);
    var s2 = document.getElementById('settingsStreakRow');
    if (s2) s2.innerHTML = streakHTML(streak);

    window.myXP = xp;
    window.myLevel = level;
    window.myRank = rank;
    return { level: level, rank: rank, xp: xp };
  }

  function showXPToast(amount, reason) {
    var box = document.getElementById('xpToast');
    if (!box) return;
    box.textContent = '+' + amount + ' XP' + (reason ? ' • ' + reason : '');
    box.style.display = 'block';
    box.classList.remove('show');
    void box.offsetWidth;
    box.classList.add('show');
    clearTimeout(box._t);
    box._t = setTimeout(function () {
      box.classList.remove('show');
      box.style.display = 'none';
    }, 2600);
  }

  function showLevelUp(level) {
    setText('levelUpNum', 'Level ' + level);
    setText('levelUpRank', rankFor(level));
    if (typeof window.openModal === 'function') window.openModal('levelUpModal');
    else {
      var m = document.getElementById('levelUpModal');
      if (m) m.style.display = 'flex';
    }
    if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
  }

  function getUID() {
    if (window.currentUser && window.currentUser.uid) return window.currentUser.uid;
    try {
      var u = firebase.auth().currentUser;
      return u ? u.uid : null;
    } catch (e) { return null; }
  }

  function getDB() {
    if (window.db) return window.db;
    try { return firebase.database(); } catch (e) { return null; }
  }

  // awardXP(15, 'Post')
  window.awardXP = function (amount, reason) {
    amount = Math.round(Number(amount) || 0);
    if (amount <= 0) return Promise.resolve(false);
    var uid = getUID();
    var db = getDB();
    if (!uid || !db) return Promise.resolve(false);

    var oldLevel = levelFromXP(window.myXP || 0);
    return db.ref('users/' + uid + '/xp').transaction(function (cur) {
      return Math.max(0, Number(cur) || 0) + amount;
    }).then(function (res) {
      var newXP = res && res.snapshot ? Number(res.snapshot.val()) || 0 : (window.myXP || 0) + amount;
      var info = updateLevelUI(newXP, window.myStreak || 0);
      db.ref('users/' + uid).update({ level: info.level, rank: info.rank }).catch(function () {});
      showXPToast(amount, reason);
      if (info.level > oldLevel) showLevelUp(info.level);
      return true;
    }).catch(function () { return false; });
  };

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function yesterdayKey() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  window.checkDailyStreak = function () {
    var uid = getUID();
    var db = getDB();
    if (!uid || !db) return;
    var today = todayKey();
    if (localStorage.getItem('clevel_streak_' + uid) === today) return;

    db.ref('users/' + uid).once('value').then(function (snap) {
      var u = snap.val() || {};
      if (u.lastStreakDate === today) {
        localStorage.setItem('clevel_streak_' + uid, today);
        window.myStreak = Number(u.streak) || 0;
        updateLevelUI(u.xp || 0, window.myStreak);
        return;
      }
      var streak = u.lastStreakDate === yesterdayKey() ? (Number(u.streak) || 0) + 1 : 1;
      var bonus = Math.min(20, 10 + (streak - 1) * 2); // 10,12,14... max 20
      window.myStreak = streak;
      localStorage.setItem('clevel_streak_' + uid, today);
      return db.ref('users/' + uid).update({
        streak: streak,
        lastStreakDate: today
      }).then(function () {
        updateLevelUI(u.xp || 0, streak);
        return window.awardXP(bonus, 'Daily login 🔥');
      });
    }).catch(function () {});
  };

    var listeningUID = null;
  window.initLevels = function () {
    var uid = getUID();
    var db = getDB();
    if (!uid || !db || listeningUID === uid) return;
    listeningUID = uid;

    // Load once, no heavy listener
    db.ref('users/' + uid).once('value').then(function (snap) {
      var u = snap.val() || {};
      window.myStreak = Number(u.streak) || 0;
      updateLevelUI(u.xp || 0, window.myStreak);
      window.checkDailyStreak();
    }).catch(function () {});

    // Only listen to XP number, light
    db.ref('users/' + uid + '/xp').on('value', function (snap) {
      updateLevelUI(Number(snap.val()) || 0, window.myStreak || 0);
    });
  };
  
  window.loadLeaderboard = function () {
    var box = document.getElementById('leaderboardList');
    var db = getDB();
    if (!box) return;
    if (!db) { box.innerHTML = '<p class="empty">Leaderboard no load</p>'; return; }
    box.innerHTML = '<p class="empty">Loading...</p>';

    db.ref('users').orderByChild('xp').limitToLast(20).once('value').then(function (snap) {
      var rows = [];
      snap.forEach(function (child) {
        var u = child.val() || {};
        rows.push({
          uid: child.key,
          name: u.name || u.displayName || u.username || 'User',
          pic: u.profilePic || u.photoURL || u.avatar || '',
          xp: Math.max(0, Number(u.xp) || 0)
        });
      });
      rows.sort(function (a, b) { return b.xp - a.xp; });

      if (!rows.length) {
        box.innerHTML = '<p class="empty">No XP yet. Be first! 🚀</p>';
        return;
      }

      var medals = ['🥇', '🥈', '🥉'];
      var myUID = getUID();
      box.innerHTML = rows.map(function (r, i) {
        var level = levelFromXP(r.xp);
        var pic = r.pic
          ? '<img src="' + esc(r.pic) + '" alt="" style="width:42px;height:42px;border-radius:50%;object-fit:cover;flex-shrink:0">'
          : '<div style="width:42px;height:42px;border-radius:50%;background:var(--card2);display:flex;align-items:center;justify-content:center;flex-shrink:0">👤</div>';
        return '<div class="card" style="display:flex;align-items:center;gap:10px;margin:8px 0;' +
          (r.uid === myUID ? 'border:1px solid #F59E0B;' : '') + '">' +
          '<b style="width:34px;text-align:center">' + (medals[i] || (i + 1)) + '</b>' + pic +
          '<div style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
          esc(r.name) + (r.uid === myUID ? ' (You)' : '') + '</b>' +
          '<small style="color:var(--muted)">⭐ Lv.' + level + ' • ' + esc(rankFor(level)) + '</small></div>' +
          '<b style="color:#F59E0B">' + r.xp.toLocaleString() + ' XP</b></div>';
      }).join('');
    }).catch(function () {
      box.innerHTML = '<p class="empty">Leaderboard no load. Try again.</p>';
    });
  };

  window.updateLevelUI = updateLevelUI;
  window.levelFromXP = levelFromXP;
  window.rankForLevel = rankFor;

  // Auto-start when user login
  try {
    firebase.auth().onAuthStateChanged(function (user) {
      if (user) {
        window.currentUser = window.currentUser || user;
        setTimeout(window.initLevels, 300);
      } else {
        listeningUID = null;
        updateLevelUI(0, 0);
      }
    });
  } catch (e) {}

  document.addEventListener('DOMContentLoaded', function () {
    updateLevelUI(window.myXP || 0, window.myStreak || 0);
  });

  // Bridge: your app dey call giveXP(), this file get awardXP()
  window.giveXP = window.awardXP;

  // Ready XP actions
  window.xpForPost = function () { return window.awardXP(15, 'Post 📝'); };
  window.xpForComment = function () { return window.awardXP(5, 'Comment 💬'); };
  window.xpForLike = function () { return window.awardXP(2, 'Like ❤️'); };
  window.xpForShare = function () { return window.awardXP(5, 'Share 🔗'); };
  window.xpForReferral = function () { return window.awardXP(50, 'Referral 👥'); };
  window.xpForStory = function () { return window.awardXP(10, 'Story 📸'); };
  window.xpForFollow = function () { return window.awardXP(5, 'Follow ➕'); };
})();
