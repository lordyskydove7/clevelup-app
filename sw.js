// ===== ClevelUp Service Worker + FCM - COMBINED - KEYS RESTORED =====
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
  const title = (payload.notification && payload.notification.title) || "ClevelUp";
  const body = (payload.notification && payload.notification.body) || "";
  self.registration.showNotification(title, { body: body, icon: "./icon-192.png" });
});

const CACHE = "clevelup-v2";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(()=> self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => k!==CACHE ? caches.delete(k) : null))).then(()=> self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = e.request.url;
  // FIXED: Never cache Firebase / Google / API - always go network
  if(url.includes("firebase") || url.includes("googleapis") || url.includes("firestore") || url.includes("firebasedatabase") || e.request.method !== "GET"){
    return;
  }
  // FIXED: index.html always network first, so update go show
  if(url.endsWith("/") || url.includes("index.html")){
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(()=> caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request).catch(()=> caches.match("./index.html"))));
});
