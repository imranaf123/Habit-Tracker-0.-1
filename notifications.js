// HabitForge Notifications Module v2
// Handles push notifications for habit reminders with proper permission flow

const firebaseConfig = {
    apiKey: "AIzaSyD06tTD5NHva4LkYR71ioRxJOq_vE5rK2g",
    authDomain: "salespulse-687ed.firebaseapp.com",
    projectId: "salespulse-687ed",
    storageBucket: "salespulse-687ed.firebasestorage.app",
    messagingSenderId: "677771779167",
    appId: "1:677771779167:web:4108cec829016d6521cfea",
    measurementId: "G-Q18BKNRM84"
};

const VAPID_KEY = 'BK_79WGvFfvpC5F5Kf_3ZthajZcnjXEpL8H75g7G0lqhpw5PzJeypEfBJ9ojtH1Rd02W0mu_brwPnq6QNWlm2NE';

let messaging = null;
let notificationTimers = [];
let swRegistration = null;
let isInitialized = false;

// Initialize Firebase and notifications
async function initNotifications() {
    if (isInitialized) return;
    
    try {
        console.log('[Notifications] Initializing...');
        
        // Wait for service worker to be ready
        if ('serviceWorker' in navigator) {
            try {
                swRegistration = await navigator.serviceWorker.ready;
                console.log('[Notifications] Service worker ready');
            } catch (e) {
                console.log('[Notifications] SW not ready yet:', e.message);
            }
        }
        
        // Initialize Firebase if available
        if (typeof firebase !== 'undefined' && firebase.apps) {
            if (firebase.apps.length === 0) {
                firebase.initializeApp(firebaseConfig);
                console.log('[Notifications] Firebase initialized');
            }
            
            if (firebase.messaging) {
                try {
                    messaging = firebase.messaging();
                    
                    // Handle foreground messages
                    messaging.onMessage((payload) => {
                        console.log('[Notifications] Foreground message:', payload);
                        showForegroundNotification(payload);
                    });
                    
                    console.log('[Notifications] Firebase Messaging ready');
                } catch (e) {
                    console.log('[Notifications] FCM setup error:', e.message);
                }
            }
        }
        
        isInitialized = true;
        console.log('[Notifications] Initialization complete');
        
    } catch (e) {
        console.error('[Notifications] Init error:', e);
    }
}

// Show in-app notification for foreground messages
function showForegroundNotification(payload) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.cssText = 'display: flex; align-items: center; gap: 12px; max-width: 340px;';
    
    const icon = payload.data?.icon || payload.notification?.icon || '🔔';
    const title = payload.notification?.title || 'HabitForge';
    const body = payload.notification?.body || 'Time to build your habit!';
    
    toast.innerHTML = `
        <div style="font-size: 24px;">${icon}</div>
        <div>
            <strong style="display: block; margin-bottom: 4px;">${title}</strong>
            <span style="opacity: 0.8;">${body}</span>
        </div>
    `;
    document.body.appendChild(toast);
    
    // Play notification sound
    playNotificationSound();
    
    setTimeout(() => toast.remove(), 5000);
}

// Play a notification sound
function playNotificationSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        gainNode.gain.value = 0.1;
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        oscillator.stop(audioContext.currentTime + 0.3);
    } catch (e) {
        // Silent fail - audio not critical
    }
}

