// ===== ClevelUp Service Worker + FCM =====
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyC4lgaubwmhqoItU9bcJDm16q3PZuUeRFM",
  authDomain: "clevelup-d1778.firebaseapp.com",
  databaseURL: "https://clevelup-d1778-default-rtdb.firebaseio.com",
  projectId: "clevelup-d1778",
  storageBucket: "clevelup-d1778.firebasestorage.app",
  messagingSenderId: "271560217536",
  appId: "1:271560217536:web:fdea83d33599f51647ae25"
});

var messaging = firebase.messaging();
var CACHE_VERSION = 'clevelup-v1.4.7';
var APP_SHELL = ['./','index.html','icon-192.png','icon-512.png','manifest.json'];

self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function(cache){
      return Promise.all(APP_SHELL.map(function(url){
        return cache.add(url).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE_VERSION) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(event){
  if(event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if(req.method !== 'GET') return;

  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(url.pathname.indexOf('firebase-messaging-sw.js') !== -1) return;

  if(req.mode === 'navigate'){
    event.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function(cache){ cache.put('index.html', copy); });
        return res;
      }).catch(function(){
        return caches.match('index.html').then(function(cached){
          return cached || caches.match('./');
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function(cached){
      var network = fetch(req).then(function(res){
        if(res && res.status === 200){
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function(cache){ cache.put(req, copy); });
        }
        return res;
      }).catch(function(){ return cached; });
      return cached || network;
    })
  );
});

messaging.onBackgroundMessage(function(payload){
  var data = payload.data || {};
  var notif = payload.notification || {};
  var title = data.title || notif.title || 'ClevelUp';
  var body = data.body || notif.body || 'You get new notification';
  var type = data.type || 'general';
  var isCall = type === 'incoming_call';
  var isGroup = type === 'group_message';

  var target = new URL('./', self.registration.scope);
  if(data.url){
    try{
      var supplied = new URL(data.url, self.registration.scope);
      if(supplied.origin === self.location.origin) target = supplied;
    }catch(e){}
  }
  target.searchParams.set('notif', type);
  if(data.broadcastId) target.searchParams.set('broadcastId', data.broadcastId);
  if(data.callId) target.searchParams.set('callId', data.callId);
  if(data.callerId) target.searchParams.set('callerId', data.callerId);
  if(data.from) target.searchParams.set('from', data.from);
  if(data.orderId) target.searchParams.set('orderId', data.orderId);
  if(data.postId) target.searchParams.set('postId', data.postId);

  var icon = new URL('icon-192.png', self.registration.scope).href;

  self.registration.showNotification(title, {
    body: body,
    icon: icon,
    badge: icon,
    tag: isCall ? 'incoming-call' : (data.broadcastId || data.tag || 'clevelup'),
    renotify: true,
    requireInteraction: isCall,
    vibrate: isCall ? [300,150,300,150,300] : isGroup ? [80,50,80] : [100,50,100],
    data: {
      url: target.href,
      type: type,
      broadcastId: data.broadcastId || '',
      callId: data.callId || '',
      callerId: data.callerId || ''
    }
  });
});

self.addEventListener('notificationclick', function(event){
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    clients.matchAll({type:'window', includeUncontrolled:true}).then(function(list){
      for(var i=0;i<list.length;i++){
        var client = list[i];
        if(client.url.indexOf(self.registration.scope) === 0 && 'focus' in client){
          if('navigate' in client){
            return client.navigate(url).then(function(c){ return (c || client).focus(); });
          }
          return client.focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
