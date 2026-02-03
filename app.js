import { DB } from './db.js';
import { Icons } from './icons.js';
import { initNotifications, requestNotificationPermission, scheduleHabitReminders, showLocalNotification, getNotificationStatus } from './notifications.js';

// ============================================
// STATE & CONSTANTS
// ============================================

let currentScreen = 'home';
let currentUser = null;
let habits = [];
let completions = [];
let categories = [];
let achievements = [];
let quoteState = null;
let selectedTimeRange = 'week';
let selectedCategory = 'All';

const HABIT_ICONS = ['🎯', '💪', '📚', '🧘', '🏃', '💧', '🍎', '✈️', '🎵', '💊', '✍️', '🌱', '🏋️', '🧠', '💤', '🚴', '🥗', '📝', '💻', '🎨', '🔥', '⭐', '❤️', '🌟'];

const HABIT_COLORS = ['#7c4dff', '#3b82f6', '#22c55e', '#ef4444', '#f97316', '#ec4899', '#06b6d4', '#eab308', '#a855f7', '#f472b6'];

const DEFAULT_CATEGORIES = [
    { name: 'Health', color: '#ef4444', isCustom: false },
    { name: 'Fitness', color: '#3b82f6', isCustom: false },
    { name: 'Mind', color: '#8b5cf6', isCustom: false },
    { name: 'Work', color: '#f59e0b', isCustom: false }
];

// Pre-built habits with progress tracking
const PREBUILT_HABITS = [
    { name: 'Drink Water', icon: '💧', category: 'Health', color: '#06b6d4', hasProgress: true, targetValue: 2000, unit: 'ml', description: 'Stay hydrated' },
    { name: 'Read Book', icon: '📚', category: 'Mind', color: '#8b5cf6', hasProgress: true, targetValue: 30, unit: 'pages', description: 'Read daily' },
    { name: 'Push-ups', icon: '💪', category: 'Fitness', color: '#ef4444', hasProgress: true, targetValue: 50, unit: 'reps', description: 'Upper body' },
    { name: 'Sit-ups', icon: '🏋️', category: 'Fitness', color: '#f97316', hasProgress: true, targetValue: 50, unit: 'reps', description: 'Core strength' },
    { name: 'Walking', icon: '🚶', category: 'Fitness', color: '#22c55e', hasProgress: true, targetValue: 10000, unit: 'steps', description: 'Daily steps' },
    { name: 'Exercise', icon: '🏃', category: 'Fitness', color: '#3b82f6', hasProgress: true, targetValue: 30, unit: 'min', description: 'Stay active' },
    { name: 'Meditation', icon: '🧘', category: 'Mind', color: '#a855f7', hasProgress: true, targetValue: 15, unit: 'min', description: 'Inner peace' },
    { name: 'Study', icon: '📖', category: 'Work', color: '#f59e0b', hasProgress: true, targetValue: 60, unit: 'min', description: 'Learn daily' },
    { name: 'Sleep', icon: '💤', category: 'Health', color: '#6366f1', hasProgress: true, targetValue: 8, unit: 'hours', description: 'Quality rest' }
];

const LEVEL_TIERS = [
    { level: 1, title: 'Habit Novice', xpRequired: 100 },
    { level: 2, title: 'Habit Builder', xpRequired: 300 },
    { level: 3, title: 'Habit Architect', xpRequired: 600 },
    { level: 4, title: 'Habit Master', xpRequired: 1000 },
    { level: 5, title: 'Habit Legend', xpRequired: 1500 },
    { level: 6, title: 'Habit Elite', xpRequired: 2500 },
    { level: 7, title: 'Habit Champion', xpRequired: 4000 },
    { level: 8, title: 'Habit Titan', xpRequired: 6000 },
    { level: 9, title: 'Habit Immortal', xpRequired: 9000 },
    { level: 10, title: 'Habit God', xpRequired: 15000 }
];

const ACHIEVEMENT_DEFINITIONS = [
    { id: 'first_step', name: 'First Step', icon: '🚀', condition: 'create_first_habit' },
    { id: 'builder', name: 'Builder', icon: '🏗️', condition: 'create_5_habits' },
    { id: 'architect', name: 'Architect', icon: '🏛️', condition: 'create_10_habits' },
    { id: 'just_do_it', name: 'Just Do It', icon: '✅', condition: 'first_completion' },
    { id: 'getting_going', name: 'Getting Going', icon: '🎯', condition: '3_day_streak' },
    { id: 'half_century', name: 'Half Century', icon: '🎖️', condition: '50_completions' },
    { id: 'century_club', name: 'Century Club', icon: '💯', condition: '100_completions' },
    { id: 'legendary', name: 'Legendary', icon: '🏆', condition: '30_day_streak' },
    { id: 'week_warrior', name: 'Week Warrior', icon: '⚔️', condition: '7_day_streak' },
    { id: 'consistent', name: 'Consistent', icon: '📈', condition: '14_day_streak' },
    { id: 'dedicated', name: 'Dedicated', icon: '💎', condition: '21_day_streak' },
    { id: 'early_bird', name: 'Early Bird', icon: '🐦', condition: 'complete_before_9am' },
    { id: 'night_owl', name: 'Night Owl', icon: '🦉', condition: 'complete_after_9pm' },
    { id: 'collector', name: 'Collector', icon: '🎁', condition: 'create_15_habits' },
    { id: 'master_collector', name: 'Master Collector', icon: '👑', condition: 'create_20_habits' },
    { id: 'xp_hunter', name: 'XP Hunter', icon: '⭐', condition: '500_xp' },
    { id: 'xp_master', name: 'XP Master', icon: '🌟', condition: '1000_xp' },
    { id: 'xp_legend', name: 'XP Legend', icon: '✨', condition: '2500_xp' },
    { id: 'perfectionist', name: 'Perfectionist', icon: '💯', condition: 'complete_all_daily' },
    { id: 'comeback', name: 'Comeback Kid', icon: '💪', condition: 'break_then_continue' },
    { id: 'variety', name: 'Variety', icon: '🌈', condition: '4_categories' },
    { id: 'focused', name: 'Focused', icon: '🔍', condition: 'one_category_5_habits' },
    { id: 'weekend_warrior', name: 'Weekend Warrior', icon: '🎉', condition: 'complete_weekend' },
    { id: 'monthly_master', name: 'Monthly Master', icon: '📅', condition: '30_completions_month' },
    { id: 'quarterly_quest', name: 'Quarterly Quest', icon: '🗓️', condition: '90_day_user' },
    { id: 'half_year_hero', name: 'Half Year Hero', icon: '🦸', condition: '180_day_user' },
    { id: 'annual_achiever', name: 'Annual Achiever', icon: '🏅', condition: '365_day_user' },
    { id: 'level_5', name: 'Level 5', icon: '5️⃣', condition: 'reach_level_5' },
    { id: 'level_10', name: 'Level 10', icon: '🔟', condition: 'reach_level_10' },
    { id: 'theme_explorer', name: 'Theme Explorer', icon: '🎨', condition: 'change_theme' }
];

const QUOTES = [
    { text: "We are what we repeatedly do. Excellence is not an act, but a habit.", author: "Aristotle" },
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
    { text: "Motivation is what gets you started. Habit is what keeps you going.", author: "Jim Ryun" },
    { text: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear" },
    { text: "Small daily improvements are the key to staggering long-term results.", author: "Unknown" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "It's not about how much you do. It's about how consistently you do it.", author: "Unknown" },
    { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
    { text: "Every expert was once a beginner.", author: "Helen Hayes" },
    { text: "The journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { text: "Progress, not perfection.", author: "Unknown" },
    { text: "Your future self is counting on you.", author: "Unknown" },
    { text: "One day or day one. You decide.", author: "Paulo Coelho" },
    { text: "Habits are the architecture of life.", author: "George Will" },
    { text: "You are one habit away from changing your life.", author: "Unknown" },
    { text: "Consistency beats intensity.", author: "Unknown" },
    { text: "The best time to start was yesterday. The next best time is now.", author: "Unknown" },
    { text: "Small steps lead to big changes.", author: "Unknown" },
    { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
    { text: "Excellence is not a destination but a continuous journey.", author: "Unknown" },
    { text: "The mind is everything. What you think you become.", author: "Buddha" },
    { text: "Take care of your body. It's the only place you have to live.", author: "Jim Rohn" },
    { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
    { text: "Well begun is half done.", author: "Aristotle" },
    { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" },
    { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins" },
    { text: "Your habits determine your future.", author: "Unknown" },
    { text: "Stay hungry, stay foolish.", author: "Steve Jobs" },
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
    { text: "The difference between ordinary and extraordinary is that little extra.", author: "Jimmy Johnson" },
    { text: "Dream big, start small, act now.", author: "Robin Sharma" },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "What you get by achieving your goals is not as important as what you become.", author: "Zig Ziglar" }
];

const AVATAR_STYLES = ['lorelei', 'adventurer', 'avataaars', 'bottts', 'micah', 'notionists', 'open-peeps', 'personas'];

// ============================================
// UTILITY FUNCTIONS
// ============================================

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getToday() {
    return new Date().toISOString().split('T')[0];
}

function formatDate(date = new Date()) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
}

function getGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 18) return 'Good Afternoon';
    if (hour >= 18 && hour < 23) return 'Good Evening';
    return 'Good Night';
}

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function showToast(message, duration = 3000) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) toast.remove();
    }, duration);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// DATA FUNCTIONS