// Request notification permission - the main entry point
async function requestNotificationPermission() {
    console.log('[Notifications] Requesting permission...');
    
    try {
        // Check if notifications are supported
        if (!('Notification' in window)) {
            console.log('[Notifications] Not supported');
            return { 
                success: false, 
                message: 'Notifications are not supported in this browser. Try using Chrome, Firefox, or Edge.' 
            };
        }
        
        // Check if service workers are supported
        if (!('serviceWorker' in navigator)) {
            return { 
                success: false, 
                message: 'Service workers not supported. Please use a modern browser.' 
            };
        }
        
        // Check current permission state
        const currentPermission = Notification.permission;
        console.log('[Notifications] Current permission:', currentPermission);
        
        if (currentPermission === 'denied') {
            return { 
                success: false, 
                message: 'Notifications are blocked. Please enable them in your browser settings (click the lock icon in the address bar).' 
            };
        }
        
        // Request permission if not granted
        let permission = currentPermission;
        if (currentPermission !== 'granted') {
            console.log('[Notifications] Requesting permission from user...');
            permission = await Notification.requestPermission();
            console.log('[Notifications] Permission result:', permission);
        }
        
        if (permission !== 'granted') {
            return { 
                success: false, 
                message: 'Notification permission was denied. You can enable it later in browser settings.' 
            };
        }
        
        // Ensure service worker is registered and active
        if (!swRegistration) {
            console.log('[Notifications] Waiting for service worker...');
            swRegistration = await navigator.serviceWorker.ready;
        }
        
        console.log('[Notifications] SW registration:', swRegistration);
        
        // Try to get FCM token
        let token = null;
        if (messaging) {
            try {
                console.log('[Notifications] Getting FCM token...');
                token = await messaging.getToken({
                    vapidKey: VAPID_KEY,
                    serviceWorkerRegistration: swRegistration
                });
                console.log('[Notifications] FCM Token obtained:', token ? 'yes' : 'no');
            } catch (e) {
                console.log('[Notifications] FCM token error (using local):', e.message);
                // Continue without FCM - local notifications will still work
            }
        }
        
        // Test notification to confirm everything works
        console.log('[Notifications] Sending test notification...');
        const testResult = await showLocalNotification(
            '🎉 Notifications Enabled!',
            'You will now receive habit reminders. Great job taking control of your habits!',
            '✅',
            'habitforge-test-' + Date.now()
        );
        
        if (!testResult) {
            console.log('[Notifications] Test notification failed');
            return {
                success: false,
                message: 'Could not show test notification. Please try again.'
            };
        }
        
        console.log('[Notifications] Setup complete!');
        return { 
            success: true, 
            token: token,
            message: 'Notifications enabled successfully!'
        };
        
    } catch (error) {
        console.error('[Notifications] Permission error:', error);
        return { 
            success: false, 
            message: 'Error enabling notifications: ' + error.message 
        };
    }
}

// Show a local notification using the service worker
async function showLocalNotification(title, body, icon = '🔔', tag = null) {
    console.log('[Notifications] Showing notification:', title);
    
    try {
        // Ensure we have a service worker
        if (!swRegistration) {
            if ('serviceWorker' in navigator) {
                swRegistration = await navigator.serviceWorker.ready;
            } else {
                throw new Error('Service worker not available');
            }
        }
        
        // Use service worker to show notification (works in background)
        await swRegistration.showNotification(title, {
            body: body,
            icon: './icons/icon-192x192.png',
            badge: './icons/badge-72x72.png',
            tag: tag || 'habitforge-' + Date.now(),
            requireInteraction: false,
            vibrate: [200, 100, 200],
            data: { 
                icon: icon,
                timestamp: Date.now()
            }
        });
        
        console.log('[Notifications] Notification shown via SW');
        return true;
        
    } catch (e) {
        console.error('[Notifications] SW notification failed:', e);
        
        // Fallback to Notification API
        try {
            if (Notification.permission === 'granted') {
                new Notification(title, {
                    body: body,
                    icon: './icons/icon-192x192.png',
                    tag: tag || 'habitforge-' + Date.now()
                });
                console.log('[Notifications] Fallback notification shown');
                return true;
            }
        } catch (e2) {
            console.error('[Notifications] Fallback also failed:', e2);
        }
        
        return false;
    }
}

