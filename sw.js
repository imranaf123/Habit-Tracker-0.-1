// HabitForge Service Worker v3 - Offline Caching, Icons & Notifications
const CACHE_NAME = 'habitforge-cache-v3';
const ICON_CACHE = 'habitforge-icons-v2';
const AVATAR_CACHE = 'habitforge-avatars-v1';

const STATIC_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './themes.css',
    './db.js',
    './icons.js',
    './app.js',
    './notifications.js',
    './manifest.json'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing HabitForge Service Worker v3...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Caching static assets');
                return Promise.all(
                    STATIC_ASSETS.map(url => 
                        cache.add(url).catch(e => {
                            console.log(`[SW] Failed to cache ${url}:`, e.message);
                        })
                    )
                );
            })
            .then(() => {
                console.log('[SW] Install complete');
                return self.skipWaiting();
            })
    );
});

// Activate event - clean up old caches and claim clients
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => {
                            // Keep current caches
                            return name !== CACHE_NAME && 
                                   name !== ICON_CACHE && 
                                   name !== AVATAR_CACHE &&
                                   name.startsWith('habitforge');
                        })
                        .map((name) => {
                            console.log('[SW] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => {
                console.log('[SW] Activation complete, claiming clients');
                return self.clients.claim();
            })
    );
});

// Fetch event - handle all network requests
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    
    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }
    
    // Handle icon requests - check icon cache first
    if (url.pathname.includes('/icons/') || url.pathname.includes('icons/')) {
        event.respondWith(handleIconRequest(event.request));
        return;
    }
    
    // Handle DiceBear avatar requests
    if (url.hostname.includes('dicebear.com')) {
        event.respondWith(handleAvatarRequest(event.request));
        return;
    }
    
    // Skip other cross-origin requests
    if (url.origin !== location.origin) {
        return;
    }
    
    // Cache-first for static assets
    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    // Return cached response and update in background
                    event.waitUntil(
                        fetch(event.request)
                            .then(response => {
                                if (response && response.ok) {
                                    caches.open(CACHE_NAME).then(cache => {
                                        cache.put(event.request, response);
                                    });
                                }
                            })
                            .catch(() => {})
                    );
                    return cachedResponse;
                }
                
                return fetch(event.request)
                    .then((response) => {
                        if (!response || response.status !== 200) {
                            return response;
                        }
                        
                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseToCache);
                        });
                        
                        return response;
                    })
                    .catch(() => {
                        // Return offline fallback for navigation requests
                        if (event.request.mode === 'navigate') {
                            return caches.match('./index.html');
                        }
                        return new Response('Offline', { status: 503 });
                    });
            })
    );
});

