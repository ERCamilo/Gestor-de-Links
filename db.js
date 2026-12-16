/**
 * Capa de persistencia en IndexedDB para Gestor de Links.
 *
 * Diseño:
 * - Object store `categories` (keyPath: 'id') con índice `name`.
 * - Object store `links` (keyPath: 'id') con índices `categoryId`, `favorite`, `createdAt`.
 * - Object store `meta` (keyPath: 'key') para control de migración y esquema.
 *
 * Características:
 * - Migración automática y no destructiva desde localStorage (`bookmarkCategories` / `bookmarkLinks`).
 * - Cola secuencial de escritura para evitar condiciones de carrera en clics rápidos.
 * - Fallback a localStorage si IndexedDB no está disponible o es bloqueado por el navegador.
 */
(function (global) {
    'use strict';

    const DB_NAME = 'GestorLinksDB';
    const DB_VERSION = 1;
    const LEGACY_KEYS = {
        categories: 'bookmarkCategories',
        links: 'bookmarkLinks'
    };

    let dbInstance = null;
    let useFallback = false;
    let writeQueue = Promise.resolve();

    function safeParseLegacyArray(key) {
        try {
            const raw = global.localStorage.getItem(key);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn(`[GestorLinksDB] No se pudo leer "${key}" de localStorage:`, err);
            return [];
        }
    }

    function saveLegacyFallback(categories, links) {
        global.localStorage.setItem(LEGACY_KEYS.categories, JSON.stringify(categories));
        global.localStorage.setItem(LEGACY_KEYS.links, JSON.stringify(links));
    }

    function requestToPromise(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error('Error en operación IndexedDB'));
        });
    }

    function transactionToPromise(tx) {
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error('Error en transacción IndexedDB'));
            tx.onabort = () => reject(tx.error || new Error('Transacción IndexedDB abortada'));
        });
    }

    function openDatabase() {
        if (dbInstance) return Promise.resolve(dbInstance);
        if (!('indexedDB' in global) || !global.indexedDB) {
            return Promise.reject(new Error('IndexedDB no soportado en este navegador'));
        }

        return new Promise((resolve, reject) => {
            const request = global.indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                if (!db.objectStoreNames.contains('categories')) {
                    const catStore = db.createObjectStore('categories', { keyPath: 'id' });
                    catStore.createIndex('name', 'name', { unique: false });
                }

                if (!db.objectStoreNames.contains('links')) {
                    const linkStore = db.createObjectStore('links', { keyPath: 'id' });
                    linkStore.createIndex('categoryId', 'categoryId', { unique: false });
                    linkStore.createIndex('favorite', 'favorite', { unique: false });
                    linkStore.createIndex('createdAt', 'createdAt', { unique: false });
                }

                if (!db.objectStoreNames.contains('meta')) {
                    db.createObjectStore('meta', { keyPath: 'key' });
                }
            };

            request.onsuccess = () => {
                dbInstance = request.result;
                dbInstance.onversionchange = () => {
                    dbInstance.close();
                    dbInstance = null;
                };
                resolve(dbInstance);
            };

            request.onerror = () => {
                reject(request.error || new Error('No se pudo abrir IndexedDB'));
            };

            request.onblocked = () => {
                console.warn('[GestorLinksDB] Apertura bloqueada por otra pestaña.');
            };
        });
    }

    async function migrateFromLocalStorageIfNeeded(db) {
        const checkTx = db.transaction(['categories', 'links', 'meta'], 'readonly');
        const [existingCats, existingLinks, migrationFlag] = await Promise.all([
            requestToPromise(checkTx.objectStore('categories').getAll()),
            requestToPromise(checkTx.objectStore('links').getAll()),
            requestToPromise(checkTx.objectStore('meta').get('migratedFromLocalStorage'))
        ]);

        if (migrationFlag && migrationFlag.value === true) {
            return { categories: existingCats, links: existingLinks, migrated: false };
        }

        const hasExistingData = existingCats.length > 0 || existingLinks.length > 0;
        const legacyCats = safeParseLegacyArray(LEGACY_KEYS.categories);
        const legacyLinks = safeParseLegacyArray(LEGACY_KEYS.links);

        if (!hasExistingData && (legacyCats.length > 0 || legacyLinks.length > 0)) {
            const writeTx = db.transaction(['categories', 'links', 'meta'], 'readwrite');
            const catStore = writeTx.objectStore('categories');
            const linkStore = writeTx.objectStore('links');
            const metaStore = writeTx.objectStore('meta');

            legacyCats.forEach((cat) => {
                if (cat && typeof cat === 'object' && cat.id) {
                    catStore.put(cat);
                }
            });
            legacyLinks.forEach((link) => {
                if (link && typeof link === 'object' && link.id) {
                    linkStore.put(link);
                }
            });
            metaStore.put({
                key: 'migratedFromLocalStorage',
                value: true,
                migratedAt: new Date().toISOString()
            });

            await transactionToPromise(writeTx);
            // Se conserva localStorage intacto como respaldo legacy de seguridad.
            return { categories: legacyCats, links: legacyLinks, migrated: true };
        }

        const markTx = db.transaction(['meta'], 'readwrite');
        markTx.objectStore('meta').put({
            key: 'migratedFromLocalStorage',
            value: true,
            migratedAt: new Date().toISOString()
        });
        await transactionToPromise(markTx);

        return { categories: existingCats, links: existingLinks, migrated: false };
    }

    async function init() {
        try {
            const db = await openDatabase();
            const result = await migrateFromLocalStorageIfNeeded(db);
            useFallback = false;
            return {
                categories: result.categories,
                links: result.links,
                engine: 'indexeddb',
                migrated: result.migrated
            };
        } catch (err) {
            console.warn('[GestorLinksDB] Usando fallback a localStorage:', err);
            useFallback = true;
            return {
                categories: safeParseLegacyArray(LEGACY_KEYS.categories),
                links: safeParseLegacyArray(LEGACY_KEYS.links),
                engine: 'localstorage',
                migrated: false
            };
        }
    }

    function saveAll(categories, links) {
        const catsSnapshot = Array.isArray(categories) ? categories.map((c) => ({ ...c })) : [];
        const linksSnapshot = Array.isArray(links) ? links.map((l) => ({ ...l })) : [];

        const operation = writeQueue
            .catch(() => {
                // Evita que un fallo previo envenene las escrituras posteriores de la cola.
            })
            .then(async () => {
                if (useFallback) {
                    saveLegacyFallback(catsSnapshot, linksSnapshot);
                    return;
                }

                const db = await openDatabase();
                const tx = db.transaction(['categories', 'links'], 'readwrite');
                const catStore = tx.objectStore('categories');
                const linkStore = tx.objectStore('links');

                catStore.clear();
                linkStore.clear();

                catsSnapshot.forEach((cat) => {
                    if (cat && cat.id) catStore.put(cat);
                });
                linksSnapshot.forEach((link) => {
                    if (link && link.id) linkStore.put(link);
                });

                await transactionToPromise(tx);
            });

        writeQueue = operation;
        return operation;
    }

    function getEngine() {
        return useFallback ? 'localstorage' : 'indexeddb';
    }

    global.GestorLinksDB = {
        DB_NAME,
        DB_VERSION,
        init,
        saveAll,
        getEngine
    };
})(window);