// ============================================

async function loadAllData() {
    try {
        currentUser = await DB.get(DB.STORES.USERS, 'current_user');
        habits = await DB.getAll(DB.STORES.HABITS);
        completions = await DB.getAll(DB.STORES.COMPLETIONS);
        categories = await DB.getAll(DB.STORES.CATEGORIES);
        achievements = await DB.getAll(DB.STORES.ACHIEVEMENTS);
        quoteState = await DB.get(DB.STORES.QUOTES, 'quote_state');
    } catch (e) {
        console.error('Error loading data:', e);
        habits = [];
        completions = [];
        categories = [];
        achievements = [];
    }
}

async function initializeApp() {
    console.log('[App] Initializing...');
    
    await loadAllData();
    
    // Check if first launch
    if (!currentUser) {
        console.log('[App] First launch, showing onboarding');
        renderOnboarding();
        return;
    }
    
    console.log('[App] User found:', currentUser.name);
    
    // Apply saved theme
    if (currentUser.currentTheme) {
        document.documentElement.dataset.theme = currentUser.currentTheme;
    }
    
    // Initialize quote state if needed
    if (!quoteState || !quoteState.queue || quoteState.queue.length === 0) {
        quoteState = {
            queue: shuffleArray(QUOTES),
            currentIndex: 0,
            lastShownAt: new Date().toISOString()
        };
        await DB.set(DB.STORES.QUOTES, 'quote_state', quoteState);
    }
    
    // Initialize notifications system
    await initNotifications();
    
    // Schedule reminders if enabled
    if (currentUser.notificationsEnabled && habits.length > 0) {
        await scheduleHabitReminders(habits);
    }
    
    // Check URL params for actions
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('action') === 'add') {
        currentScreen = 'habits';
        renderApp();
        setTimeout(() => openAddHabit(), 100);
        return;
    }
    if (urlParams.get('screen')) {
        currentScreen = urlParams.get('screen');
    }
    
    renderApp();
}

async function seedDefaultData(userName = 'User', avatarStyle = 'lorelei', avatarId = 'lorelei-1') {
    console.log('[App] Seeding default data for:', userName);
    
    // Create user
    currentUser = {
        name: userName,
        avatarStyle: avatarStyle,
        avatarId: avatarId,
        createdAt: new Date().toISOString(),
        notificationsEnabled: false,
        fcmToken: null,
        currentTheme: 'cyber-dark',
        bestStreak: 0
    };
    await DB.set(DB.STORES.USERS, 'current_user', currentUser);
    
    // Seed categories
    for (const cat of DEFAULT_CATEGORIES) {
        await DB.set(DB.STORES.CATEGORIES, cat.name, cat);
    }
    categories = await DB.getAll(DB.STORES.CATEGORIES);
    
    // Seed achievements
    for (const ach of ACHIEVEMENT_DEFINITIONS) {
        await DB.set(DB.STORES.ACHIEVEMENTS, ach.id, { ...ach, unlockedAt: null });
    }
    achievements = await DB.getAll(DB.STORES.ACHIEVEMENTS);
    
    // Initialize quotes
    quoteState = {
        queue: shuffleArray(QUOTES),
        currentIndex: 0,
        lastShownAt: new Date().toISOString()
    };
    await DB.set(DB.STORES.QUOTES, 'quote_state', quoteState);
}

// ============================================
// XP & LEVEL FUNCTIONS
// ============================================

async function getTotalXP() {
    try {
        const ledger = await DB.getAll(DB.STORES.XP_LEDGER);
        return ledger.reduce((sum, entry) => sum + (entry.xpAwarded || 0), 0);
    } catch (e) {
        return 0;
    }
}

async function getTodayXP() {
    try {
        const today = getToday();
        const ledger = await DB.getAll(DB.STORES.XP_LEDGER);
        return ledger.filter(e => e.date === today).reduce((sum, entry) => sum + (entry.xpAwarded || 0), 0);
    } catch (e) {
        return 0;
    }
}

function getLevelInfo(totalXP) {
    let currentLevel = LEVEL_TIERS[0];
    let nextLevel = LEVEL_TIERS[1] || LEVEL_TIERS[0];
    
    for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
        if (totalXP >= LEVEL_TIERS[i].xpRequired) {
            currentLevel = LEVEL_TIERS[i];
            nextLevel = LEVEL_TIERS[i + 1] || LEVEL_TIERS[i];
            break;
        }
    }
    
    const prevXP = currentLevel.level > 1 ? LEVEL_TIERS[currentLevel.level - 2].xpRequired : 0;
    const xpInLevel = totalXP - prevXP;
    const xpForLevel = currentLevel.xpRequired - prevXP;
    const progress = xpForLevel > 0 ? Math.min(100, (xpInLevel / xpForLevel) * 100) : 0;
    
    return {
        level: currentLevel.level,
        title: currentLevel.title,
        currentXP: totalXP,
        xpForNextLevel: nextLevel.xpRequired,
        progress
    };
}

async function awardXP(habitId, amount, reason) {
    try {
        await DB.add(DB.STORES.XP_LEDGER, {
            habitId,
            date: getToday(),
            xpAwarded: amount,
            reason,
            awardedAt: new Date().toISOString()
        });
    } catch (e) {
        console.error('Error awarding XP:', e);
    }
}

// ============================================
// STREAK FUNCTIONS
// ============================================

function getHabitStreak(habitId) {
    const habitCompletions = completions
        .filter(c => c.habitId === habitId)
        .map(c => c.date)
        .sort()
        .reverse();
    
    if (habitCompletions.length === 0) return 0;
    
    let streak = 0;
    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    
    const today = getToday();
    if (habitCompletions[0] !== today) {
        const yesterday = new Date(checkDate);
        yesterday.setDate(yesterday.getDate() - 1);
        if (habitCompletions[0] !== yesterday.toISOString().split('T')[0]) {
            return 0;
        }
        checkDate = yesterday;
    }
    
    for (const date of habitCompletions) {
        const dateStr = checkDate.toISOString().split('T')[0];
        if (date === dateStr) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else if (date < dateStr) {
            break;
        }
    }
    
    return streak;
}

function getGlobalStreak() {
    const allDates = [...new Set(completions.map(c => c.date))].sort().reverse();
    if (allDates.length === 0) return 0;
    
    let streak = 0;
    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);
    
    const today = getToday();
    if (allDates[0] !== today) {
        const yesterday = new Date(checkDate);
        yesterday.setDate(yesterday.getDate() - 1);
        if (allDates[0] !== yesterday.toISOString().split('T')[0]) {
            return 0;
        }
        checkDate = yesterday;
    }
    
    for (const date of allDates) {
        const dateStr = checkDate.toISOString().split('T')[0];
        if (date === dateStr) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else if (date < dateStr) {
            break;
        }
    }
    
    return streak;
}

async function getBestStreak() {
    try {
        const user = await DB.get(DB.STORES.USERS, 'current_user');
        return user?.bestStreak || 0;
    } catch (e) {
        return 0;
    }
}

async function updateBestStreak() {
    const currentStreak = getGlobalStreak();
    if (currentStreak > (currentUser?.bestStreak || 0)) {
        currentUser.bestStreak = currentStreak;
        await DB.set(DB.STORES.USERS, 'current_user', currentUser);
    }
}

// ============================================
// ACHIEVEMENT FUNCTIONS
// ============================================

async function checkAchievements() {
    if (!achievements || achievements.length === 0) return;
    
    const totalXP = await getTotalXP();
    const levelInfo = getLevelInfo(totalXP);
    const totalCompletions = completions.length;
    const habitCount = habits.length;
    const maxStreak = habits.length > 0 ? Math.max(...habits.map(h => getHabitStreak(h.id)), 0) : 0;
    const now = new Date();
    const hour = now.getHours();
    
    const unlocks = [];
    
    for (const ach of achievements) {
        if (ach.unlockedAt) continue;
        
        let shouldUnlock = false;
        
        switch (ach.condition) {
            case 'create_first_habit':
                shouldUnlock = habitCount >= 1;
                break;
            case 'create_5_habits':
                shouldUnlock = habitCount >= 5;
                break;
            case 'create_10_habits':
                shouldUnlock = habitCount >= 10;
                break;
            case 'create_15_habits':
                shouldUnlock = habitCount >= 15;
                break;
            case 'create_20_habits':
                shouldUnlock = habitCount >= 20;
                break;
            case 'first_completion':
                shouldUnlock = totalCompletions >= 1;
                break;
            case '3_day_streak':
                shouldUnlock = maxStreak >= 3;
                break;
            case '7_day_streak':
                shouldUnlock = maxStreak >= 7;
                break;
            case '14_day_streak':
                shouldUnlock = maxStreak >= 14;
                break;
            case '21_day_streak':
                shouldUnlock = maxStreak >= 21;
                break;
            case '30_day_streak':
                shouldUnlock = maxStreak >= 30;
                break;
            case '50_completions':
                shouldUnlock = totalCompletions >= 50;
                break;
            case '100_completions':
                shouldUnlock = totalCompletions >= 100;
                break;
            case '500_xp':
                shouldUnlock = totalXP >= 500;
                break;
            case '1000_xp':
                shouldUnlock = totalXP >= 1000;
                break;
            case '2500_xp':
                shouldUnlock = totalXP >= 2500;
                break;
            case 'reach_level_5':
                shouldUnlock = levelInfo.level >= 5;
                break;
            case 'reach_level_10':
                shouldUnlock = levelInfo.level >= 10;
                break;
            case '4_categories':
                const usedCats = new Set(habits.map(h => h.category));
                shouldUnlock = usedCats.size >= 4;
                break;
            case 'complete_before_9am':
                if (hour < 9 && totalCompletions > 0) {
                    const todayCompletions = completions.filter(c => c.date === getToday());
                    shouldUnlock = todayCompletions.length > 0;
                }
                break;
            case 'complete_after_9pm':
                if (hour >= 21 && totalCompletions > 0) {
                    const todayCompletions = completions.filter(c => c.date === getToday());
                    shouldUnlock = todayCompletions.length > 0;
                }
                break;
        }
        
        if (shouldUnlock) {
            ach.unlockedAt = new Date().toISOString();
            await DB.set(DB.STORES.ACHIEVEMENTS, ach.id, ach);
            unlocks.push(ach);
        }
    }
    
    achievements = await DB.getAll(DB.STORES.ACHIEVEMENTS);
    
    for (const ach of unlocks) {
        setTimeout(() => {
            showToast(`🎉 Achievement Unlocked: ${ach.name}!`);
        }, 500);
    }
}

