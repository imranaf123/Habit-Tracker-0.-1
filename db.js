// IndexedDB Wrapper - Zero localStorage usage
const DB_NAME = 'habitforge_db';
const DB_VERSION = 1;

const STORES = {
    USERS: 'users',
    HABITS: 'habits',
    COMPLETIONS: 'completions',
    CATEGORIES: 'categories',
    ACHIEVEMENTS: 'achievements',
    QUOTES: 'quotes',
    XP_LEDGER: 'xp_ledger'
};

let dbInstance = null;

function openDB() {
    return new Promise((resolve, reject) => {
        if (dbInstance) {
            resolve(dbInstance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject(request.error);

        request.onsuccess = () => {
            dbInstance = request.result;
            resolve(dbInstance);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Users store
            if (!db.objectStoreNames.contains(STORES.USERS)) {
                db.createObjectStore(STORES.USERS);
            }

            // Habits store
            if (!db.objectStoreNames.contains(STORES.HABITS)) {
                const habitsStore = db.createObjectStore(STORES.HABITS, { keyPath: 'id' });
                habitsStore.createIndex('category', 'category', { unique: false });
            }

            // Completions store
            if (!db.objectStoreNames.contains(STORES.COMPLETIONS)) {
                const completionsStore = db.createObjectStore(STORES.COMPLETIONS, { keyPath: ['habitId', 'date'] });
                completionsStore.createIndex('habitId', 'habitId', { unique: false });
                completionsStore.createIndex('date', 'date', { unique: false });
            }

            // Categories store
            if (!db.objectStoreNames.contains(STORES.CATEGORIES)) {
                db.createObjectStore(STORES.CATEGORIES, { keyPath: 'name' });
            }

            // Achievements store
            if (!db.objectStoreNames.contains(STORES.ACHIEVEMENTS)) {
                db.createObjectStore(STORES.ACHIEVEMENTS, { keyPath: 'id' });
            }

            // Quotes store
            if (!db.objectStoreNames.contains(STORES.QUOTES)) {
                db.createObjectStore(STORES.QUOTES);
            }

            // XP Ledger store
            if (!db.objectStoreNames.contains(STORES.XP_LEDGER)) {
                const xpStore = db.createObjectStore(STORES.XP_LEDGER, { keyPath: 'id', autoIncrement: true });
                xpStore.createIndex('habitId', 'habitId', { unique: false });
                xpStore.createIndex('date', 'date', { unique: false });
            }
        };
    });
}

const DB = {
    async get(storeName, key) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async set(storeName, key, value) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            let request;
            
            // For stores with keyPath, use put without key
            if (storeName === STORES.HABITS || 
                storeName === STORES.CATEGORIES || 
                storeName === STORES.ACHIEVEMENTS ||
                storeName === STORES.COMPLETIONS) {
                request = store.put(value);
            } else {
                request = store.put(value, key);
            }
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async getAll(storeName) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    },

    async delete(storeName, key) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    async clear(storeName) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    async clearAll() {
        const db = await openDB();
        const storeNames = Object.values(STORES);
        
        for (const storeName of storeNames) {
            await new Promise((resolve, reject) => {
                const transaction = db.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.clear();
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        }
    },

    async getByIndex(storeName, indexName, value) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    },

    async add(storeName, value) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(value);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    STORES
};

export { DB };
