const CACHE_NAME = 'rappi-pos-v1';
const STATIC_CACHE_URLS = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap'
];

const DATA_CACHE_NAME = 'rappi-pos-data-v1';

// Instalación del Service Worker
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(STATIC_CACHE_URLS);
            })
            .then(() => self.skipWaiting())
    );
});

// Activación y limpieza de cachés antiguas
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME && cacheName !== DATA_CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Interceptar peticiones
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    // Para peticiones de API o datos, usar network-first con fallback a caché
    if (url.pathname.includes('/api/') || event.request.headers.get('content-type')?.includes('application/json')) {
        event.respondWith(
            fetch(event.request)
                .then(response => {
                    // Clonar la respuesta y guardar en caché
                    const responseClone = response.clone();
                    caches.open(DATA_CACHE_NAME).then(cache => {
                        cache.put(event.request, responseClone);
                    });
                    return response;
                })
                .catch(() => {
                    return caches.match(event.request);
                })
        );
    } else {
        // Para recursos estáticos, usar cache-first con fallback a network
        event.respondWith(
            caches.match(event.request)
                .then(response => {
                    if (response) {
                        return response;
                    }
                    return fetch(event.request).then(response => {
                        // Guardar en caché para futuras peticiones
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, responseClone);
                        });
                        return response;
                    });
                })
        );
    }
});

// Sincronizar datos cuando vuelva la conexión
self.addEventListener('sync', event => {
    if (event.tag === 'sync-orders') {
        event.waitUntil(syncOrders());
    }
});

async function syncOrders() {
    // Obtener pedidos pendientes de IndexedDB
    const pendingOrders = await getPendingOrders();

    // Enviar cada pedido pendiente al servidor
    for (const order of pendingOrders) {
        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(order)
            });

            if (response.ok) {
                // Eliminar pedido de IndexedDB si se envió correctamente
                await deletePendingOrder(order.id);
            }
        } catch (error) {
            console.error('Error syncing order:', error);
        }
    }
}

// Funciones auxiliares para IndexedDB
function getPendingOrders() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('RappiPOSDB', 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction(['pendingOrders'], 'readonly');
            const store = transaction.objectStore('pendingOrders');
            const getAll = store.getAll();

            getAll.onsuccess = () => resolve(getAll.result);
            getAll.onerror = () => reject(getAll.error);
        };
    });
}

function deletePendingOrder(orderId) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('RappiPOSDB', 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction(['pendingOrders'], 'readwrite');
            const store = transaction.objectStore('pendingOrders');
            const deleteRequest = store.delete(orderId);

            deleteRequest.onsuccess = () => resolve();
            deleteRequest.onerror = () => reject(deleteRequest.error);
        };
    });
}