// Handle icon requests with fallback to generated icons
async function handleIconRequest(request) {
    const url = new URL(request.url);
    
    // Try icon cache first
    const iconCache = await caches.open(ICON_CACHE);
    
    // Try multiple path variations
    const paths = [
        url.pathname,
        url.pathname.replace(/^\//, ''),
        '.' + url.pathname,
        url.pathname.replace(/^\.\//, '')
    ];
    
    for (const path of paths) {
        const cached = await iconCache.match(path);
        if (cached) return cached;
    }
    
    // Try the main cache
    const mainCache = await caches.open(CACHE_NAME);
    for (const path of paths) {
        const cached = await mainCache.match(path);
        if (cached) return cached;
    }
    
    // Generate a fallback SVG icon
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
        <defs>
            <linearGradient id="fg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#ec4899"/>
                <stop offset="50%" stop-color="#a855f7"/>
                <stop offset="100%" stop-color="#f97316"/>
            </linearGradient>
        </defs>
        <rect width="512" height="512" rx="80" fill="#0a0a14"/>
        <path d="M256 52 C256 52 100 200 100 310 C100 395 170 460 256 460 C342 460 412 395 412 310 C412 200 256 52 256 52Z" fill="url(#fg)"/>
        <path d="M256 200 C256 200 186 270 186 330 C186 375 218 410 256 410 C294 410 326 375 326 330 C326 270 256 200 256 200Z" fill="white" fill-opacity="0.85"/>
    </svg>`;
    
    return new Response(svgIcon, {
        headers: { 'Content-Type': 'image/svg+xml' }
    });
}

// Handle avatar requests with caching
async function handleAvatarRequest(request) {
    const cache = await caches.open(AVATAR_CACHE);
    const cached = await cache.match(request);
    
    if (cached) return cached;
    
    try {
        const response = await fetch(request);
        if (response.ok) {
            cache.put(request, response.clone());
        }
        return response;
    } catch (e) {
        // Return a placeholder avatar
        const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="#7c4dff"/>
            <circle cx="50" cy="40" r="15" fill="white"/>
            <ellipse cx="50" cy="75" rx="25" ry="15" fill="white"/>
        </svg>`;
        return new Response(placeholder, {
            headers: { 'Content-Type': 'image/svg+xml' }
        });
    }
}

// Handle messages from main thread
self.addEventListener('message', (event) => {
    console.log('[SW] Message received:', event.data);
    
    if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
        const { title, body, icon, badge, tag, data } = event.data;
        
        self.registration.showNotification(title || 'HabitForge', {
            body: body || 'Time to build your habit!',
            icon: icon || './icons/icon-192x192.png',
            badge: badge || './icons/badge-72x72.png',
            tag: tag || 'habitforge-' + Date.now(),
            requireInteraction: true,
            silent: false,
            vibrate: [200, 100, 200],
            data: data || {},
            actions: [
                { action: 'complete', title: '✓ Done' },
                { action: 'snooze', title: '⏰ Later' }
            ]
        }).then(() => {
            console.log('[SW] Notification shown successfully');
        }).catch(e => {
            console.error('[SW] Failed to show notification:', e);
        });
    }
    
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'CHECK_REMINDERS') {
        checkAndSendReminders();
    }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked:', event.action);
    
    event.notification.close();
    
    const action = event.action;
    const habitId = event.notification.data?.habitId;
    
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Try to focus an existing window
                for (const client of clientList) {
                    if (client.url.includes(self.registration.scope) && 'focus' in client) {
                        client.focus();
                        
                        // Send action to the client
                        if (action === 'complete' && habitId) {
                            client.postMessage({ type: 'COMPLETE_HABIT', habitId });
                        }
                        return client;
                    }
                }
                
                // Open new window if none exist
                if (clients.openWindow) {
                    return clients.openWindow('./');
                }
            })
    );
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
    console.log('[SW] Notification closed');
});

// Push event handler (for FCM)
self.addEventListener('push', (event) => {
    console.log('[SW] Push event received');
    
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

// Periodic background sync (if supported)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'habit-reminders') {
        console.log('[SW] Periodic sync: checking habit reminders');
        event.waitUntil(checkAndSendReminders());
    }
});

// Check reminders from IndexedDB
async function checkAndSendReminders() {
    try {
        // Open IndexedDB directly in service worker
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open('habitforge_db', 1);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        
        // Get habits with reminders
        const tx = db.transaction(['habits', 'completions'], 'readonly');
        const habitsStore = tx.objectStore('habits');
        const completionsStore = tx.objectStore('completions');
        
        const habits = await new Promise((resolve, reject) => {
            const request = habitsStore.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        
        const completions = await new Promise((resolve, reject) => {
            const request = completionsStore.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const currentTime = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;
        
        for (const habit of habits) {
            if (!habit.reminderTime) continue;
            
            // Check if reminder time matches (within 1 minute)
            const [rHour, rMinute] = habit.reminderTime.split(':').map(Number);
            if (currentHour === rHour && Math.abs(currentMinute - rMinute) <= 1) {
                // Check if not already completed today
                const completed = completions.some(c => c.habitId === habit.id && c.date === today);
                
                if (!completed) {
                    await self.registration.showNotification('HabitForge', {
                        body: `Time for ${habit.name}! ${habit.icon}`,
                        icon: './icons/icon-192x192.png',
                        badge: './icons/badge-72x72.png',
                        tag: 'habit-' + habit.id,
                        requireInteraction: true,
                        vibrate: [200, 100, 200],
                        data: { habitId: habit.id },
                        actions: [
                            { action: 'complete', title: '✓ Done' },
                            { action: 'snooze', title: '⏰ Later' }
                        ]
                    });
                }
            }
        }
        
        db.close();
    } catch (e) {
        console.error('[SW] Error checking reminders:', e);
    }
}

console.log('[SW] HabitForge Service Worker v3 loaded');