// Schedule habit reminders
async function scheduleHabitReminders(habits) {
    console.log('[Notifications] Scheduling reminders for', habits.length, 'habits');
    
    // Clear existing timers
    notificationTimers.forEach(timer => {
        clearTimeout(timer);
        clearInterval(timer);
    });
    notificationTimers = [];
    
    // Check if notifications are enabled
    if (!('Notification' in window) || Notification.permission !== 'granted') {
        console.log('[Notifications] Permission not granted, skipping scheduling');
        return;
    }
    
    const now = new Date();
    let scheduledCount = 0;
    
    for (const habit of habits) {
        if (!habit.reminderTime) continue;
        
        const [hours, minutes] = habit.reminderTime.split(':').map(Number);
        
        // Calculate next reminder time
        const reminderDate = new Date();
        reminderDate.setHours(hours, minutes, 0, 0);
        
        // If time has passed today, schedule for tomorrow
        if (reminderDate <= now) {
            reminderDate.setDate(reminderDate.getDate() + 1);
        }
        
        const delay = reminderDate.getTime() - now.getTime();
        
        // Only schedule if within 24 hours
        if (delay > 0 && delay < 24 * 60 * 60 * 1000) {
            const timer = setTimeout(() => {
                sendHabitNotification(habit);
            }, delay);
            
            notificationTimers.push(timer);
            scheduledCount++;
            
            console.log(`[Notifications] Scheduled "${habit.name}" in ${Math.round(delay / 60000)} minutes`);
        }
    }
    
    // Also set up a minute-by-minute checker for reliability
    const minuteChecker = setInterval(async () => {
        await checkCurrentReminders(habits);
    }, 60000);
    notificationTimers.push(minuteChecker);
    
    console.log(`[Notifications] Scheduled ${scheduledCount} habit reminders`);
    
    // Store reminders for service worker background check
    try {
        const { DB } = await import('./db.js');
        await DB.set(DB.STORES.QUOTES, 'scheduled_reminders', {
            habits: habits.filter(h => h.reminderTime).map(h => ({
                id: h.id,
                name: h.name,
                icon: h.icon,
                reminderTime: h.reminderTime
            })),
            updatedAt: new Date().toISOString()
        });
    } catch (e) {
        console.log('[Notifications] Could not store reminders:', e.message);
    }
}

// Check if any reminders should fire right now
async function checkCurrentReminders(habits) {
    if (Notification.permission !== 'granted') return;
    
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = now.toISOString().split('T')[0];
    
    try {
        const { DB } = await import('./db.js');
        const completions = await DB.getAll(DB.STORES.COMPLETIONS);
        
        for (const habit of habits) {
            if (habit.reminderTime !== currentTime) continue;
            
            // Check if already completed today
            const completedToday = completions.some(c => 
                c.habitId === habit.id && c.date === today
            );
            
            if (!completedToday) {
                await sendHabitNotification(habit);
            }
        }
    } catch (e) {
        // Silent fail
    }
}

// Send notification for a specific habit
async function sendHabitNotification(habit) {
    console.log(`[Notifications] Sending notification for: ${habit.name}`);
    
    const title = 'HabitForge';
    const body = `Time for ${habit.name}! ${habit.icon}`;
    const tag = 'habit-' + habit.id + '-' + Date.now();
    
    try {
        // Try service worker notification first (works in background)
        if (swRegistration && swRegistration.active) {
            swRegistration.active.postMessage({
                type: 'SHOW_NOTIFICATION',
                title: title,
                body: body,
                icon: './icons/icon-192x192.png',
                badge: './icons/badge-72x72.png',
                tag: tag,
                data: { 
                    habitId: habit.id, 
                    habitIcon: habit.icon,
                    habitName: habit.name
                }
            });
            console.log('[Notifications] Sent to SW');
        } else {
            // Direct notification
            await showLocalNotification(title, body, habit.icon, tag);
        }
        
        // Reschedule for tomorrow
        setTimeout(() => {
            scheduleHabitReminders([habit]);
        }, 2000);
        
    } catch (e) {
        console.error('[Notifications] Send failed:', e);
    }
}

// Check and reschedule on visibility change
document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') {
        console.log('[Notifications] App visible, checking reminders...');
        
        try {
            const { DB } = await import('./db.js');
            const habits = await DB.getAll(DB.STORES.HABITS);
            const user = await DB.get(DB.STORES.USERS, 'current_user');
            
            if (user?.notificationsEnabled) {
                await scheduleHabitReminders(habits);
            }
        } catch (e) {
            console.log('[Notifications] Visibility check error:', e.message);
        }
    }
});

// Check notification permission status
function getNotificationStatus() {
    if (!('Notification' in window)) {
        return 'unsupported';
    }
    return Notification.permission;
}

export { 
    initNotifications, 
    requestNotificationPermission, 
    scheduleHabitReminders,
    showLocalNotification,
    getNotificationStatus
};