// ============================================
// HABIT FUNCTIONS
// ============================================

async function toggleHabitCompletion(habitId, progressValue = null) {
    const today = getToday();
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    
    const existingIndex = completions.findIndex(c => c.habitId === habitId && c.date === today);
    const existing = existingIndex >= 0 ? completions[existingIndex] : null;
    
    // For progress-based habits with a specific value
    if (habit.hasProgress && progressValue !== null) {
        if (existing) {
            // Update existing completion
            existing.progressValue = progressValue;
            existing.completedAt = new Date().toISOString();
            await DB.set(DB.STORES.COMPLETIONS, [habitId, today], existing);
        } else {
            // Create new completion
            const completion = {
                habitId,
                date: today,
                completedAt: new Date().toISOString(),
                progressValue: progressValue
            };
            completions.push(completion);
            await DB.set(DB.STORES.COMPLETIONS, [habitId, today], completion);
            
            // Award XP
            await awardXP(habitId, 10, 'completion');
            
            // Check for streak bonus
            const streak = getHabitStreak(habitId);
            if (streak > 0 && streak % 7 === 0) {
                await awardXP(habitId, 25, 'streak_bonus');
                showToast(`🔥 ${streak}-day streak! +25 bonus XP!`);
            }
            
            await updateBestStreak();
        }
        
        completions = await DB.getAll(DB.STORES.COMPLETIONS);
        await checkAchievements();
        renderApp();
        return;
    }
    
    // Toggle completion for non-progress habits
    if (existing) {
        // Remove completion
        completions.splice(existingIndex, 1);
        await DB.delete(DB.STORES.COMPLETIONS, [habitId, today]);
    } else {
        // Add completion
        const completion = {
            habitId,
            date: today,
            completedAt: new Date().toISOString(),
            progressValue: habit.hasProgress ? habit.targetValue : null
        };
        completions.push(completion);
        await DB.set(DB.STORES.COMPLETIONS, [habitId, today], completion);
        
        // Award XP
        await awardXP(habitId, 10, 'completion');
        
        // Check for streak bonus
        const streak = getHabitStreak(habitId);
        if (streak > 0 && streak % 7 === 0) {
            await awardXP(habitId, 25, 'streak_bonus');
            showToast(`🔥 ${streak}-day streak! +25 bonus XP!`);
        }
        
        await updateBestStreak();
    }
    
    await checkAchievements();
    renderApp();
}

async function saveHabit(habitData) {
    const habit = {
        id: habitData.id || generateId(),
        name: habitData.name,
        icon: habitData.icon,
        color: habitData.color,
        category: habitData.category,
        notes: habitData.notes || null,
        reminderTime: habitData.reminderTime || null,
        startDate: habitData.startDate || getToday(),
        createdAt: habitData.createdAt || new Date().toISOString(),
        hasProgress: habitData.hasProgress || false,
        targetValue: habitData.targetValue || null,
        unit: habitData.unit || null
    };
    
    await DB.set(DB.STORES.HABITS, habit.id, habit);
    habits = await DB.getAll(DB.STORES.HABITS);
    
    await checkAchievements();
    
    // Reschedule notifications if enabled
    if (currentUser?.notificationsEnabled) {
        await scheduleHabitReminders(habits);
    }
    
    showToast(habitData.id ? 'Habit updated!' : 'Habit created!');
    closeModal();
    renderApp();
}

async function deleteHabit(habitId) {
    await DB.delete(DB.STORES.HABITS, habitId);
    habits = habits.filter(h => h.id !== habitId);
    
    // Delete related completions
    const relatedCompletions = completions.filter(c => c.habitId === habitId);
    for (const comp of relatedCompletions) {
        await DB.delete(DB.STORES.COMPLETIONS, [comp.habitId, comp.date]);
    }
    completions = completions.filter(c => c.habitId !== habitId);
    
    showToast('Habit deleted');
    closeModal();
    renderApp();
}

// ============================================
// QUOTE FUNCTIONS
// ============================================

async function getCurrentQuote() {
    if (!quoteState || !quoteState.queue || quoteState.queue.length === 0) {
        quoteState = {
            queue: shuffleArray(QUOTES),
            currentIndex: 0,
            lastShownAt: new Date().toISOString()
        };
        await DB.set(DB.STORES.QUOTES, 'quote_state', quoteState);
    }
    return quoteState.queue[quoteState.currentIndex % quoteState.queue.length];
}

async function nextQuote() {
    if (!quoteState) {
        quoteState = {
            queue: shuffleArray(QUOTES),
            currentIndex: 0,
            lastShownAt: new Date().toISOString()
        };
    }
    
    quoteState.currentIndex++;
    if (quoteState.currentIndex >= quoteState.queue.length) {
        quoteState.queue = shuffleArray(QUOTES);
        quoteState.currentIndex = 0;
    }
    quoteState.lastShownAt = new Date().toISOString();
    await DB.set(DB.STORES.QUOTES, 'quote_state', quoteState);
    renderApp();
}

// ============================================
// CATEGORY FUNCTIONS
// ============================================

async function addCategory(name, color) {
    const category = {
        name,
        color,
        isCustom: true,
        createdAt: new Date().toISOString()
    };
    await DB.set(DB.STORES.CATEGORIES, name, category);
    categories = await DB.getAll(DB.STORES.CATEGORIES);
}

// ============================================
// EXPORT/IMPORT FUNCTIONS
// ============================================

