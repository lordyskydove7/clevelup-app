// firebase-messaging-sw.js - FIXED FOR ALL NOTIFICATIONS
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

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

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "ClevelUp";
  const body = payload.notification?.body || "You have a new notification";
  const options = {
    body: body,
    icon: "./logo.png",
    badge: "./logo.png",
    data: payload.data || {},
    tag: payload.data?.type || "general",
    vibrate: [200, 100, 200]
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const type = event.notification.data?.type || "general";
  let url = "./index.html";
  if(type === "chat") url = "./index.html#chat";
  if(type === "follow") url = "./index.html#profile";
  event.waitUntil(clients.matchAll({type: 'window'}).then(clientsArr => {
    for(const c of clientsArr){ if(c.url.includes('index.html')){ c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
