// ===== ClevelUp Service Worker + FCM - COMBINED - FIXED =====
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyC4lgaubwmhqoItU9bcJDm16q3PZuUeRFM",
  authDomain: "clevelup-d1778.firebaseapp.com",
  databaseURL: "https://clevelup-d1778-default-rtdb.firebaseio.com",
  projectId: "clevelup-d1778",
  storageBucket: "clevelup-d1778.firebasestorage.app",
  messagingSenderId: "271560217536",
  appId: "1:271560217536:web:fdea83d33599f51647ae25"
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage(function(payload){
  const title = (payload.notification && payload.notification.title) || (payload.data && payload.data.title) || "ClevelUp";
  const body = (payload.notification && payload.notification.body) || (payload.data && payload.data.body) || "";
  self.registration.showNotification(title, {
    body: body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag: "clevelup",
    data: { url: "./index.html" }
  });
});

self.addEventListener('notificationclick', function(event){
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList){
      for(let i=0; i<clientList.length; i++){
        const client = clientList[i];
        if(client.url.includes('clevelup') && 'focus' in client) return client.focus();
      }
      if(clients.openWindow) return clients.openWindow('./index.html');
    })
  );
});

const CACHE = "clevelup-v3";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      // FIXED: add one-by-one, one missing file no go kill install
      for(let f of FILES){
        try { await c.add(f); } catch(err){ console.log("SW cache skip:", f); }
      }
    }).then(()=> self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => k!==CACHE ? caches.delete(k) : null)))
    .then(()=> self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = e.request.url;

  // FIXED: Never cache these - always network
  if(
    e.request.method !== "GET" ||
    url.includes("firebase") ||
    url.includes("googleapis") ||
    url.includes("firestore") ||
    url.includes("firebasedatabase") ||
    url.includes("onrender.com") ||
    url.includes("paystack") ||
    url.includes("vtpass") ||
    url.includes("chrome-extension")
  ){
    return;
  }

  // FIXED: index.html always network-first, so update go show
  if(url.endsWith("/") || url.includes("index.html")){
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }).catch(()=> caches.match("./index.html"))
    );
    return;
  }

  // Other static files: cache-first
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request).then(netRes => {
      const copy = netRes.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return netRes;
    }).catch(()=> caches.match("./index.html")))
  );
});