async function exportData() {
    try {
        const data = {
            users: currentUser,
            habits: await DB.getAll(DB.STORES.HABITS),
            completions: await DB.getAll(DB.STORES.COMPLETIONS),
            categories: await DB.getAll(DB.STORES.CATEGORIES),
            achievements: await DB.getAll(DB.STORES.ACHIEVEMENTS),
            quotes: quoteState,
            xp_ledger: await DB.getAll(DB.STORES.XP_LEDGER),
            exportedAt: new Date().toISOString(),
            version: '3.1.0'
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `habitforge_backup_${getToday()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        showToast('Data exported successfully!');
    } catch (e) {
        showToast('Export failed: ' + e.message);
    }
}

async function importData(file) {
    try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        if (!data.habits || !data.users) {
            throw new Error('Invalid backup file');
        }
        
        await DB.clearAll();
        
        if (data.users) {
            await DB.set(DB.STORES.USERS, 'current_user', data.users);
        }
        
        for (const habit of data.habits || []) {
            await DB.set(DB.STORES.HABITS, habit.id, habit);
        }
        
        for (const completion of data.completions || []) {
            await DB.set(DB.STORES.COMPLETIONS, [completion.habitId, completion.date], completion);
        }
        
        for (const category of data.categories || []) {
            await DB.set(DB.STORES.CATEGORIES, category.name, category);
        }
        
        for (const achievement of data.achievements || []) {
            await DB.set(DB.STORES.ACHIEVEMENTS, achievement.id, achievement);
        }
        
        if (data.quotes) {
            await DB.set(DB.STORES.QUOTES, 'quote_state', data.quotes);
        }
        
        for (const xp of data.xp_ledger || []) {
            await DB.add(DB.STORES.XP_LEDGER, xp);
        }
        
        showToast('Data imported successfully!');
        await loadAllData();
        renderApp();
    } catch (e) {
        showToast('Import failed: ' + e.message);
        console.error(e);
    }
}

async function resetAllData() {
    if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
        try {
            await DB.clearAll();
            currentUser = null;
            habits = [];
            completions = [];
            categories = [];
            achievements = [];
            quoteState = null;
            renderOnboarding();
        } catch (e) {
            showToast('Reset failed: ' + e.message);
        }
    }
}

// ============================================
// AVATAR FUNCTIONS
// ============================================

function getAvatarUrl(style, seed) {
    return `https://api.dicebear.com/7.x/${style}/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
}

function generateAvatarSeeds(style, count = 15) {
    const seeds = [];
    for (let i = 1; i <= count; i++) {
        seeds.push(`${style}-${i}`);
    }
    return seeds;
}

// ============================================
// RENDER FUNCTIONS
// ============================================

function render(html) {
    document.getElementById('app-root').innerHTML = html;
}

function closeModal() {
    const modal = document.querySelector('.modal');
    if (modal) modal.remove();
}

function renderNavBar() {
    return `
        <nav class="nav-bar">
            <button class="nav-tab ${currentScreen === 'home' ? 'nav-tab--active' : ''}" onclick="navigate('home')">
                ${Icons.house}
                <span>Home</span>
            </button>
            <button class="nav-tab ${currentScreen === 'habits' ? 'nav-tab--active' : ''}" onclick="navigate('habits')">
                ${Icons.checkSquare}
                <span>Habits</span>
            </button>
            <button class="fab" onclick="openAddHabit()">
                ${Icons.plus}
            </button>
            <button class="nav-tab ${currentScreen === 'stats' ? 'nav-tab--active' : ''}" onclick="navigate('stats')">
                ${Icons.barChart}
                <span>Stats</span>
            </button>
            <button class="nav-tab ${currentScreen === 'profile' ? 'nav-tab--active' : ''}" onclick="navigate('profile')">
                ${Icons.person}
                <span>Profile</span>
            </button>
        </nav>
    `;
}

async function renderHome() {
    const quote = await getCurrentQuote();
    const today = getToday();
    const todayCompletions = completions.filter(c => c.date === today);
    const todayHabits = habits.filter(h => h.startDate <= today);
    const completed = todayCompletions.length;
    const remaining = Math.max(0, todayHabits.length - completed);
    const percentage = todayHabits.length > 0 ? Math.round((completed / todayHabits.length) * 100) : 0;
    const todayXP = await getTodayXP();
    const totalXP = await getTotalXP();
    const levelInfo = getLevelInfo(totalXP);
    const streak = getGlobalStreak();
    const circumference = 2 * Math.PI * 40;
    const offset = circumference - (percentage / 100) * circumference;
    
    const greeting = currentUser?.name ? `${getGreeting()}, ${escapeHtml(currentUser.name)}` : getGreeting();
    
    return `
        <div class="screen screen--home">
            <div class="top-bar">
                <div class="greeting-section">
                    <h1>${greeting}</h1>
                    <p class="date">${formatDate()}</p>
                </div>
                <div class="top-icons">
                    <button class="icon-btn" onclick="openNotificationSettings()">
                        ${Icons.bell}
                    </button>
                    <button class="icon-btn streak-btn">
                        🔥 ${streak}
                    </button>
                </div>
            </div>
            
            <div class="card card--quote">
                <span class="quote-mark">"</span>
                <button class="refresh-btn" onclick="refreshQuote()">
                    ${Icons.refresh}
                </button>
                <p class="quote-text">${escapeHtml(quote?.text || 'Loading...')}</p>
                <p class="quote-author">— ${escapeHtml(quote?.author || '')}</p>
            </div>
            
            <div class="card card--progress" style="flex-wrap: wrap;">
                <div class="header-row">
                    <h3>Today's Progress</h3>
                    <span class="date-text">${formatDate()}</span>
                </div>
                <div style="display: flex; gap: 20px; width: 100%; align-items: center;">
                    <div class="progress-ring">
                        <svg width="90" height="90">
                            <circle class="progress-ring__bg" cx="45" cy="45" r="40"/>
                            <circle class="progress-ring__fill" cx="45" cy="45" r="40"
                                stroke-dasharray="${circumference}"
                                stroke-dashoffset="${offset}"/>
                        </svg>
                        <div class="progress-ring__text">
                            <span class="progress-ring__percent">${percentage}%</span>
                            <span class="progress-ring__label">COMPLETE</span>
                        </div>
                    </div>
                    <div class="stats-column">
                        <div class="stat-row">
                            <div class="stat-icon stat-icon--green">${Icons.check}</div>
                            <div class="stat-info">
                                <span class="stat-value">${completed}</span>
                                <span class="stat-label">Completed</span>
                            </div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-icon stat-icon--blue">${Icons.clock}</div>
                            <div class="stat-info">
                                <span class="stat-value">${remaining}</span>
                                <span class="stat-label">Remaining</span>
                            </div>
                        </div>
                        <div class="stat-row">
                            <div class="stat-icon stat-icon--gold">${Icons.star}</div>
                            <div class="stat-info">
                                <span class="stat-value">${todayXP}</span>
                                <span class="stat-label">XP Today</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card card--level">
                <div class="level-circle">
                    <span class="level-number">${levelInfo.level}</span>
                </div>
                <div class="level-info">
                    <div class="level-title">${levelInfo.title}</div>
                    <div class="xp-bar">
                        <div class="xp-bar__fill" style="width: ${levelInfo.progress}%"></div>
                    </div>
                    <span class="xp-text">${totalXP} / ${levelInfo.xpForNextLevel} XP</span>
                </div>
            </div>
            
            <div class="section-header">
                <h3 class="section-title">Today's Habits</h3>
                <span class="section-badge">${todayHabits.length}</span>
            </div>
            
            ${todayHabits.length === 0 ? `
                <div class="empty-state">
                    <div class="empty-state__icon">📋</div>
                    <p class="empty-state__text">No habits yet. Tap + to add one!</p>
                </div>
            ` : todayHabits.map(habit => renderHabitCard(habit, todayCompletions)).join('')}
        </div>
    `;
}

function renderHabitCard(habit, todayCompletions) {
    const completion = todayCompletions.find(c => c.habitId === habit.id);
    const isCompleted = !!completion;
    const habitStreak = getHabitStreak(habit.id);
    const progressValue = completion?.progressValue || 0;
    const progressPercent = habit.hasProgress && habit.targetValue ? Math.min(100, (progressValue / habit.targetValue) * 100) : 0;
    
    return `
        <div class="habit-item ${isCompleted ? 'habit-item--completed' : ''}" style="--habit-color: ${habit.color}" onclick="openEditHabit('${habit.id}')">
            <button class="habit-check ${isCompleted ? 'habit-check--completed' : ''}" onclick="event.stopPropagation(); ${habit.hasProgress ? `openProgressModal('${habit.id}')` : `toggleHabit('${habit.id}')`}">
                ${isCompleted ? Icons.checkFilled : ''}
            </button>
            <div class="habit-icon">${habit.icon}</div>
            <div class="habit-info">
                <div class="habit-name">${escapeHtml(habit.name)}</div>
                ${habit.hasProgress ? `
                    <div class="habit-progress">
                        <div class="habit-progress__bar">
                            <div class="habit-progress__fill" style="width: ${progressPercent}%"></div>
                        </div>
                        <span class="habit-progress__text">${progressValue}/${habit.targetValue} ${habit.unit || ''}</span>
                    </div>
                ` : `
                    <div class="habit-streak">🔥 ${habitStreak} day streak</div>
                `}
            </div>
        </div>
    `;
}

function renderHabits() {
    const today = getToday();
    const todayCompletions = completions.filter(c => c.date === today);
    const allCategories = ['All', ...categories.map(c => c.name)];
    
    const filteredHabits = selectedCategory === 'All' 
        ? habits 
        : habits.filter(h => h.category === selectedCategory);
    
    return `
        <div class="screen screen--habits">
            <div class="flex-between mb-16">
                <h1>My Habits</h1>
                <button class="btn btn--small btn--new" onclick="openAddHabit()">+ New</button>
            </div>
            
            <div class="pills-row" id="category-pills">
                ${allCategories.map(cat => `
                    <button class="pill ${cat === selectedCategory ? 'pill--active' : ''}" onclick="filterCategory('${cat}')">${cat}</button>
                `).join('')}
            </div>
            
            <div id="habits-list">
                ${filteredHabits.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-state__icon">📋</div>
                        <p class="empty-state__text">${habits.length === 0 ? 'No habits yet. Tap + to add one!' : 'No habits in this category.'}</p>
                    </div>
                ` : filteredHabits.map(habit => {
                    const completion = todayCompletions.find(c => c.habitId === habit.id);
                    const isCompleted = !!completion;
                    const habitStreak = getHabitStreak(habit.id);
                    const progressValue = completion?.progressValue || 0;
                    const progressPercent = habit.hasProgress && habit.targetValue ? Math.min(100, (progressValue / habit.targetValue) * 100) : 0;
                    
                    return `
                        <div class="habit-item ${isCompleted ? 'habit-item--completed' : ''}" data-category="${habit.category}" style="--habit-color: ${habit.color}" onclick="openEditHabit('${habit.id}')">
                            <button class="habit-check ${isCompleted ? 'habit-check--completed' : ''}" onclick="event.stopPropagation(); ${habit.hasProgress ? `openProgressModal('${habit.id}')` : `toggleHabit('${habit.id}')`}">
                                ${isCompleted ? Icons.checkFilled : ''}
                            </button>
                            <div class="habit-icon">${habit.icon}</div>
                            <div class="habit-info">
                                <div class="habit-name">${escapeHtml(habit.name)}</div>
                                ${habit.hasProgress ? `
                                    <div class="habit-progress">
                                        <div class="habit-progress__bar">
                                            <div class="habit-progress__fill" style="width: ${progressPercent}%"></div>
                                        </div>
                                        <span class="habit-progress__text">${progressValue}/${habit.targetValue} ${habit.unit || ''}</span>
                                    </div>
                                ` : `
                                    <div class="habit-streak">🔥 ${habitStreak} day streak</div>
                                `}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

async function renderStats() {
    const totalXP = await getTotalXP();
    const streak = getGlobalStreak();
    const bestStreak = await getBestStreak();
    const totalCompletions = completions.length;
    const totalPossible = Math.max(1, habits.length * 30);
    const completionRate = Math.round((totalCompletions / totalPossible) * 100);
    
    const heatmapData = generateHeatmapData();
    const weeklyData = generateWeeklyData();
    
    return `
        <div class="screen screen--stats">
            <div class="flex-between mb-16">
                <h1>Statistics</h1>
            </div>
            
            <div class="time-pills">
                <button class="pill ${selectedTimeRange === 'day' ? 'pill--active' : ''}" onclick="setTimeRange('day')">Day</button>
                <button class="pill ${selectedTimeRange === 'week' ? 'pill--active' : ''}" onclick="setTimeRange('week')">Week</button>
                <button class="pill ${selectedTimeRange === 'month' ? 'pill--active' : ''}" onclick="setTimeRange('month')">Month</button>
                <button class="pill ${selectedTimeRange === '3m' ? 'pill--active' : ''}" onclick="setTimeRange('3m')">3M</button>
                <button class="pill ${selectedTimeRange === '6m' ? 'pill--active' : ''}" onclick="setTimeRange('6m')">6M</button>
                <button class="pill ${selectedTimeRange === 'year' ? 'pill--active' : ''}" onclick="setTimeRange('year')">Year</button>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-card__icon stat-icon--orange">${Icons.fire}</div>
                    <div class="stat-card__value">${streak}</div>
                    <div class="stat-card__label">Current Streak</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card__icon stat-icon--gold">${Icons.trophy}</div>
                    <div class="stat-card__value">${bestStreak}</div>
                    <div class="stat-card__label">Best Streak</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card__icon stat-icon--green">${Icons.barChart}</div>
                    <div class="stat-card__value">${completionRate}%</div>
                    <div class="stat-card__label">Completion</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card__icon stat-icon--purple">${Icons.star}</div>
                    <div class="stat-card__value">${totalXP}</div>
                    <div class="stat-card__label">Total XP</div>
                </div>
            </div>
            
            <div class="heatmap">
                <h3 class="mb-16">Activity Heatmap</h3>
                <div class="heatmap__months">
                    ${heatmapData.months.map(m => `<span class="heatmap__month">${m}</span>`).join('')}
                </div>
                <div class="heatmap__grid">
                    ${heatmapData.weeks.map(week => `
                        <div class="heatmap__week">
                            ${week.map(day => `
                                <div class="heatmap__cell heatmap__cell--level-${day.level}" title="${day.date}: ${day.count} completions"></div>
                            `).join('')}
                        </div>
                    `).join('')}
                </div>
                <div class="heatmap__legend">
                    <span>Less</span>
                    <div class="heatmap__legend-squares">
                        <div class="heatmap__legend-square" style="background: var(--bg-card-alt)"></div>
                        <div class="heatmap__legend-square heatmap__cell--level-1"></div>
                        <div class="heatmap__legend-square heatmap__cell--level-2"></div>
                        <div class="heatmap__legend-square heatmap__cell--level-3"></div>
                        <div class="heatmap__legend-square heatmap__cell--level-4"></div>
                    </div>
                    <span>More</span>
                </div>
            </div>
            
            <div class="bar-chart">
                <h3 class="bar-chart__header">Weekly Overview</h3>
                <div class="bar-chart__bars">
                    ${weeklyData.map(day => `
                        <div class="bar-chart__bar-container">
                            <div class="bar-chart__bar" style="height: ${day.height}%"></div>
                            <span class="bar-chart__label">${day.label}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

function generateHeatmapData() {
    const months = [];
    const weeks = [];
    const today = new Date();
    
    for (let w = 19; w >= 0; w--) {
        const week = [];
        for (let d = 0; d < 7; d++) {
            const date = new Date(today);
            date.setDate(date.getDate() - (w * 7 + (6 - d)));
            const dateStr = date.toISOString().split('T')[0];
            const count = completions.filter(c => c.date === dateStr).length;
            let level = 0;
            if (count >= 4) level = 4;
            else if (count >= 3) level = 3;
            else if (count >= 2) level = 2;
            else if (count >= 1) level = 1;
            
            week.push({ date: dateStr, count, level });
        }
        weeks.push(week);
        
        if (weeks.length === 1 || new Date(week[0].date).getDate() <= 7) {
            months.push(new Date(week[0].date).toLocaleDateString('en-US', { month: 'short' }));
        } else {
            months.push('');
        }
    }
    
    return { months, weeks };
}

function generateWeeklyData() {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const data = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const count = completions.filter(c => c.date === dateStr).length;
        const maxPossible = Math.max(1, habits.length);
        const height = Math.max(5, (count / maxPossible) * 100);
        
        data.push({
            label: days[date.getDay()],
            height,
            count
        });
    }
    
    return data;
}

async function renderProfile() {
    const totalXP = await getTotalXP();
    const levelInfo = getLevelInfo(totalXP);
    const unlockedCount = achievements.filter(a => a.unlockedAt).length;
    const memberSince = currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : 'Today';
    const avatarUrl = getAvatarUrl(currentUser?.avatarStyle || 'lorelei', currentUser?.avatarId || 'lorelei-1');
    const notificationStatus = getNotificationStatus();
    
    return `
        <div class="screen screen--profile">
            <h1 class="mb-24">Profile</h1>
            
            <div class="card profile-card" onclick="openEditProfile()">
                <div class="avatar-container">
                    <div class="avatar-ring">
                        <div class="avatar-img">
                            <img src="${avatarUrl}" alt="Avatar" onerror="this.parentElement.innerHTML='👤'">
                        </div>
                    </div>
                    <div class="avatar-edit">${Icons.pencil}</div>
                    <div class="avatar-level">${levelInfo.level}</div>
                </div>
                <div class="profile-info">
                    <div class="profile-name">${escapeHtml(currentUser?.name || 'User')}</div>
                    <div class="profile-level">${levelInfo.title}</div>
                    <div class="profile-member">Member since ${memberSince}</div>
                </div>
                <div class="profile-chevron">${Icons.chevronRight}</div>
            </div>
            
            ${!currentUser?.notificationsEnabled ? `
                <div class="notification-card">
                    <div class="notification-card__header">
                        <div class="notification-card__icon">${Icons.bell}</div>
                        <div class="notification-card__text">
                            <h3>Push Notifications</h3>
                            <p>${notificationStatus === 'denied' ? 'Blocked in browser settings' : 'Enable to receive reminders & motivation'}</p>
                        </div>
                    </div>
                    <button class="btn btn--primary" onclick="enableNotifications()" ${notificationStatus === 'denied' ? 'disabled style="opacity: 0.5"' : ''}>
                        🔔 ${notificationStatus === 'denied' ? 'Notifications Blocked' : 'Enable Notifications'}
                    </button>
                    ${notificationStatus === 'denied' ? `
                        <p class="notification-card__note" style="color: #f97316;">Click the lock icon in your browser's address bar to enable</p>
                    ` : `
                        <p class="notification-card__note">Works even when app is closed!</p>
                    `}
                </div>
            ` : `
                <div class="notification-card" style="background: rgba(34, 197, 94, 0.1); border-color: rgba(34, 197, 94, 0.3);">
                    <div class="notification-card__header">
                        <div class="notification-card__icon" style="background: #22c55e;">${Icons.bell}</div>
                        <div class="notification-card__text">
                            <h3>Notifications Enabled ✓</h3>
                            <p>You'll receive habit reminders</p>
                        </div>
                    </div>
                </div>
            `}
            
            <div class="section-header">
                <h3 class="section-title">Achievements</h3>
                <span class="section-badge">${unlockedCount}/30</span>
            </div>
            
            <div class="achievement-grid">
                ${achievements.slice(0, 8).map(ach => `
                    <div class="achievement-card ${ach.unlockedAt ? 'achievement-card--unlocked' : ''}">
                        <div class="achievement-card__icon">${ach.icon}</div>
                        <div class="achievement-card__name">${ach.name}</div>
                    </div>
                `).join('')}
            </div>
            
            <div class="view-all" onclick="openAllAchievements()">View All Achievements</div>
            
            <h3 class="section-title mt-16 mb-16">Settings</h3>
            
            <div class="settings-row" onclick="openThemeChooser()">
                <div class="settings-row__icon" style="background: #f97316">${Icons.gear}</div>
                <div class="settings-row__text">
                    <h4>Theme</h4>
                    <p>${currentUser?.currentTheme?.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Cyber Dark'}</p>
                </div>
                <div class="settings-row__chevron">${Icons.chevronRight}</div>
            </div>
            
            <div class="settings-row" onclick="openDataBackup()">
                <div class="settings-row__icon" style="background: #3b82f6">${Icons.database}</div>
                <div class="settings-row__text">
                    <h4>Data & Backup</h4>
                    <p>Export / Import</p>
                </div>
                <div class="settings-row__chevron">${Icons.chevronRight}</div>
            </div>
            
            <div class="settings-row" onclick="openAbout()">
                <div class="settings-row__icon" style="background: #5a5a72">${Icons.target}</div>
                <div class="settings-row__text">
                    <h4>About HabitForge</h4>
                    <p>v3.1.0 Elite</p>
                </div>
                <div class="settings-row__chevron">${Icons.chevronRight}</div>
            </div>
            
            <button class="btn btn--danger mt-16" onclick="resetData()">
                🗑 Reset All Data
            </button>
        </div>
    `;
}

function renderOnboarding() {
    render(`
        <div class="onboard-screen">
            <div class="onboard-logo">
                <svg viewBox="0 0 512 512" width="120" height="120">
                    <defs>
                        <linearGradient id="oGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="#ec4899"/>
                            <stop offset="50%" stop-color="#a855f7"/>
                            <stop offset="100%" stop-color="#f97316"/>
                        </linearGradient>
                        <linearGradient id="iGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="rgba(255,255,255,0.95)"/>
                            <stop offset="100%" stop-color="rgba(255,255,255,0.6)"/>
                        </linearGradient>
                    </defs>
                    <path d="M256 32 C256 32 80 200 80 320 C80 412 160 480 256 480 C352 480 432 412 432 320 C432 200 256 32 256 32Z" fill="url(#oGrad)"/>
                    <path d="M256 200 C256 200 176 280 176 340 C176 390 212 430 256 430 C300 430 336 390 336 340 C336 280 256 200 256 200Z" fill="url(#iGrad)"/>
                </svg>
            </div>
            <h1 class="onboard-title">Welcome to HabitForge Elite</h1>
            <p class="onboard-subtitle">Build lasting habits and transform your life with gamification, analytics, and beautiful themes.</p>
            
            <div class="onboard-input">
                <input type="text" class="form-input" id="onboard-name" placeholder="What's your name?" maxlength="20" autocomplete="off">
            </div>
            
            <button class="btn btn--primary" onclick="completeOnboarding()" style="width: 200px;">Get Started</button>
            <button class="onboard-skip" onclick="completeOnboarding(true)">Skip for now</button>
        </div>
    `);
    
    // Focus the input after render
    setTimeout(() => {
        const input = document.getElementById('onboard-name');
        if (input) input.focus();
    }, 100);
}

async function renderApp() {
    let content = '';
    
    switch (currentScreen) {
        case 'home':
            content = await renderHome();
            break;
        case 'habits':
            content = renderHabits();
            break;
        case 'stats':
            content = await renderStats();
            break;
        case 'profile':
            content = await renderProfile();
            break;
        default:
            content = await renderHome();
    }
    
    render(content + renderNavBar());
}

// ============================================
// MODAL RENDERERS
// ============================================

function renderAddHabitModal(existingHabit = null) {
    const isEdit = !!existingHabit;
    const selectedCat = existingHabit?.category || categories[0]?.name || 'Health';
    
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet modal__sheet--full">
                <div class="modal__header">
                    <h2 class="modal__title">${isEdit ? 'Edit Habit' : 'Add New Habit'}</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                ${!isEdit ? `
                <div class="form-group">
                    <label class="form-label">Quick Add (Pre-built Habits)</label>
                    <div class="prebuilt-habits">
                        ${PREBUILT_HABITS.map(h => `
                            <button type="button" class="prebuilt-habit" onclick="selectPrebuiltHabit('${h.name}', '${h.icon}', '${h.category}', '${h.color}', ${h.hasProgress}, ${h.targetValue}, '${h.unit}')">
                                <span class="prebuilt-habit__icon">${h.icon}</span>
                                <span class="prebuilt-habit__name">${h.name}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
                
                <div class="divider">
                    <span>Or create custom</span>
                </div>
                ` : ''}
                
                <div class="form-group">
                    <label class="form-label">Habit Name</label>
                    <input type="text" class="form-input" id="habit-name" placeholder="e.g., Morning Exercise" value="${escapeHtml(existingHabit?.name || '')}" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Choose Icon</label>
                    <div class="icon-picker" id="icon-picker">
                        ${HABIT_ICONS.map(icon => `
                            <button type="button" class="icon-option ${existingHabit?.icon === icon ? 'icon-option--selected' : ''}" data-icon="${icon}">${icon}</button>
                        `).join('')}
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Category</label>
                    <div class="pills-row" id="category-picker">
                        ${categories.map(cat => `
                            <button type="button" class="pill ${cat.name === selectedCat ? 'pill--active' : ''}" data-category="${cat.name}">${cat.name}</button>
                        `).join('')}
                        <button type="button" class="pill" onclick="showNewCategoryInput()">+ New</button>
                    </div>
                    <div id="new-category-input" style="display: none; margin-top: 12px;">
                        <input type="text" class="form-input" id="new-cat-name" placeholder="Category name" style="margin-bottom: 8px;">
                        <div class="color-picker" id="new-cat-colors">
                            ${HABIT_COLORS.map((color, i) => `
                                <div class="color-option ${i === 0 ? 'color-option--selected' : ''}" data-color="${color}" style="background: ${color}"></div>
                            `).join('')}
                        </div>
                        <button class="btn btn--secondary btn--small mt-16" onclick="createNewCategory()">Add Category</button>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Color</label>
                    <div class="color-picker" id="color-picker">
                        ${HABIT_COLORS.map(color => `
                            <div class="color-option ${existingHabit?.color === color || (!existingHabit && color === HABIT_COLORS[0]) ? 'color-option--selected' : ''}" data-color="${color}" style="background: ${color}"></div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label" style="display: flex; align-items: center; cursor: pointer;">
                        <input type="checkbox" id="habit-has-progress" ${existingHabit?.hasProgress ? 'checked' : ''} onchange="toggleProgressFields()" style="margin-right: 8px;">
                        Track Progress (with target value)
                    </label>
                </div>
                
                <div id="progress-fields" style="display: ${existingHabit?.hasProgress ? 'block' : 'none'};">
                    <div class="form-group">
                        <label class="form-label">Daily Target</label>
                        <div style="display: flex; gap: 12px;">
                            <input type="number" class="form-input" id="habit-target" placeholder="e.g., 2000" value="${existingHabit?.targetValue || ''}" style="flex: 2;">
                            <input type="text" class="form-input" id="habit-unit" placeholder="ml, pages, reps..." value="${existingHabit?.unit || ''}" style="flex: 1;">
                        </div>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Reminder Time (optional)</label>
                    <input type="time" class="form-input" id="habit-reminder" value="${existingHabit?.reminderTime || ''}">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Notes (optional)</label>
                    <textarea class="form-input" id="habit-notes" placeholder="Add any notes...">${escapeHtml(existingHabit?.notes || '')}</textarea>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Start Date</label>
                    <input type="date" class="form-input" id="habit-start" value="${existingHabit?.startDate || getToday()}">
                </div>
                
                <button class="btn btn--primary" onclick="saveHabitFromForm('${existingHabit?.id || ''}')">${isEdit ? 'Update Habit' : 'Save Habit'}</button>
                
                ${isEdit ? `<button class="btn btn--danger mt-16" onclick="deleteHabitConfirm('${existingHabit.id}')">Delete Habit</button>` : ''}
            </div>
        </div>
    `);
    
    setupIconPicker();
    setupColorPicker();
    setupCategoryPicker();
}

function renderProgressModal(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    
    const today = getToday();
    const completion = completions.find(c => c.habitId === habitId && c.date === today);
    const currentValue = completion?.progressValue || 0;
    const maxValue = Math.max(habit.targetValue * 1.5, currentValue + 100);
    
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet">
                <div class="modal__header">
                    <h2 class="modal__title">${habit.icon} ${escapeHtml(habit.name)}</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <div class="progress-modal__content">
                    <div class="progress-modal__display">
                        <span class="progress-modal__value" id="progress-value">${currentValue}</span>
                        <span class="progress-modal__target">/ ${habit.targetValue} ${habit.unit || ''}</span>
                    </div>
                    
                    <input type="range" class="progress-modal__slider" id="progress-slider" 
                        min="0" max="${maxValue}" value="${currentValue}"
                        oninput="updateProgressDisplay(this.value)">
                    
                    <div class="progress-modal__quick">
                        <button class="btn btn--secondary btn--small" onclick="setProgressValue(${Math.round(habit.targetValue * 0.25)})">25%</button>
                        <button class="btn btn--secondary btn--small" onclick="setProgressValue(${Math.round(habit.targetValue * 0.5)})">50%</button>
                        <button class="btn btn--secondary btn--small" onclick="setProgressValue(${Math.round(habit.targetValue * 0.75)})">75%</button>
                        <button class="btn btn--secondary btn--small" onclick="setProgressValue(${habit.targetValue})">100%</button>
                    </div>
                    
                    <input type="number" class="form-input mt-16" id="progress-input" placeholder="Enter value manually" value="${currentValue}" oninput="updateProgressFromInput(this.value)">
                </div>
                
                <button class="btn btn--primary mt-16" onclick="saveProgress('${habitId}')">Save Progress</button>
            </div>
        </div>
    `);
}

function setupIconPicker() {
    document.querySelectorAll('#icon-picker .icon-option').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#icon-picker .icon-option').forEach(b => b.classList.remove('icon-option--selected'));
            btn.classList.add('icon-option--selected');
        });
    });
}

function setupColorPicker() {
    document.querySelectorAll('#color-picker .color-option').forEach(el => {
        el.addEventListener('click', () => {
            document.querySelectorAll('#color-picker .color-option').forEach(e => e.classList.remove('color-option--selected'));
            el.classList.add('color-option--selected');
        });
    });
    
    document.querySelectorAll('#new-cat-colors .color-option').forEach(el => {
        el.addEventListener('click', () => {
            document.querySelectorAll('#new-cat-colors .color-option').forEach(e => e.classList.remove('color-option--selected'));
            el.classList.add('color-option--selected');
        });
    });
}

function setupCategoryPicker() {
    document.querySelectorAll('#category-picker .pill:not(:last-child)').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#category-picker .pill').forEach(b => b.classList.remove('pill--active'));
            btn.classList.add('pill--active');
        });
    });
}

function renderEditProfileModal() {
    const currentStyle = currentUser?.avatarStyle || 'lorelei';
    const seeds = generateAvatarSeeds(currentStyle);
    
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet modal__sheet--full">
                <div class="modal__header">
                    <h2 class="modal__title">Edit Profile</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Your Name</label>
                    <input type="text" class="form-input" id="profile-name" value="${escapeHtml(currentUser?.name || '')}" maxlength="20">
                </div>
                
                <div class="form-group avatar-styles">
                    <label class="form-label">Choose Avatar Style</label>
                    <div class="pills-row" id="avatar-style-picker">
                        ${AVATAR_STYLES.map(style => `
                            <button type="button" class="pill ${style === currentStyle ? 'pill--active' : ''}" data-style="${style}">${style.charAt(0).toUpperCase() + style.slice(1)}</button>
                        `).join('')}
                    </div>
                </div>
                
                <div class="form-group">
                    <div class="avatar-grid" id="avatar-grid">
                        ${seeds.map(seed => `
                            <div class="avatar-thumb ${seed === currentUser?.avatarId ? 'avatar-thumb--selected' : ''}" data-seed="${seed}">
                                <img src="${getAvatarUrl(currentStyle, seed)}" alt="Avatar" onerror="this.parentElement.innerHTML='👤'">
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <button class="btn btn--secondary mb-16" onclick="randomizeAvatar()">↻ Randomize</button>
                
                <button class="btn btn--primary" onclick="saveProfile()">Save Profile</button>
            </div>
        </div>
    `);
    
    setupAvatarPicker();
}

function setupAvatarPicker() {
    document.querySelectorAll('#avatar-style-picker .pill').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#avatar-style-picker .pill').forEach(b => b.classList.remove('pill--active'));
            btn.classList.add('pill--active');
            updateAvatarGrid(btn.dataset.style);
        });
    });
    
    document.querySelectorAll('#avatar-grid .avatar-thumb').forEach(thumb => {
        thumb.addEventListener('click', () => {
            document.querySelectorAll('#avatar-grid .avatar-thumb').forEach(t => t.classList.remove('avatar-thumb--selected'));
            thumb.classList.add('avatar-thumb--selected');
        });
    });
}

function updateAvatarGrid(style) {
    const seeds = generateAvatarSeeds(style);
    const grid = document.getElementById('avatar-grid');
    if (!grid) return;
    
    grid.innerHTML = seeds.map(seed => `
        <div class="avatar-thumb" data-seed="${seed}">
            <img src="${getAvatarUrl(style, seed)}" alt="Avatar" onerror="this.parentElement.innerHTML='👤'">
        </div>
    `).join('');
    
    document.querySelectorAll('#avatar-grid .avatar-thumb').forEach(thumb => {
        thumb.addEventListener('click', () => {
            document.querySelectorAll('#avatar-grid .avatar-thumb').forEach(t => t.classList.remove('avatar-thumb--selected'));
            thumb.classList.add('avatar-thumb--selected');
        });
    });
}

function renderThemeChooserModal() {
    const themes = [
        { id: 'cyber-dark', name: 'Cyber Dark', colors: ['#7c4dff', '#c084fc', '#0a0a14'] },
        { id: 'aurora', name: 'Aurora', colors: ['#06b6d4', '#a855f7', '#0a1a1a'] },
        { id: 'sunset-blaze', name: 'Sunset Blaze', colors: ['#f97316', '#ec4899', '#1a0a0a'] },
        { id: 'forest-mystic', name: 'Forest Mystic', colors: ['#22c55e', '#a3e635', '#0a140a'] },
        { id: 'ocean-depth', name: 'Ocean Depth', colors: ['#3b82f6', '#a855f7', '#0a0f1a'] },
        { id: 'neon-tokyo', name: 'Neon Tokyo', colors: ['#ec4899', '#06b6d4', '#0a0a0a'] },
        { id: 'royal-purple', name: 'Royal Purple', colors: ['#a855f7', '#ec4899', '#0f0a14'] },
        { id: 'light-classic', name: 'Light Classic', colors: ['#3b82f6', '#a855f7', '#f5f5f5'] },
        { id: 'rose-gold', name: 'Rose Gold', colors: ['#f472b6', '#fbbf24', '#1a0f14'] },
        { id: 'midnight-luxe', name: 'Midnight Luxe', colors: ['#fbbf24', '#ffffff', '#0a0a0a'] },
        { id: 'light-green', name: 'Light Green', colors: ['#65a30d', '#a3e635', '#f5f8f5'] },
        { id: 'navy-gold', name: 'Navy Gold', colors: ['#fbbf24', '#3b82f6', '#0a0f1a'] },
        { id: 'cherry-blossom', name: 'Cherry Blossom', colors: ['#f9a8d4', '#fecdd3', '#1a0f14'] },
        { id: 'electric-blue', name: 'Electric Blue', colors: ['#2563eb', '#60a5fa', '#050510'] }
    ];
    
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet modal__sheet--full">
                <div class="modal__header">
                    <h2 class="modal__title">Choose Theme</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <div class="theme-grid">
                    ${themes.map(theme => `
                        <div class="theme-card ${currentUser?.currentTheme === theme.id ? 'theme-card--selected' : ''}" onclick="applyTheme('${theme.id}')">
                            <div class="theme-swatch">
                                ${theme.colors.map(c => `<div class="theme-swatch__color" style="background: ${c}"></div>`).join('')}
                            </div>
                            <div class="theme-card__name">${theme.name}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `);
}

function renderAboutModal() {
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet modal__sheet--full">
                <div class="modal__header">
                    <h2 class="modal__title">About HabitForge</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <div class="about-logo">
                    <div class="about-logo__icon">
                        <svg viewBox="0 0 512 512" width="80" height="80">
                            <defs>
                                <linearGradient id="aGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#ec4899"/>
                                    <stop offset="50%" stop-color="#a855f7"/>
                                    <stop offset="100%" stop-color="#f97316"/>
                                </linearGradient>
                            </defs>
                            <path d="M256 32 C256 32 80 200 80 320 C80 412 160 480 256 480 C352 480 432 412 432 320 C432 200 256 32 256 32Z" fill="url(#aGrad)"/>
                            <path d="M256 200 C256 200 176 280 176 340 C176 390 212 430 256 430 C300 430 336 390 336 340 C336 280 256 200 256 200Z" fill="rgba(255,255,255,0.8)"/>
                        </svg>
                    </div>
                    <h2 class="about-logo__title">HabitForge Elite</h2>
                    <span class="about-logo__version">Version 3.1.0</span>
                </div>
                
                <div class="about-section">
                    <h3 class="about-section__title">👨‍💻 Developer</h3>
                    <div class="about-developer">
                        <div class="about-developer__avatar">${Icons.person}</div>
                        <div>
                            <div class="about-developer__name">Imran Af</div>
                            <div class="about-developer__role">Full-Stack Developer & Creator</div>
                        </div>
                    </div>
                </div>
                
                <div class="about-section">
                    <h3 class="about-section__title">📱 About the App</h3>
                    <p class="about-text">HabitForge is an elite habit tracking Progressive Web App designed to help you build lasting habits and transform your life. With beautiful themes, smart analytics, gamification, push notifications, and motivational quotes, you'll stay motivated every step of the way.</p>
                </div>
                
                <div class="about-section">
                    <h3 class="about-section__title">✨ Key Features</h3>
                    <ul class="about-features">
                        <li>🔔 Push Notifications (works when closed!)</li>
                        <li>📊 Smart Analytics & Heatmaps</li>
                        <li>🎮 Gamification (XP, Levels, Achievements)</li>
                        <li>🎨 14+ Beautiful Themes</li>
                        <li>💾 Offline-First (IndexedDB storage)</li>
                        <li>📤 Data Export & Import</li>
                        <li>🌟 Motivational Quotes</li>
                        <li>🎯 Progress-Based Habits</li>
                        <li>📈 Pre-built Habit Templates</li>
                    </ul>
                </div>
            </div>
        </div>
    `);
}

function renderDataBackupModal() {
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet">
                <div class="modal__header">
                    <h2 class="modal__title">Data & Backup</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <button class="btn btn--primary mb-16" onclick="exportDataAction()">
                    ${Icons.download} Export Data
                </button>
                
                <input type="file" id="import-file" accept=".json" style="display: none" onchange="importDataAction(this.files[0])">
                <button class="btn btn--secondary" onclick="document.getElementById('import-file').click()">
                    ${Icons.upload} Import Data
                </button>
                
                <p class="text-muted text-center mt-16" style="font-size: 13px;">
                    Export creates a JSON backup of all your data.<br>
                    Import will replace all current data.
                </p>
            </div>
        </div>
    `);
}

function renderAllAchievementsModal() {
    document.body.insertAdjacentHTML('beforeend', `
        <div class="modal" onclick="if(event.target === this) closeModal()">
            <div class="modal--overlay"></div>
            <div class="modal__sheet modal__sheet--full">
                <div class="modal__header">
                    <h2 class="modal__title">All Achievements</h2>
                    <button class="modal__close" onclick="closeModal()">${Icons.xClose}</button>
                </div>
                
                <div class="achievement-grid" style="grid-template-columns: repeat(3, 1fr);">
                    ${achievements.map(ach => `
                        <div class="achievement-card ${ach.unlockedAt ? 'achievement-card--unlocked' : ''}">
                            <div class="achievement-card__icon" style="font-size: 28px;">${ach.icon}</div>
                            <div class="achievement-card__name">${ach.name}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `);
}

// ============================================
// GLOBAL FUNCTIONS (called from HTML)
// ============================================

window.navigate = function(screen) {
    currentScreen = screen;
    renderApp();
};

window.openAddHabit = function() {
    renderAddHabitModal();
};

window.openEditHabit = function(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (habit) {
        renderAddHabitModal(habit);
    }
};

window.openProgressModal = function(habitId) {
    renderProgressModal(habitId);
};

window.updateProgressDisplay = function(value) {
    const display = document.getElementById('progress-value');
    const input = document.getElementById('progress-input');
    if (display) display.textContent = value;
    if (input) input.value = value;
};

window.updateProgressFromInput = function(value) {
    const slider = document.getElementById('progress-slider');
    const display = document.getElementById('progress-value');
    if (slider) slider.value = value;
    if (display) display.textContent = value;
};

window.setProgressValue = function(value) {
    const slider = document.getElementById('progress-slider');
    const display = document.getElementById('progress-value');
    const input = document.getElementById('progress-input');
    if (slider) slider.value = value;
    if (display) display.textContent = value;
    if (input) input.value = value;
};

window.saveProgress = async function(habitId) {
    const input = document.getElementById('progress-input');
    const slider = document.getElementById('progress-slider');
    const value = parseInt(input?.value || slider?.value || 0);
    
    await toggleHabitCompletion(habitId, value);
    closeModal();
};

window.selectPrebuiltHabit = function(name, icon, category, color, hasProgress, targetValue, unit) {
    document.getElementById('habit-name').value = name;
    
    document.querySelectorAll('#icon-picker .icon-option').forEach(btn => {
        btn.classList.remove('icon-option--selected');
        if (btn.dataset.icon === icon) btn.classList.add('icon-option--selected');
    });
    
    document.querySelectorAll('#category-picker .pill').forEach(btn => {
        btn.classList.remove('pill--active');
        if (btn.dataset.category === category) btn.classList.add('pill--active');
    });
    
    document.querySelectorAll('#color-picker .color-option').forEach(el => {
        el.classList.remove('color-option--selected');
        if (el.dataset.color === color) el.classList.add('color-option--selected');
    });
    
    const hasProgressCheckbox = document.getElementById('habit-has-progress');
    if (hasProgressCheckbox) {
        hasProgressCheckbox.checked = hasProgress;
        toggleProgressFields();
    }
    
    if (hasProgress) {
        document.getElementById('habit-target').value = targetValue;
        document.getElementById('habit-unit').value = unit;
    }
    
    showToast(`${icon} ${name} selected!`);
};

window.toggleProgressFields = function() {
    const checkbox = document.getElementById('habit-has-progress');
    const fields = document.getElementById('progress-fields');
    if (fields) {
        fields.style.display = checkbox?.checked ? 'block' : 'none';
    }
};

window.closeModal = closeModal;

window.toggleHabit = function(habitId) {
    toggleHabitCompletion(habitId);
};

window.refreshQuote = function() {
    nextQuote();
};

window.filterCategory = function(category) {
    selectedCategory = category;
    renderApp();
};

window.setTimeRange = function(range) {
    selectedTimeRange = range;
    renderApp();
};

window.showNewCategoryInput = function() {
    document.getElementById('new-category-input').style.display = 'block';
};

window.createNewCategory = async function() {
    const name = document.getElementById('new-cat-name').value.trim();
    const colorEl = document.querySelector('#new-cat-colors .color-option--selected');
    const color = colorEl?.dataset.color || HABIT_COLORS[0];
    
    if (!name) {
        showToast('Please enter a category name');
        return;
    }
    
    await addCategory(name, color);
    
    const picker = document.getElementById('category-picker');
    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'pill pill--active';
    newBtn.dataset.category = name;
    newBtn.textContent = name;
    picker.insertBefore(newBtn, picker.lastElementChild);
    
    document.querySelectorAll('#category-picker .pill').forEach(p => p.classList.remove('pill--active'));
    newBtn.classList.add('pill--active');
    
    document.getElementById('new-category-input').style.display = 'none';
    document.getElementById('new-cat-name').value = '';
    
    setupCategoryPicker();
    showToast('Category created!');
};

window.saveHabitFromForm = async function(existingId) {
    const name = document.getElementById('habit-name').value.trim();
    const icon = document.querySelector('#icon-picker .icon-option--selected')?.dataset.icon || '🎯';
    const color = document.querySelector('#color-picker .color-option--selected')?.dataset.color || HABIT_COLORS[0];
    const category = document.querySelector('#category-picker .pill--active')?.dataset.category || 'Health';
    const reminderTime = document.getElementById('habit-reminder').value || null;
    const notes = document.getElementById('habit-notes').value.trim() || null;
    const startDate = document.getElementById('habit-start').value || getToday();
    const hasProgress = document.getElementById('habit-has-progress')?.checked || false;
    const targetValue = hasProgress ? parseInt(document.getElementById('habit-target').value) || 100 : null;
    const unit = hasProgress ? document.getElementById('habit-unit').value.trim() || 'units' : null;
    
    if (!name) {
        showToast('Please enter a habit name');
        return;
    }
    
    const existingHabit = existingId ? habits.find(h => h.id === existingId) : null;
    
    await saveHabit({
        id: existingId || null,
        name,
        icon,
        color,
        category,
        reminderTime,
        notes,
        startDate,
        hasProgress,
        targetValue,
        unit,
        createdAt: existingHabit?.createdAt
    });
};

window.deleteHabitConfirm = function(habitId) {
    if (confirm('Are you sure you want to delete this habit?')) {
        deleteHabit(habitId);
    }
};

window.openEditProfile = function() {
    renderEditProfileModal();
};

window.saveProfile = async function() {
    const name = document.getElementById('profile-name').value.trim() || 'User';
    const style = document.querySelector('#avatar-style-picker .pill--active')?.dataset.style || 'lorelei';
    const avatarId = document.querySelector('#avatar-grid .avatar-thumb--selected')?.dataset.seed || `${style}-1`;
    
    currentUser.name = name;
    currentUser.avatarStyle = style;
    currentUser.avatarId = avatarId;
    
    await DB.set(DB.STORES.USERS, 'current_user', currentUser);
    
    showToast('Profile updated!');
    closeModal();
    renderApp();
};

window.randomizeAvatar = function() {
    const thumbs = document.querySelectorAll('#avatar-grid .avatar-thumb');
    if (thumbs.length === 0) return;
    const randomIndex = Math.floor(Math.random() * thumbs.length);
    thumbs.forEach(t => t.classList.remove('avatar-thumb--selected'));
    thumbs[randomIndex].classList.add('avatar-thumb--selected');
};

window.openThemeChooser = function() {
    renderThemeChooserModal();
};

window.applyTheme = async function(themeId) {
    document.documentElement.dataset.theme = themeId;
    currentUser.currentTheme = themeId;
    await DB.set(DB.STORES.USERS, 'current_user', currentUser);
    
    const themeAch = achievements.find(a => a.id === 'theme_explorer');
    if (themeAch && !themeAch.unlockedAt) {
        themeAch.unlockedAt = new Date().toISOString();
        await DB.set(DB.STORES.ACHIEVEMENTS, 'theme_explorer', themeAch);
        achievements = await DB.getAll(DB.STORES.ACHIEVEMENTS);
        showToast('🎉 Achievement Unlocked: Theme Explorer!');
    }
    
    document.querySelectorAll('.theme-card').forEach(card => card.classList.remove('theme-card--selected'));
    document.querySelector(`[onclick="applyTheme('${themeId}')"]`)?.classList.add('theme-card--selected');
    
    showToast('Theme applied!');
};

window.openAbout = function() {
    renderAboutModal();
};

window.openDataBackup = function() {
    renderDataBackupModal();
};

window.exportDataAction = function() {
    exportData();
    closeModal();
};

window.importDataAction = function(file) {
    if (file) {
        if (confirm('This will replace all current data. Continue?')) {
            importData(file);
            closeModal();
        }
    }
};

window.resetData = function() {
    resetAllData();
};

window.openAllAchievements = function() {
    renderAllAchievementsModal();
};

window.openNotificationSettings = async function() {
    if (!currentUser?.notificationsEnabled) {
        await enableNotifications();
    } else {
        showToast('Notifications are already enabled!');
    }
};

window.enableNotifications = async function() {
    console.log('[App] Enable notifications clicked');
    
    try {
        showToast('Requesting permission...');
        
        const result = await requestNotificationPermission();
        console.log('[App] Permission result:', result);
        
        if (result.success) {
            currentUser.notificationsEnabled = true;
            currentUser.fcmToken = result.token || null;
            await DB.set(DB.STORES.USERS, 'current_user', currentUser);
            
            if (habits.length > 0) {
                await scheduleHabitReminders(habits);
            }
            
            showToast('🔔 Notifications enabled!');
            renderApp();
        } else {
            showToast(result.message || 'Could not enable notifications');
        }
    } catch (e) {
        console.error('[App] Notification error:', e);
        showToast('Error: ' + e.message);
    }
};

window.completeOnboarding = async function(skip = false) {
    const name = skip ? 'User' : (document.getElementById('onboard-name')?.value.trim() || 'User');
    await seedDefaultData(name);
    await loadAllData();
    
    await initNotifications();
    
    renderApp();
};

// ============================================
// INITIALIZE APP
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('[App] DOM ready, initializing...');
    initializeApp();
});
