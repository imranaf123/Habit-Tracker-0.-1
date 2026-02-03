// Firebase Cloud Messaging Service Worker
// This file handles background push notifications from Firebase

// Import Firebase scripts
try {
    importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js');
    importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js');
    console.log('[FCM-SW] Firebase scripts loaded');
} catch (e) {
    console.log('[FCM-SW] Firebase scripts not available:', e.message);
}

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyD06tTD5NHva4LkYR71ioRxJOq_vE5rK2g",
    authDomain: "salespulse-687ed.firebaseapp.com",
    projectId: "salespulse-687ed",
    storageBucket: "salespulse-687ed.firebasestorage.app",
    messagingSenderId: "677771779167",
    appId: "1:677771779167:web:4108cec829016d6521cfea",
    measurementId: "G-Q18BKNRM84"
};

// Initialize Firebase if available
try {
    if (typeof firebase !== 'undefined' && firebase.apps) {
        if (firebase.apps.length === 0) {
            firebase.initializeApp(firebaseConfig);
            console.log('[FCM-SW] Firebase initialized');
        }
        
        const messaging = firebase.messaging();
        
        // Handle background messages
        messaging.onBackgroundMessage((payload) => {
            console.log('[FCM-SW] Background message:', payload);
            
            const notificationTitle = payload.notification?.title || payload.data?.title || 'HabitForge';
            const notificationOptions = {
                body: payload.notification?.body || payload.data?.body || 'Time to build your habit!',
                icon: './icons/icon-192x192.png',
                badge: './icons/badge-72x72.png',
                tag: payload.data?.habitId || 'habitforge-fcm-' + Date.now(),
                requireInteraction: true,
                silent: false,
                vibrate: [200, 100, 200],
                data: payload.data || {},
                actions: [
                    { action: 'complete', title: '✓ Done' },
                    { action: 'dismiss', title: 'Dismiss' }
                ]
            };
            
            return self.registration.showNotification(notificationTitle, notificationOptions);
        });
        
        console.log('[FCM-SW] Background message handler registered');
    }
} catch (e) {
    console.log('[FCM-SW] Firebase setup error:', e.message);
}

// Handle notification click
self.addEventListener('notificationclick', (event) => {
    console.log('[FCM-SW] Notification clicked:', event.action);
    
    event.notification.close();
    
    const action = event.action;
    const habitId = event.notification.data?.habitId;
    
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Focus existing window if available
                for (const client of clientList) {
                    if ('focus' in client) {
                        client.focus();
                        
                        // Send action to the client
                        if (action === 'complete' && habitId) {
                            client.postMessage({ type: 'COMPLETE_HABIT', habitId });
                        }
                        return client;
                    }
                }
                
                // Open new window
                if (clients.openWindow) {
                    return clients.openWindow('./');
                }
            })
    );
});

// Push event handler (fallback if FCM handler doesn't catch it)
self.addEventListener('push', (event) => {
    console.log('[FCM-SW] Push event received');
    
    let data = {};
    
    if (event.data) {
        try {
            data = event.data.json();
        } catch (e) {
            data = { body: event.data.text() };
        }
    }
    
    const title = data.notification?.title || data.title || 'HabitForge';
    const options = {
        body: data.notification?.body || data.body || 'Time to check your habits!',
        icon: './icons/icon-192x192.png',
        badge: './icons/badge-72x72.png',
        tag: data.tag || 'habitforge-push-' + Date.now(),
        requireInteraction: true,
        vibrate: [200, 100, 200],
        data: data.data || {},
        actions: [
            { action: 'complete', title: '✓ Done' },
            { action: 'dismiss', title: 'Dismiss' }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

// Install - skip waiting to activate immediately
self.addEventListener('install', (event) => {
    console.log('[FCM-SW] Installing...');
    self.skipWaiting();
});

// Activate - claim clients
self.addEventListener('activate', (event) => {
    console.log('[FCM-SW] Activating...');
    event.waitUntil(self.clients.claim());
});

console.log('[FCM-SW] Firebase Messaging Service Worker loaded');
