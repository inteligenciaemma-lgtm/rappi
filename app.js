// Application State
let currentOrder = [];
let products = []; // Will be loaded from API
let sales = []; // Will be loaded from API

// API Configuration - use relative URL to work with reverse proxy
const API_BASE_URL = '';

let editingProductId = null;
const ADMIN_PASSWORD = "admin123";
let currentUser = null;
const USERS = {
    'vendedora': { password: 'ventas123', role: 'employee' },
    'admin': { password: 'admin123', role: 'admin' }
};


// Global functions for onclick handlers
function addToOrder(productId) {
    console.log('Adding product to order:', productId);
    const product = products.find(p => p.id === productId);
    if (!product) {
        console.error('Product not found:', productId);
        return;
    }

    const existingItem = currentOrder.find(item => item.id === productId);
    
    if (existingItem) {
        console.log('Updated existing item quantity:', existingItem.quantity);
    } else {
        const newItem = {
            id: product.id,
            nombre: product.nombre,
            precio: product.precio,
            quantity: 1
        };
        currentOrder.push(newItem);
        console.log('Added new item to order:', newItem);
    }
    
    console.log('Current order state:', currentOrder);
    renderOrder();
}

function updateQuantity(productId, change) {
    console.log('Updating quantity for product:', productId, 'change:', change);
    const itemIndex = currentOrder.findIndex(item => item.id === productId);
    if (itemIndex === -1) {
        console.error('Item not found in order:', productId);
        return;
    }
    
    const item = currentOrder[itemIndex];
    item.quantity += change;
    
    console.log('New quantity:', item.quantity);
    
    if (item.quantity <= 0) {
        currentOrder.splice(itemIndex, 1);
        console.log('Removed item from order');
    }
    
    renderOrder();
}

function editProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    editingProductId = productId;
    showProductModal(product);
}

async function deleteProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (confirm(`¿Está segura que quiere QUITAR este producto?\n\n"${product.nombre}" - $'${formatPrice(product.precio)}'\n\nSi se equivoca, puede volver a agregarlo después.`)) {
        try {
            // Try to delete from API first
            await APIService.deleteProduct(productId);

            // Remove from local array
            products = products.filter(p => p.id !== productId);
            renderDishesManagement();
            renderProducts();

            // Sync with IndexedDB
            if (OfflineManager && OfflineManager.db) {
                const transaction = OfflineManager.db.transaction(['products'], 'readwrite');
                const store = transaction.objectStore('products');
                store.delete(productId);
            }

            alert('Producto eliminado correctamente.');
        } catch (error) {
            console.error('Error deleting product:', error);
            alert('Error al eliminar el producto. Por favor intente nuevamente.');
        }
    }
}

// API Service
const APIService = {
    async fetchProducts() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/products`);
            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch products');
            }
        } catch (error) {
            console.error('Error fetching products from API:', error);
            // Return cached products from IndexedDB if available
            if (OfflineManager.db) {
                return await OfflineManager.getFromIndexedDB('products');
            }
            return [];
        }
    },

    async fetchSales(period = 'today') {
        try {
            const response = await fetch(`${API_BASE_URL}/api/sales?period=${period}`);
            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch sales');
            }
        } catch (error) {
            console.error('Error fetching sales from API:', error);
            // Return cached sales from IndexedDB if available
            if (OfflineManager.db) {
                return await OfflineManager.getFromIndexedDB('sales');
            }
            return [];
        }
    },

    async createSale(sale) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/sales`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    fecha: sale.fecha,
                    items: sale.items,
                    total: sale.total,
                    amount_received: sale.amountReceived,
                    change_amount: sale.change
                })
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to create sale');
            }
        } catch (error) {
            console.error('Error creating sale:', error);
            throw error;
        }
    },

    async syncSales(sales) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/sales/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ sales })
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to sync sales');
            }
        } catch (error) {
            console.error('Error syncing sales:', error);
            throw error;
        }
    },

    async createProduct(product) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(product)
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to create product');
            }
        } catch (error) {
            console.error('Error creating product:', error);
            throw error;
        }
    },

    async updateProduct(id, product) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(product)
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to update product');
            }
        } catch (error) {
            console.error('Error updating product:', error);
            throw error;
        }
    },

    async deleteProduct(id) {
        try {
            const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to delete product');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            throw error;
        }
    }
};

// Load initial data from API
async function loadInitialData() {
    console.log('Loading initial data from API');
    try {
        // Load products
        const productsData = await APIService.fetchProducts();
        products.push(...productsData);
        console.log(`Loaded ${products.length} products`);

        // Load sales for today
        const salesData = await APIService.fetchSales('today');
        sales.push(...salesData);
        console.log(`Loaded ${sales.length} sales`);
    } catch (error) {
        console.error('Error loading initial data:', error);
        // Use sample data if API fails
        if (products.length === 0) {
            console.log('Using sample products data');
            products.push(
                { id: 1, nombre: 'Bandeja Paisa', precio: 25000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { id: 2, nombre: 'Sancocho', precio: 20000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' }
            );
        }
    }
}

// Offline Support Module
const OfflineManager = {
    db: null,
    isOnline: navigator.onLine,

    init() {
        this.initIndexedDB();
        this.registerServiceWorker();
        this.setupNetworkListeners();
        this.setupOnlineStatusIndicator();
    },

    initIndexedDB() {
        const request = indexedDB.open('RappiPOSDB', 1);

        request.onerror = (event) => {
            console.error('Error opening IndexedDB:', event.target.error);
        };

        request.onsuccess = (event) => {
            this.db = event.target.result;
            console.log('IndexedDB initialized successfully');
            this.loadOfflineData();
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Crear almacenes para datos offline
            if (!db.objectStoreNames.contains('products')) {
                const productStore = db.createObjectStore('products', { keyPath: 'id' });
                productStore.createIndex('nombre', 'nombre', { unique: false });
            }

            if (!db.objectStoreNames.contains('orders')) {
                const orderStore = db.createObjectStore('orders', { keyPath: 'id', autoIncrement: true });
                orderStore.createIndex('fecha', 'fecha', { unique: false });
            }

            if (!db.objectStoreNames.contains('pendingOrders')) {
                const pendingStore = db.createObjectStore('pendingOrders', { keyPath: 'id' });
                pendingStore.createIndex('fecha', 'fecha', { unique: false });
            }

            if (!db.objectStoreNames.contains('sales')) {
                const salesStore = db.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
                salesStore.createIndex('fecha', 'fecha', { unique: false });
            }
        };
    },

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('ServiceWorker registered successfully:', registration);
                })
                .catch(error => {
                    console.log('ServiceWorker registration failed:', error);
                });
        }
    },

    setupNetworkListeners() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.updateOnlineStatus();
            this.syncPendingData();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.updateOnlineStatus();
        });
    },

    setupOnlineStatusIndicator() {
        const statusBar = document.createElement('div');
        statusBar.id = 'offline-status';
        statusBar.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            padding: 8px;
            text-align: center;
            font-size: 20px;
            font-weight: bold;
            z-index: 9999;
            display: none;
            transition: all 0.3s ease;
        `;
        document.body.insertBefore(statusBar, document.body.firstChild);
        this.updateOnlineStatus();
    },

    updateOnlineStatus() {
        const statusBar = document.getElementById('offline-status');
        if (!statusBar) return;

        if (this.isOnline) {
            statusBar.style.display = 'none';
            statusBar.style.backgroundColor = '#4CAF50';
            statusBar.style.color = 'white';
            statusBar.textContent = '✅ Conectado';
        } else {
            statusBar.style.display = 'block';
            statusBar.style.backgroundColor = '#f44336';
            statusBar.style.color = 'white';
            statusBar.textContent = '🔴 Sin conexión - Modo offline activado';
        }
    },

    async saveToIndexedDB(storeName, data) {
        if (!this.db) return;

        const transaction = this.db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);

        if (Array.isArray(data)) {
            data.forEach(item => store.put(item));
        } else {
            store.put(data);
        }

        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    },

    async getFromIndexedDB(storeName, key = null) {
        if (!this.db) return key ? null : [];

        const transaction = this.db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);

        if (key !== null) {
            return new Promise((resolve, reject) => {
                const request = store.get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        } else {
            return new Promise((resolve, reject) => {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        }
    },

    async loadOfflineData() {
        // Try to load from API first if online
        if (this.isOnline) {
            try {
                // Load products from API
                products = await APIService.fetchProducts();
                await this.saveToIndexedDB('products', products);
                renderProducts();

                // Load sales from API
                sales = await APIService.fetchSales();
                await this.saveToIndexedDB('sales', sales);
            } catch (error) {
                console.error('Failed to load from API, using cached data:', error);
                // Fall back to IndexedDB
                const savedProducts = await this.getFromIndexedDB('products');
                if (savedProducts.length > 0) {
                    products = savedProducts;
                    renderProducts();
                }

                const savedSales = await this.getFromIndexedDB('sales');
                if (savedSales.length > 0) {
                    sales = savedSales;
                }
            }
        } else {
            // Load from IndexedDB if offline
            const savedProducts = await this.getFromIndexedDB('products');
            if (savedProducts.length > 0) {
                products = savedProducts;
                renderProducts();
            }

            const savedSales = await this.getFromIndexedDB('sales');
            if (savedSales.length > 0) {
                sales = savedSales;
            }
        }
    },

    async saveOrderOffline(order) {
        if (!this.isOnline) {
            const pendingOrder = {
                id: order.id.toString(),
                fecha: order.fecha,
                items: order.items,
                total: order.total,
                amountReceived: order.amountReceived,
                change: order.change
            };

            await this.saveToIndexedDB('pendingOrders', pendingOrder);
            this.showNotification('Pedido guardado localmente. Se sincronizará cuando haya conexión.');

            // Register for background sync
            this.registerBackgroundSync();

            return true;
        }
        return false;
    },

    async syncPendingData() {
        if (!this.isOnline || !this.db) return;

        try {
            const pendingOrders = await this.getFromIndexedDB('pendingOrders');

            if (pendingOrders.length > 0) {
                try {
                    // Sync all pending orders to API
                    const syncResult = await APIService.syncSales(pendingOrders);
                    console.log('Sync result:', syncResult);

                    // Clear pending orders
                    const transaction = this.db.transaction(['pendingOrders'], 'readwrite');
                    const store = transaction.objectStore('pendingOrders');

                    for (const order of pendingOrders) {
                        store.delete(order.id);
                    }

                    // Reload sales from API
                    sales = await APIService.fetchSales();
                    await this.saveToIndexedDB('sales', sales);
                    renderSales();

                    this.showNotification(`${syncResult.synced} pedidos sincronizados correctamente.`);
                } catch (error) {
                    console.error('Error syncing to API:', error);
                    this.showNotification('Error al sincronizar pedidos. Reintentando más tarde.');
                }
            }
        } catch (error) {
            console.error('Error in syncPendingData:', error);
        }
    },

    showNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 60px;
            right: 20px;
            background: #333;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    },

    // Register for background sync
    registerBackgroundSync() {
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
            navigator.serviceWorker.ready.then(registration => {
                return registration.sync.register('sync-orders');
            }).catch(error => {
                console.log('Background sync registration failed:', error);
            });
        }
    }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded');
    initializeApp();
});

async function initializeApp() {
    console.log('Initializing app');

    // Initialize offline support first
    if (typeof OfflineManager !== 'undefined' && OfflineManager.init) {
        OfflineManager.init();
    }

    // Load initial data
    await loadInitialData();

    renderProducts();
    renderOrder();
    showLoginView();
    bindEventListeners();
}

function bindEventListeners() {
    console.log('Binding event listeners');
    
    // Employee View Events
    const logoutBtn = document.getElementById('admin-access-btn');
    const registerSaleBtn = document.getElementById('register-sale-btn');
    const cancelOrderBtn = document.getElementById('cancel-order-btn');
    
    if (logoutBtn) {
        logoutBtn.onclick = function(e) {
            console.log('Admin access button clicked');
            e.preventDefault();
            performLogout();
        };
    }
    
    if (registerSaleBtn) {
        registerSaleBtn.onclick = function(e) {
            e.preventDefault();
            registerSale();
        };
    }
    
    // Login Form Events
    const loginSubmitBtn = document.getElementById('login-submit-btn');
    const loginBtn = document.getElementById('login-btn');
    const calcAmountReceived = document.getElementById('calc-amount-received');

    console.log('Login buttons found:', {
        loginSubmitBtn: !!loginSubmitBtn,
        loginBtn: !!loginBtn,
        loginSubmitBtnElement: loginSubmitBtn,
        loginBtnElement: loginBtn
    });

    if (loginSubmitBtn) {
        loginSubmitBtn.onclick = () => {
            console.log('loginSubmitBtn clicked!');
            handleLogin();
        };
        console.log('Bound loginSubmitBtn');
    }
    if (loginBtn) {
        loginBtn.onclick = () => {
            console.log('loginBtn clicked!');
            handleLogin();
        };
        loginBtn.addEventListener('click', () => {
            console.log('loginBtn clicked via addEventListener!');
            handleLogin();
        });
        console.log('Bound loginBtn');
    }
    if (calcAmountReceived) {
        calcAmountReceived.oninput = () => updatePaymentCalculator();
        calcAmountReceived.onkeypress = function(e) {
            if (e.key === 'Enter') {
                registerSale();
            }
        };
    }
    
    if (cancelOrderBtn) {
        cancelOrderBtn.onclick = function(e) {
            e.preventDefault();
            cancelOrder();
        };
    }

    // Admin Navigation Events
    const backToSalesBtn = document.getElementById('back-to-sales-btn');
    const manageDishesBtn = document.getElementById('manage-dishes-btn');
    const todayReportBtn = document.getElementById('today-report-btn');
    const periodReportsBtn = document.getElementById('period-reports-btn');
    const backToAdminMenuBtn = document.getElementById('back-to-admin-menu-btn');
    const backToAdminMenuReportsBtn = document.getElementById('back-to-admin-menu-reports-btn');
    const addNewProductBtn = document.getElementById('add-new-product-btn');
    
    if (backToSalesBtn) backToSalesBtn.onclick = () => showEmployeeView();
    if (manageDishesBtn) manageDishesBtn.onclick = () => showManageDishes();
    if (todayReportBtn) todayReportBtn.onclick = () => showReports('today', 'today');
    if (periodReportsBtn) periodReportsBtn.onclick = () => showReports('week', 'weekMonth');
    if (backToAdminMenuBtn) backToAdminMenuBtn.onclick = () => showAdminMenu();
    if (backToAdminMenuReportsBtn) backToAdminMenuReportsBtn.onclick = () => showAdminMenu();
    if (addNewProductBtn) addNewProductBtn.onclick = () => showProductModal();

    // Report Period Events
    const todayBtn = document.getElementById('today-btn');
    const weekBtn = document.getElementById('week-btn');
    const monthBtn = document.getElementById('month-btn');
    const printReportBtn = document.getElementById('print-report-btn');
    
    if (todayBtn) todayBtn.onclick = () => switchReportPeriod('today');
    if (weekBtn) weekBtn.onclick = () => switchReportPeriod('week');
    if (monthBtn) monthBtn.onclick = () => switchReportPeriod('month');
    if (printReportBtn) printReportBtn.onclick = () => printReport();

    // Modal Events
    const cancelLoginBtn = document.getElementById('cancel-login-btn');
    const saveProductBtn = document.getElementById('save-product-btn');
    const cancelProductBtn = document.getElementById('cancel-product-btn');
    const productImageInput = document.getElementById('product-image');

    if (cancelLoginBtn) cancelLoginBtn.onclick = () => hidePasswordModal();
    if (saveProductBtn) saveProductBtn.onclick = () => saveProduct();
    if (cancelProductBtn) cancelProductBtn.onclick = () => hideProductModal();
    if (productImageInput) {
        productImageInput.onchange = function() {
            previewImage(this);
        };
    }

    // Close modals on backdrop click
    const passwordModal = document.getElementById('password-modal');
    const productModal = document.getElementById('product-modal');
    
    if (passwordModal) {
        passwordModal.onclick = function(e) {
            if (e.target === passwordModal) hidePasswordModal();
        };
    }
    
    if (productModal) {
        productModal.onclick = function(e) {
            if (e.target === productModal) hideProductModal();
        };
    }

    // Enter key for password
    const adminPasswordInput = document.getElementById('admin-password');
    if (adminPasswordInput) {
        adminPasswordInput.onkeypress = function(e) {
            if (e.key === 'Enter') {
                handleLogin();
            }
        };
    }
}

// Product Management
function renderProducts() {
    console.log('Rendering products');
    const productsGrid = document.getElementById('products-grid');
    const additionalsGrid = document.getElementById('additionals-grid');
    
    if (!productsGrid || !additionalsGrid) {
        console.error('Product grids not found');
        return;
    }
    
    productsGrid.innerHTML = '';
    additionalsGrid.innerHTML = '';

    products.forEach(product => {
        const productCard = createProductCard(product);
        
        if (product.tipo === 'adicional') {
            additionalsGrid.appendChild(productCard);
        } else {
            productsGrid.appendChild(productCard);
        }
    });
    
    console.log('Products rendered successfully');
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <img src="${product.imagen_url}" alt="${product.nombre}" class="product-image" onerror="this.style.display='none'">
        <div class="product-name">${product.nombre}</div>
        <div class="product-price">$${formatPrice(product.precio)}</div>
        <button class="btn btn--primary add-btn" onclick="addToOrder(${product.id})">Agregar</button>
    `;
    
    return card;
}

function renderOrder() {
    console.log('Rendering order');
    const orderItems = document.getElementById('order-items');
    const totalAmount = document.getElementById('total-amount');
    
    if (!orderItems || !totalAmount) {
        console.error('Order elements not found');
        return;
    }
    
    console.log('Current order:', currentOrder);
    
    if (currentOrder.length === 0) {
        orderItems.innerHTML = '<p class="empty-order">No hay productos en el pedido</p>';
        totalAmount.textContent = '0';
        return;
    }
    
    orderItems.innerHTML = '';
    let total = 0;
    
    currentOrder.forEach(item => {
        const itemTotal = item.precio * item.quantity;
        total += itemTotal;
        
        const itemElement = document.createElement('div');
        itemElement.className = 'order-item';
        itemElement.innerHTML = `
            <div class="item-info">
                <div class="item-name">${item.quantity} x ${item.nombre}</div>
                <div class="item-price">$${formatPrice(itemTotal)}</div>
            </div>
            <div class="quantity-controls">
                <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                <span class="quantity">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
            </div>
        `;
        
        orderItems.appendChild(itemElement);
    });
    
    updatePaymentCalculator();
    totalAmount.textContent = formatPrice(total);
    console.log('Order rendered successfully, total:', total);
}

async function registerSale() {
    console.log('Registering sale');
    if (currentOrder.length === 0) {
        alert('No hay productos en el pedido para cobrar');
        return;
    }

    const calcAmountReceived = document.getElementById('calc-amount-received');
    const received = parseInt(calcAmountReceived ? calcAmountReceived.value : '0') || 0;
    const total = currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0);

    if (received < total) {
        alert('El monto recibido es insuficiente. Total: $' + formatPrice(total));
        return;
    }

    // Clear the amount received field before processing
    if (calcAmountReceived) {
        calcAmountReceived.value = '';
    }

    const sale = {
        fecha: new Date(),
        items: [...currentOrder],
        total: total,
        amountReceived: received,
        change: received - total
    };

    try {
        // Try to save to API first
        const savedSale = await APIService.createSale(sale);
        console.log('Sale saved to API:', savedSale);

        // Add to local sales array
        sales.unshift(savedSale);
        currentOrder = [];

        // Calculator already cleared above

        renderOrder();
        renderSales();

        // Show minimal success message
        showSuccessNotification(sale);

        // Print ticket automatically after successful sale
        setTimeout(() => {
            // Print ticket disabled - remove this line to enable auto print
            printTicket(savedSale);
        }, 1000);

        // Save to IndexedDB for offline persistence
        if (OfflineManager) {
            await OfflineManager.saveToIndexedDB('sales', savedSale);
        }
    } catch (error) {
        console.error('Error saving sale to API:', error);

        // If API fails, save offline
        if (OfflineManager && !OfflineManager.isOnline) {
            const savedOffline = await OfflineManager.saveOrderOffline(sale);
            if (savedOffline) {
                // Sale saved offline, add to local sales array
                sales.push({...sale, id: Date.now()});
                console.log('Sale saved offline:', sale);
                currentOrder = [];
                renderOrder();

                // Calculator already cleared above

                // Show minimal success message
                showSuccessNotification(sale);

                // Print ticket automatically after successful offline sale
                setTimeout(() => {
                    printTicket(sale);
                }, 1000);
            }
        } else {
            alert('Error al guardar la venta. Por favor intente nuevamente.');
        }
    }
}

// Show success notification without blocking
function showSuccessNotification(sale) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
        font-size: 20px;
    `;

    let message = `¡Venta registrada! Total: $${formatPrice(sale.total)}`;
    if (sale.change > 0) {
        message += `\nCambio: $${formatPrice(sale.change)}`;
    }

    notification.innerHTML = message.replace('\n', '<br>');
    document.body.appendChild(notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

function cancelOrder() {
    if (currentOrder.length === 0) return;
    
    if (confirm('¿Está segura que quiere cancelar este pedido?')) {
        currentOrder = [];
    updatePaymentCalculator();
        renderOrder();
    }
}

// View Management
function showEmployeeView() {
    console.log('Showing employee view');
    const loginView = document.getElementById('login-view');
    const employeeView = document.getElementById('employee-view');
    const adminView = document.getElementById('admin-view');

    console.log('Elements found:', {
        loginView: !!loginView,
        employeeView: !!employeeView,
        adminView: !!adminView
    });

    if (loginView) {
        loginView.classList.add('hidden');
        console.log('Login view hidden');
    }
    if (employeeView) {
        employeeView.classList.remove('hidden');
        console.log('Employee view shown');
    }
    if (adminView) adminView.classList.add('hidden');
}

function showAdminView() {
    console.log('Showing admin view');
    const loginView = document.getElementById('login-view');
    const employeeView = document.getElementById('employee-view');
    const adminView = document.getElementById('admin-view');

    console.log('Admin view elements found:', {
        loginView: !!loginView,
        employeeView: !!employeeView,
        adminView: !!adminView
    });

    if (loginView) {
        loginView.classList.add('hidden');
        console.log('Login view hidden');
    }
    if (employeeView) employeeView.classList.add('hidden');
    if (adminView) {
        adminView.classList.remove('hidden');
        console.log('Admin view shown');
    }
    showAdminMenu();
}

function showAdminMenu() {
    const adminMenu = document.getElementById('admin-menu');
    const manageDishes = document.getElementById('manage-dishes');
    const reportsSection = document.getElementById('reports-section');
    
    if (adminMenu) adminMenu.classList.remove('hidden');
    if (manageDishes) manageDishes.classList.add('hidden');
    if (reportsSection) reportsSection.classList.add('hidden');
}

function showManageDishes() {
    const adminMenu = document.getElementById('admin-menu');
    const manageDishes = document.getElementById('manage-dishes');
    const reportsSection = document.getElementById('reports-section');
    
    if (adminMenu) adminMenu.classList.add('hidden');
    if (manageDishes) manageDishes.classList.remove('hidden');
    if (reportsSection) reportsSection.classList.add('hidden');
    renderDishesManagement();
}

function showReports(period = 'today', reportType = 'today') {
    const adminMenu = document.getElementById('admin-menu');
    const manageDishes = document.getElementById('manage-dishes');
    const reportsSection = document.getElementById('reports-section');

    if (adminMenu) adminMenu.classList.add('hidden');
    if (manageDishes) manageDishes.classList.add('hidden');
    if (reportsSection) reportsSection.classList.remove('hidden');

    // Configure report based on type
    configureReportView(reportType);
    switchReportPeriod(period);
}

function configureReportView(reportType) {
    const todayBtn = document.getElementById('today-btn');
    const weekBtn = document.getElementById('week-btn');
    const monthBtn = document.getElementById('month-btn');
    const reportTitle = document.querySelector('.report-period strong');
    const reportsTitle = document.getElementById('reports-title');

    if (reportType === 'today') {
        // Ventas de Hoy - mostrar solo botón Hoy
        if (todayBtn) todayBtn.style.display = 'inline-block';
        if (weekBtn) weekBtn.style.display = 'none';
        if (monthBtn) monthBtn.style.display = 'none';
        if (reportTitle) reportTitle.textContent = 'Hoy';
        if (reportsTitle) reportsTitle.textContent = 'Ventas de Hoy';
    } else if (reportType === 'weekMonth') {
        // Ventas Semana y Mes - mostrar botones Semana y Mes
        if (todayBtn) todayBtn.style.display = 'none';
        if (weekBtn) weekBtn.style.display = 'inline-block';
        if (monthBtn) monthBtn.style.display = 'inline-block';
        if (reportTitle) reportTitle.textContent = 'Esta Semana';
        if (reportsTitle) reportsTitle.textContent = 'Ventas Semana y Mes';
    }
}

// Login System
function showLoginView() {
    console.log('Showing login view');
    const loginView = document.getElementById('login-view');
    const employeeView = document.getElementById('employee-view');
    const adminView = document.getElementById('admin-view');

    if (loginView) loginView.classList.remove('hidden');
    if (employeeView) employeeView.classList.add('hidden');
    if (adminView) adminView.classList.add('hidden');
}

function performLogout() {
    console.log('Performing logout');
    currentUser = null;
    showLoginView();
}

function handleLogin() {
    console.log('Login attempt');
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');

    if (!usernameInput || !passwordInput) {
        console.log('Login inputs not found');
        return;
    }

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    console.log('Credentials:', { username, passwordLength: password.length });

    if (!username || !password) {
        alert('Por favor escriba su usuario y contraseña');
        return;
    }

    const user = USERS[username];
    if (!user || user.password !== password) {
        console.log('Login failed: Invalid credentials');
        alert('Usuario o contraseña incorrectos');
        passwordInput.value = '';
        passwordInput.focus();
        return;
    }

    currentUser = { username: username, role: user.role };
    console.log('Login successful:', currentUser);

    if (user.role === 'admin') {
        showAdminView();
    } else {
        showEmployeeView();
    }
}

function handlePaymentMethodChange(method) {
    console.log('Payment method changed to:', method);

    const cashFields = document.getElementById('cash-payment-fields');
    const otherFields = document.getElementById('other-payment-fields');
    const selectedMethodName = document.getElementById('selected-method-name');

    // Method names for display
    const methodNames = {
        'efectivo': 'efectivo',
        'tarjeta': 'tarjeta',
        'nequi': 'Nequi',
        'daviplata': 'Daviplata'
    };

    if (method === 'efectivo') {
        // Show cash fields, hide other fields
        cashFields.style.display = 'block';
        otherFields.style.display = 'none';
        console.log('Showing cash payment fields');
    } else {
        // Hide cash fields, show other fields
        cashFields.style.display = 'none';
        otherFields.style.display = 'block';
        if (selectedMethodName) {
            selectedMethodName.textContent = methodNames[method] || method;
        }
        console.log('Showing other payment fields for:', method);
    }
}

function fillLogin(username, password) {
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');
    
    if (usernameInput) usernameInput.value = username;
    if (passwordInput) passwordInput.value = password;
}

function updatePaymentCalculator() {
    const calcTotalAmount = document.getElementById('calc-total-amount');
    const calcAmountReceived = document.getElementById('calc-amount-received');
    const calcChangeRow = document.getElementById('calc-change-row');
    const calcChangeAmount = document.getElementById('calc-change-amount');
    
    if (!calcTotalAmount || !calcAmountReceived || !calcChangeRow || !calcChangeAmount) return;
    
    const total = currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0);
    const received = parseInt(calcAmountReceived.value) || 0;
    
    calcTotalAmount.textContent = formatPrice(total);
    
    if (received > 0) {
        const change = received - total;
        calcChangeAmount.textContent = formatPrice(Math.max(0, change));
        calcChangeRow.style.display = 'flex';
    } else {
        calcChangeRow.style.display = 'none';
    }
}

function loadDishesGrid() {
    const dishesGrid = document.getElementById('dishes-grid');
    if (!dishesGrid) return;

    dishesGrid.innerHTML = '';

    products.forEach(product => {
        const dishCard = document.createElement('div');
        dishCard.className = 'dish-card';
        dishCard.innerHTML = `
            <img src="${product.imagen_url}" alt="${product.nombre}" onerror="this.style.display='none'">
            <div class="dish-info">
                <div class="dish-name">${product.nombre}</div>
                <div class="dish-price">$${formatPrice(product.precio)}</div>
            </div>
            <div class="dish-actions">
                <button class="btn btn--sm edit-btn" onclick="editProduct(${product.id})">✏️ CAMBIAR</button>
                <button class="btn btn--sm delete-btn" onclick="deleteProduct(${product.id})">🗑️ QUITAR</button>
            </div>
        `;
        
        dishesGrid.appendChild(dishCard);
    });
}

function showProductModal(product = null) {
    const modal = document.getElementById('product-modal');
    const title = document.getElementById('product-modal-title');
    const nameInput = document.getElementById('product-name');
    const priceInput = document.getElementById('product-price');
    const imageInput = document.getElementById('product-image');
    const imagePreview = document.getElementById('image-preview');

    if (!modal || !title || !nameInput || !priceInput || !imageInput) {
        console.error('Product modal elements not found');
        return;
    }

    if (product) {
        title.textContent = 'CAMBIAR PRODUCTO';
        nameInput.value = product.nombre;
        priceInput.value = product.precio;

        // Mostrar imagen existente si hay una
        if (product.imagen_url && !product.imagen_url.includes('unsplash')) {
            imagePreview.innerHTML = `<img src="${product.imagen_url}" style="max-width: 200px; max-height: 150px; border-radius: 8px;">`;
        } else {
            imagePreview.innerHTML = '';
        }
    } else {
        title.textContent = 'AGREGAR NUEVO PRODUCTO';
        nameInput.value = '';
        priceInput.value = '';
        imageInput.value = '';
        imagePreview.innerHTML = '';
        editingProductId = null;
    }

    modal.classList.remove('hidden');
    nameInput.focus();
}

function hideProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) {
        modal.classList.add('hidden');
        editingProductId = null;
    }
}

async function saveProduct() {
    const nameInput = document.getElementById('product-name');
    const priceInput = document.getElementById('product-price');
    const imageInput = document.getElementById('product-image');
    const imagePreview = document.getElementById('image-preview');

    if (!nameInput || !priceInput || !imageInput) return;

    const nombre = nameInput.value.trim();
    const precio = parseInt(priceInput.value);

    if (!nombre || !precio || precio <= 0) {
        alert('¡Por favor escriba el nombre del producto y el precio!\n\nEjemplo:\nNombre: Bandeja Paisa\nPrecio: 25000');
        return;
    }

    try {
        let imagen_url = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop";

        // Si hay un archivo de imagen seleccionado, procesarlo
        if (imageInput.files && imageInput.files[0]) {
            const imageFile = imageInput.files[0];
            imagen_url = await resizeAndConvertImage(imageFile);
        }

        if (editingProductId) {
            // Edit existing product
            const productData = {
                nombre: nombre,
                precio: precio,
                imagen_url: imagen_url,
                tipo: 'plato'
            };

            const updatedProduct = await APIService.updateProduct(editingProductId, productData);

            // Update in local array
            const productIndex = products.findIndex(p => p.id === editingProductId);
            if (productIndex !== -1) {
                products[productIndex] = updatedProduct;
            }

            // Update in IndexedDB
            if (OfflineManager && OfflineManager.db) {
                await OfflineManager.saveToIndexedDB('products', updatedProduct);
            }

            alert('Producto actualizado correctamente.');
        } else {
            // Add new product
            const newProduct = {
                nombre: nombre,
                precio: precio,
                imagen_url: imagen_url,
                tipo: 'plato'
            };

            const savedProduct = await APIService.createProduct(newProduct);
            products.push(savedProduct);

            // Save to IndexedDB
            if (OfflineManager && OfflineManager.db) {
                await OfflineManager.saveToIndexedDB('products', savedProduct);
            }

            alert('Producto agregado correctamente.');
        }

        hideProductModal();
        renderDishesManagement();
        renderProducts();
    } catch (error) {
        console.error('Error saving product:', error);
        alert('Error al guardar el producto. Por favor intente nuevamente.');
    }
}

// Función para redimensionar y convertir imagen a base64
async function resizeAndConvertImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                // Calcular nuevas dimensiones manteniendo la proporción
                const maxWidth = 300;
                const maxHeight = 200;
                let { width, height } = img;

                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }

                if (height > maxHeight) {
                    width = (width * maxHeight) / height;
                    height = maxHeight;
                }

                canvas.width = width;
                canvas.height = height;

                // Dibujar imagen redimensionada
                ctx.drawImage(img, 0, 0, width, height);

                // Convertir a base64 con buena calidad
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                resolve(dataUrl);
            };
            img.onerror = reject;
            img.src = event.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Función para previsualizar imagen al seleccionar
function previewImage(input) {
    const preview = document.getElementById('image-preview');
    if (!preview) return;

    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" style="max-width: 200px; max-height: 150px; border-radius: 8px; border: 2px solid #ddd;">`;
        };
        reader.readAsDataURL(input.files[0]);
    } else {
        preview.innerHTML = '';
    }
}

// Reports
async function switchReportPeriod(period) {
    const periodButtons = document.querySelectorAll('.period-btn');
    const currentPeriodElement = document.getElementById('current-period');

    if (!currentPeriodElement) return;

    // Update button states
    periodButtons.forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`${period}-btn`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update period text with Spanish formatting
    const now = new Date();
    const periodTexts = {
        'today': `Hoy (${now.toLocaleDateString('es-ES', {
            weekday: 'long',
            day: 'numeric',
            month: 'long'
        })})`,
        'week': 'Esta Semana',
        'month': 'Este Mes'
    };

    currentPeriodElement.textContent = periodTexts[period];

    // Load sales for selected period
    try {
        sales = await APIService.fetchSales(period);
        generateReport(period);
    } catch (error) {
        console.error('Error loading sales for report:', error);
        // Try to load from IndexedDB as fallback
        if (OfflineManager && OfflineManager.db) {
            const savedSales = await OfflineManager.getFromIndexedDB('sales');
            // Filter by period locally
            let filteredSales = savedSales;

            if (period === 'today') {
                filteredSales = savedSales.filter(sale => {
                    const saleDate = new Date(sale.fecha);
                    return saleDate.toDateString() === now.toDateString();
                });
            } else if (period === 'week') {
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filteredSales = savedSales.filter(sale => {
                    const saleDate = new Date(sale.fecha);
                    return saleDate >= weekAgo;
                });
            } else if (period === 'month') {
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                filteredSales = savedSales.filter(sale => {
                    const saleDate = new Date(sale.fecha);
                    return saleDate >= monthAgo;
                });
            }

            sales = filteredSales;
            generateReport(period);
        }
    }
}

function generateReport(period) {
    const salesTotal = document.getElementById('sales-total');
    const summaryList = document.getElementById('products-summary-list');
    
    if (!salesTotal || !summaryList) return;
    
    // Filter sales based on period
    const now = new Date();
    let filteredSales = sales;
    
    if (period === 'today') {
        filteredSales = sales.filter(sale => {
            const saleDate = new Date(sale.fecha);
            return saleDate.toDateString() === now.toDateString();
        });
    } else if (period === 'week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        weekStart.setHours(0, 0, 0, 0);
        filteredSales = sales.filter(sale => new Date(sale.fecha) >= weekStart);
    } else if (period === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredSales = sales.filter(sale => new Date(sale.fecha) >= monthStart);
    }
    
    // Calculate totals
    const total = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
    salesTotal.textContent = formatPrice(total);
    
    // Generate product summary
    const productSummary = {};
    
    filteredSales.forEach(sale => {
        sale.items.forEach(item => {
            if (productSummary[item.nombre]) {
                productSummary[item.nombre] += item.quantity;
            } else {
                productSummary[item.nombre] = item.quantity;
            }
        });
    });
    
    // Render summary
    if (Object.keys(productSummary).length === 0) {
        summaryList.innerHTML = '<p>No hay ventas registradas para este período</p>';
    } else {
        summaryList.innerHTML = '';
        Object.entries(productSummary).forEach(([productName, quantity]) => {
            const summaryItem = document.createElement('div');
            summaryItem.className = 'summary-item';
            summaryItem.innerHTML = `
                <span>${productName}</span>
                <span>${quantity} unidades</span>
            `;
            summaryList.appendChild(summaryItem);
        });
    }
}


// Render sales data in the reports section
function renderSales() {
    const activeBtn = document.querySelector(".period-btn.active");
    if (!activeBtn) return;

    const period = activeBtn.id.replace("-btn", "");
    generateReport(period);
}

function printReport() {
    const activeBtn = document.querySelector('.period-btn.active');
    const currentPeriodElement = document.getElementById('current-period');
    const salesTotal = document.getElementById('sales-total');
    
    if (!activeBtn || !currentPeriodElement || !salesTotal) return;
    
    const period = activeBtn.textContent;
    const total = salesTotal.textContent;
    const currentPeriod = currentPeriodElement.textContent;
    
    // Create print content
    let printContent = `
        <h1>Reporte de Ventas - ${currentPeriod}</h1>
        <h2>Ventas Totales: $${total}</h2>
        <h3>Resumen de Productos Vendidos:</h3>
    `;
    
    const summaryItems = document.querySelectorAll('.summary-item');
    if (summaryItems.length > 0) {
        summaryItems.forEach(item => {
            const spans = item.querySelectorAll('span');
            if (spans.length >= 2) {
                printContent += `<p>${spans[0].textContent}: ${spans[1].textContent}</p>`;
            }
        });
    } else {
        printContent += '<p>No hay ventas registradas para este período</p>';
    }
    
    printContent += `
        <br>
        <p style="font-size: 12px; color: #000;">
            Reporte generado el ${new Date().toLocaleDateString('es-ES', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })}
        </p>
    `;
    
    // Open print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Reporte de Ventas - ${currentPeriod}</title>
            <style>
                body {
                    font-family: 'Courier New', monospace;
                    font-size: 16px;
                    line-height: 1.1;
                    width: 224px;
                    max-width: 224px;
                    font-weight: bold;
                }
                h1 { 
                    color: #333; 
                    text-align: center;
                    border-bottom: 2px solid #21808d;
                    padding-bottom: 10px;
                }
                h2 { 
                    font-size: 24px; 
                    margin: 20px 0; 
                    color: #21808d;
                    text-align: center;
                    background: #f2f2f2;
                    padding: 15px;
                    border-radius: 8px;
                }
                h3 { 
                    color: #333; 
                    margin-top: 30px;
                    margin-bottom: 15px;
                }
                p { 
                    margin: 8px 0; 
                    line-height: 1.5;
                }
                @media print {
                body {
                    font-family: 'Courier New', monospace;
                    font-size: 16px;
                    line-height: 1.1;
                    width: 224px;
                    max-width: 224px;
                    font-weight: bold;
                }
            </style>
        </head>
        <body>${printContent}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Utility Functions
function formatPrice(price) {
    return new Intl.NumberFormat('es-CO').format(price);
}

function getPaymentMethodDisplay(method) {
    const methodNames = {
        'efectivo': '💵 Efectivo',
        'tarjeta': '💳 Tarjeta',
        'nequi': '📱 Nequi',
        'daviplata': '💸 Daviplata'
    };
    return methodNames[method] || method;
}
// Payment System Functions
function showPaymentModal() {
    console.log('Showing payment modal');
    if (currentOrder.length === 0) {
        alert('No hay productos en el pedido para cobrar');
        return;
    }
    
    const modal = document.getElementById('payment-modal');
    const paymentTotal = document.getElementById('payment-total');
    const amountReceived = document.getElementById('amount-received');
    const paymentMethod = document.getElementById('payment-method');

    if (!modal || !paymentTotal || !amountReceived || !paymentMethod) {
        console.error('Payment modal elements not found');
        return;
    }

    const total = currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0);
    paymentTotal.textContent = formatPrice(total);
    amountReceived.value = '';

    // Reset to cash payment by default
    paymentMethod.value = 'efectivo';
    handlePaymentMethodChange('efectivo');

    // Hide change info initially
    const changeInfo = document.getElementById('change-info');
    if (changeInfo) {
        changeInfo.style.display = 'none';
    }
    
    modal.classList.remove('hidden');
    amountReceived.focus();
}

function hidePaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Success Modal Functions
function showSuccessModal(sale) {
    const modal = document.getElementById('payment-success-modal');
    const paymentMethodElement = document.getElementById('success-payment-method');
    const totalAmountElement = document.getElementById('success-total-amount');
    const changeInfoElement = document.getElementById('success-change-info');
    const changeAmountElement = document.getElementById('success-change-amount');
    const referenceInfoElement = document.getElementById('success-reference-info');
    const referenceElement = document.getElementById('success-reference');

    if (!modal) return;

    // Method names for display
    const methodNames = {
        'efectivo': '💵 Efectivo',
        'tarjeta': '💳 Tarjeta',
        'nequi': '📱 Nequi',
        'daviplata': '💸 Daviplata'
    };

    // Populate payment details
    paymentMethodElement.textContent = methodNames[sale.paymentMethod] || sale.paymentMethod;
    totalAmountElement.textContent = formatPrice(sale.total);

    // Show change info for cash payments
    if (sale.paymentMethod === 'efectivo' && sale.change > 0) {
        changeInfoElement.style.display = 'flex';
        changeAmountElement.textContent = formatPrice(sale.change);
    } else {
        changeInfoElement.style.display = 'none';
    }

    // Show reference info for digital payments
    if (sale.paymentReference && sale.paymentReference.trim()) {
        referenceInfoElement.style.display = 'flex';
        referenceElement.textContent = sale.paymentReference;
    } else {
        referenceInfoElement.style.display = 'none';
    }

    // Show modal
    modal.classList.remove('hidden');
}

function hideSuccessModal() {
    const modal = document.getElementById('payment-success-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

function calculateChange() {
    const amountReceived = document.getElementById('amount-received');
    const changeInfo = document.getElementById('change-info');
    const changeTotal = document.getElementById('change-total');
    const changeBreakdown = document.getElementById('change-breakdown');
    
    if (!amountReceived || !changeInfo || !changeTotal || !changeBreakdown) return;
    
    const total = currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0);
    const received = parseInt(amountReceived.value) || 0;
    
    if (received >= total) {
        const change = received - total;
        changeTotal.textContent = formatPrice(change);
        
        // Calculate change breakdown
        const breakdown = calculateChangeBreakdown(change);
        changeBreakdown.innerHTML = breakdown;
        
        changeInfo.style.display = 'block';
    } else {
        changeInfo.style.display = 'none';
    }
}

function calculateChangeBreakdown(change) {
    const denominations = [
        { value: 50000, name: '50.000' },
        { value: 20000, name: '20.000' },
        { value: 10000, name: '10.000' },
        { value: 5000, name: '5.000' },
        { value: 2000, name: '2.000' },
        { value: 1000, name: '1.000' },
        { value: 500, name: '500' },
        { value: 200, name: '200' },
        { value: 100, name: '100' },
        { value: 50, name: '50' }
    ];
    
    let breakdown = '';
    let remaining = change;
    
    denominations.forEach(denom => {
        const count = Math.floor(remaining / denom.value);
        if (count > 0) {
            breakdown += `
                <div class="change-breakdown-item">
                    <span>${count} x $${denom.name}</span>
                    <span>$${formatPrice(count * denom.value)}</span>
                </div>
            `;
            remaining = remaining % denom.value;
        }
    });
    
    if (remaining > 0) {
        breakdown += `
            <div class="change-breakdown-item">
                <span>Faltante:</span>
                <span style="color: var(--color-error)">$${formatPrice(remaining)}</span>
            </div>
        `;
    }
    
    return breakdown;
}

function confirmPayment() {
    const paymentMethod = document.getElementById('payment-method');
    const amountReceived = document.getElementById('amount-received');
    const paymentReference = document.getElementById('payment-reference');

    if (!paymentMethod) return;

    const total = currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0);

    // Validate based on payment method
    if (paymentMethod.value === 'efectivo') {
        if (!amountReceived) return;
        const received = parseInt(amountReceived.value) || 0;
        if (received < total) {
            alert('El monto recibido es insuficiente');
            return;
        }
    }

    // Create sale with payment info
    const sale = {
        fecha: new Date(),
        items: [...currentOrder],
        total: total,
        amountReceived: paymentMethod.value === 'efectivo' ? parseInt(amountReceived.value) || 0 : total,
        change: paymentMethod.value === 'efectivo' ? (parseInt(amountReceived.value) || 0) - total : 0,
        paymentMethod: paymentMethod.value,
        paymentReference: paymentReference ? paymentReference.value : null
    };

    // Show success modal with payment details
    showSuccessModal(sale);

    // Close payment modal
    hidePaymentModal();

    // Process the sale using registerSale logic
    setTimeout(async () => {
        try {
            // Try to save to API first
            const savedSale = await APIService.createSale(sale);
            console.log('Sale saved to API:', savedSale);

            // Add to local sales array
            sales.unshift(savedSale);
            currentOrder = [];

            // Clear calculator
            if (amountReceived) amountReceived.value = '';

            renderOrder();
            renderSales();

            // Show minimal success message
            showSuccessNotification(savedSale);

            // Print ticket automatically
            // Print ticket disabled - remove this line to enable auto print
            printTicket(savedSale);

            // Save to IndexedDB for offline persistence
            if (OfflineManager) {
                await OfflineManager.saveToIndexedDB('sales', savedSale);
            }
        } catch (error) {
            console.error('Error saving sale to API:', error);

            // If API fails, save offline
            if (OfflineManager && !OfflineManager.isOnline) {
                const savedOffline = await OfflineManager.saveOrderOffline(sale);
                if (savedOffline) {
                    // Sale saved offline, add to local sales array
                    sales.push({...sale, id: Date.now()});
                    console.log('Sale saved offline:', sale);
                    currentOrder = [];
                    renderOrder();

                    // Clear calculator
                    if (amountReceived) amountReceived.value = '';

                    // Show minimal success message
                    showSuccessNotification(sale);

                    // Print ticket
                    printTicket(sale);
                }
            } else {
                alert('Error al guardar la venta. Por favor intente nuevamente.');
            }
        }
    }, 500);
}

// Enhanced Reports with Daily Balance
function generateReport(period) {
    const salesTotal = document.getElementById('sales-total');
    const summaryList = document.getElementById('products-summary-list');
    const salesCount = document.getElementById('sales-count');
    const paymentMethodsSummary = document.getElementById('payment-methods-summary');
    const bestSeller = document.getElementById('best-seller');
    const averageSale = document.getElementById('average-sale');
    const dailyTotal = document.getElementById('daily-total');
    
    if (!salesTotal || !summaryList) return;
    
    // Filter sales based on period
    const now = new Date();
    let filteredSales = sales;
    
    if (period === 'today') {
        filteredSales = sales.filter(sale => {
            const saleDate = new Date(sale.fecha);
            return saleDate.toDateString() === now.toDateString();
        });
    } else if (period === 'week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        weekStart.setHours(0, 0, 0, 0);
        filteredSales = sales.filter(sale => new Date(sale.fecha) >= weekStart);
    } else if (period === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredSales = sales.filter(sale => new Date(sale.fecha) >= monthStart);
    }
    
    // Calculate totals
    const total = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
    salesTotal.textContent = formatPrice(total);
    
    // Calculate daily balance metrics
    if (period === 'today') {
        updateDailyBalance(filteredSales);
    }

    // Generate product summary
    const productSummary = {};

    filteredSales.forEach(sale => {
        sale.items.forEach(item => {
            if (productSummary[item.nombre]) {
                productSummary[item.nombre] += item.quantity;
            } else {
                productSummary[item.nombre] = item.quantity;
            }
        });
    });

    // Render summary
    if (Object.keys(productSummary).length === 0) {
        summaryList.innerHTML = '<p>No hay ventas registradas para este período</p>';
    } else {
        summaryList.innerHTML = '';
        Object.entries(productSummary).forEach(([productName, quantity]) => {
            const summaryItem = document.createElement('div');
            summaryItem.className = 'summary-item';
            summaryItem.innerHTML = `
                <span>${productName}</span>
                <span>${quantity} unidades</span>
            `;
            summaryList.appendChild(summaryItem);
        });
    }

    // Generate payment methods summary
    if (paymentMethodsSummary) {
        const paymentTotals = {
            efectivo: 0,
            tarjeta: 0,
            nequi: 0,
            daviplata: 0
        };

        filteredSales.forEach(sale => {
            if (sale.paymentMethod && paymentTotals.hasOwnProperty(sale.paymentMethod)) {
                paymentTotals[sale.paymentMethod] += sale.total;
            }
        });

        const hasPaymentData = Object.values(paymentTotals).some(total => total > 0);

        if (hasPaymentData) {
            paymentMethodsSummary.innerHTML = `
                <h3>💳 Resumen por Forma de Pago</h3>
                <div class="payment-methods-breakdown">
                    <div class="payment-method-row">
                        <span>💵 Efectivo:</span>
                        <span>$${formatPrice(paymentTotals.efectivo)}</span>
                    </div>
                    <div class="payment-method-row">
                        <span>💳 Tarjeta:</span>
                        <span>$${formatPrice(paymentTotals.tarjeta)}</span>
                    </div>
                    <div class="payment-method-row">
                        <span>📱 Nequi:</span>
                        <span>$${formatPrice(paymentTotals.nequi)}</span>
                    </div>
                    <div class="payment-method-row">
                        <span>💸 Daviplata:</span>
                        <span>$${formatPrice(paymentTotals.daviplata)}</span>
                    </div>
                </div>
            `;
        } else {
            paymentMethodsSummary.innerHTML = '<p>No hay datos de formas de pago para este período</p>';
        }
    }
}

function updateDailyBalance(todaySales) {
    const salesCount = document.getElementById('sales-count');
    const bestSeller = document.getElementById('best-seller');
    const averageSale = document.getElementById('average-sale');
    const dailyTotal = document.getElementById('daily-total');
    
    // Number of sales
    salesCount.textContent = todaySales.length;
    
    // Best selling product
    const productCount = {};
    todaySales.forEach(sale => {
        sale.items.forEach(item => {
            productCount[item.nombre] = (productCount[item.nombre] || 0) + item.quantity;
        });
    });
    
    const bestProduct = Object.entries(productCount).reduce((a, b) => 
        productCount[a[0]] > productCount[b[0]] ? a : b, ['', 0]
    );
    
    bestSeller.textContent = bestProduct[0] || '-';
    
    // Average sale
    const totalSales = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const average = todaySales.length > 0 ? totalSales / todaySales.length : 0;
    averageSale.textContent = formatPrice(Math.round(average));
    
    // Daily total
    dailyTotal.textContent = formatPrice(totalSales);
}

// Ticket Printing - Direct thermal printer version
function printTicket(sale) {
    console.log('Printing ticket for sale:', sale.id);

    // Prevent multiple print calls
    if (window.printingTicket) {
        console.log('Already printing, skipping duplicate call');
        return;
    }
    window.printingTicket = true;

    const now = new Date();

    // Build ticket content with proper escaping
    const ticketData = {
        id: sale.id,
        date: now.toLocaleDateString('es-ES'),
        time: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        items: sale.items.map(item => ({
            quantity: item.quantity,
            name: item.nombre.length > 20 ? item.nombre.substring(0, 20) + '...' : item.nombre,
            total: formatPrice(item.precio * item.quantity)
        })),
        total: formatPrice(sale.total),
        received: sale.amountReceived ? formatPrice(sale.amountReceived) : null,
        change: sale.change > 0 ? formatPrice(sale.change) : null
    };

    // Create clean HTML structure optimized for thermal printer
    const ticketHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Ticket #${ticketData.id}</title>
            <style>
                @page {
                    size: 58mm auto;
                    margin: 1mm;
                }

                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }

                body {
                    font-family: 'Courier New', monospace;
                    font-size: 16px;
                    line-height: 1.1;
                    width: 224px;
                    max-width: 224px;
                    font-weight: bold;
                    background: white;
                }

                .header {
                    text-align: center;
                    margin-bottom: 8px;
                }

                .restaurant-name {
                    font-weight: bold;
                    font-size: 24px;
                    margin-bottom: 4px;
                }

                .ticket-title {
                    font-size: 16px;
                    margin-bottom: 2px;
                }

                .datetime {
                    font-size: 14px;
                    color: #000;
                }

                .sale-info {
                    text-align: center;
                    margin-bottom: 8px;
                    font-weight: bold;
                    font-size: 18px;
                }

                .items {
                    margin-bottom: 8px;
                }

                .item {
                    display: flex;
                    justify-content: space-between;
                    margin: 6px 0;
                    font-size: 18px;
                }

                .item-name {
                    flex: 1;
                    font-size: 18px;
                }

                .item-price {
                    text-align: right;
                    font-size: 18px;
                }

                .totals {
                    border-top: 2px dashed #000;
                    padding-top: 6px;
                    margin-top: 6px;
                }

                .total-row {
                    display: flex;
                    justify-content: space-between;
                    font-weight: bold;
                    font-size: 20px;
                    margin: 8px 0;
                }

                .payment-row {
                    display: flex;
                    justify-content: space-between;
                    font-size: 16px;
                    margin-top: 4px;
                }

                .footer {
                    text-align: center;
                    margin-top: 12px;
                    font-size: 16px;
                    border-top: 2px dashed #000;
                    padding-top: 8px;
                    color: #000;
                }

                .cut-marker {
                    text-align: center;
                    margin-top: 12px;
                    color: #ccc;
                    font-size: 14px;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="restaurant-name">🍽️ CHULETAS RUBI</div>
                <div class="ticket-title">Ticket de Venta</div>
                <div class="datetime">${ticketData.date} ${ticketData.time}</div>
            </div>

            <div class="sale-info">
                #${ticketData.id}
            </div>

            <div class="items">
                ${ticketData.items.map(item => `
                    <div class="item">
                        <span class="item-name">${item.quantity}x ${item.name}</span>
                        <span class="item-price">$${item.total}</span>
                    </div>
                `).join('')}
            </div>

            <div class="totals">
                <div class="total-row">
                    <span>TOTAL:</span>
                    <span>$${ticketData.total}</span>
                </div>
                ${ticketData.received ? `
                    <div class="payment-row">
                        <span>Recibido:</span>
                        <span>$${ticketData.received}</span>
                    </div>
                ` : ''}
                ${ticketData.change ? `
                    <div class="payment-row">
                        <span>Cambio:</span>
                        <span>$${ticketData.change}</span>
                    </div>
                ` : ''}
                ${sale.paymentMethod ? `
                    <div class="payment-row">
                        <span>Forma de pago:</span>
                        <span>${getPaymentMethodDisplay(sale.paymentMethod)}</span>
                    </div>
                ` : ''}
            </div>

            <div class="footer">
                ¡Gracias!
            </div>

            <div class="cut-marker">
                ----------------------------------------
            </div>
        </body>
        </html>
    `;

    // Create and use iframe for direct printing
    try {
        const iframe = document.createElement('iframe');
        iframe.style.position = 'absolute';
        iframe.style.left = '-9999px';
        iframe.style.top = '-9999px';
        iframe.style.width = '0';
        iframe.style.height = '0';

        document.body.appendChild(iframe);

        const printDocument = iframe.contentDocument || iframe.contentWindow.document;
        printDocument.open();
        printDocument.write(ticketHTML);
        printDocument.close();

        // Set up print handling
        iframe.onload = function() {
            try {
                // Focus and print directly
                iframe.contentWindow.focus();

                // Handle print completion
                const cleanup = () => {
                    try {
                        if (iframe.parentNode) {
                            document.body.removeChild(iframe);
                        }
                    } catch (e) {
                        console.error('Error removing iframe:', e);
                    }
                    window.printingTicket = false;
                };

                // Set timeout for cleanup in case print doesn't trigger
                setTimeout(cleanup, 3000);

                // Print directly - thermal printer should handle it
                iframe.contentWindow.print();

            } catch (printError) {
                console.error('Error during print:', printError);
                cleanup();
            }
        };

    } catch (error) {
        console.error('Error creating print iframe:', error);
        window.printingTicket = false;
    }
}

// Dish Management
function renderDishesManagement() {
    const dishesGrid = document.getElementById('dishes-grid');
    if (!dishesGrid) return;

    dishesGrid.innerHTML = '';

    products.forEach(product => {
        const dishCard = document.createElement('div');
        dishCard.className = 'dish-card';
        dishCard.innerHTML = `
            <img src="${product.imagen_url}" alt="${product.nombre}" onerror="this.style.display='none'">
            <div class="dish-info">
                <div class="dish-name">${product.nombre}</div>
                <div class="dish-price">${formatPrice(product.precio)}</div>
            </div>
            <div class="dish-actions">
                <button class="btn btn--sm edit-btn" onclick="editProduct(${product.id})">✏️ CAMBIAR</button>
                <button class="btn btn--sm delete-btn" onclick="deleteProduct(${product.id})">🗑️ QUITAR</button>
            </div>
        `;

        dishesGrid.appendChild(dishCard);
    });
}

// Update bindEventListeners to include payment modal
function bindEventListeners() {
    console.log('Binding event listeners');

    // Login Form Events
    const loginSubmitBtn = document.getElementById('login-submit-btn');
    const loginBtn = document.getElementById('login-btn');

    if (loginSubmitBtn) {
        loginSubmitBtn.addEventListener('click', function() {
            console.log('Login submit button clicked');
            handleLogin();
        });
        console.log('Login submit button bound');
    }

    if (loginBtn) {
        loginBtn.addEventListener('click', function() {
            console.log('Login button clicked');
            handleLogin();
        });
        console.log('Login button bound');
    }

    // Employee View Events
    const logoutBtn = document.getElementById('logout-btn');
    const adminAccessBtn = document.getElementById('admin-access-btn');
    const registerSaleBtn = document.getElementById('register-sale-btn');
    const cancelOrderBtn = document.getElementById('cancel-order-btn');

    if (logoutBtn) {
        logoutBtn.onclick = function(e) {
            console.log('Logout button clicked');
            e.preventDefault();
            performLogout();
        };
    }
    if (adminAccessBtn) {
        adminAccessBtn.onclick = function(e) {
            console.log('Admin access button clicked');
            e.preventDefault();
            performLogout();
        };
    }
    
    if (registerSaleBtn) {
        registerSaleBtn.onclick = function(e) {
            e.preventDefault();
            showPaymentModal(); // Changed to show payment modal
        };
    }
    
    if (cancelOrderBtn) {
        cancelOrderBtn.onclick = function(e) {
            e.preventDefault();
            cancelOrder();
        };
    }

    // Admin Navigation Events
    const backToSalesBtn = document.getElementById('back-to-sales-btn');
    const manageDishesBtn = document.getElementById('manage-dishes-btn');
    const todayReportBtn = document.getElementById('today-report-btn');
    const periodReportsBtn = document.getElementById('period-reports-btn');
    const backToAdminMenuBtn = document.getElementById('back-to-admin-menu-btn');
    const backToAdminMenuReportsBtn = document.getElementById('back-to-admin-menu-reports-btn');
    const addNewProductBtn = document.getElementById('add-new-product-btn');
    
    if (backToSalesBtn) backToSalesBtn.onclick = () => showEmployeeView();
    if (manageDishesBtn) manageDishesBtn.onclick = () => showManageDishes();
    if (todayReportBtn) todayReportBtn.onclick = () => showReports('today', 'today');
    if (periodReportsBtn) periodReportsBtn.onclick = () => showReports('week', 'weekMonth');
    if (backToAdminMenuBtn) backToAdminMenuBtn.onclick = () => showAdminMenu();
    if (backToAdminMenuReportsBtn) backToAdminMenuReportsBtn.onclick = () => showAdminMenu();
    if (addNewProductBtn) addNewProductBtn.onclick = () => showProductModal();

    // Report Period Events
    const todayBtn = document.getElementById('today-btn');
    const weekBtn = document.getElementById('week-btn');
    const monthBtn = document.getElementById('month-btn');
    const printReportBtn = document.getElementById('print-report-btn');
    const printTicketBtn = document.getElementById('print-ticket-btn');
    
    if (todayBtn) todayBtn.onclick = () => switchReportPeriod('today');
    if (weekBtn) weekBtn.onclick = () => switchReportPeriod('week');
    if (monthBtn) monthBtn.onclick = () => switchReportPeriod('month');
    if (printReportBtn) printReportBtn.onclick = () => printReport();
    if (printTicketBtn) printTicketBtn.onclick = () => {
        const lastSale = sales[sales.length - 1];
        if (lastSale) {
            console.log('Manual print request for sale:', lastSale.id);
            printTicket(lastSale);
        } else {
            alert('No hay ventas registradas para imprimir');
        }
    };

    // Modal Events
    const cancelLoginBtn = document.getElementById('cancel-login-btn');
    const saveProductBtn = document.getElementById('save-product-btn');
    const cancelProductBtn = document.getElementById('cancel-product-btn');
    const confirmPaymentBtn = document.getElementById('confirm-payment-btn');
    const cancelPaymentBtn = document.getElementById('cancel-payment-btn');
    const amountReceived = document.getElementById('amount-received');
    const paymentMethod = document.getElementById('payment-method');

    if (loginBtn) loginBtn.onclick = () => handleLogin();
    if (cancelLoginBtn) cancelLoginBtn.onclick = () => hidePasswordModal();
    if (saveProductBtn) saveProductBtn.onclick = () => saveProduct();
    if (cancelProductBtn) cancelProductBtn.onclick = () => hideProductModal();
    if (confirmPaymentBtn) confirmPaymentBtn.onclick = () => confirmPayment();
    if (cancelPaymentBtn) cancelPaymentBtn.onclick = () => hidePaymentModal();

    // Success Modal Events
    const closeSuccessBtn = document.getElementById('close-success-btn');
    if (closeSuccessBtn) {
        closeSuccessBtn.onclick = function() {
            hideSuccessModal();
            // Reset order after closing success modal
            currentOrder = [];
            renderOrder();
        };
    }
    if (amountReceived) {
        amountReceived.oninput = () => calculateChange();
        amountReceived.onkeypress = function(e) {
            if (e.key === 'Enter') {
                confirmPayment();
            }
        };
    }
    if (paymentMethod) {
        paymentMethod.onchange = function() {
            handlePaymentMethodChange(this.value);
        };
    }

    // Close modals on backdrop click
    const passwordModal = document.getElementById('password-modal');
    const productModal = document.getElementById('product-modal');
    const paymentModal = document.getElementById('payment-modal');
    
    if (passwordModal) {
        passwordModal.onclick = function(e) {
            if (e.target === passwordModal) hidePasswordModal();
        };
    }
    
    if (productModal) {
        productModal.onclick = function(e) {
            if (e.target === productModal) hideProductModal();
        };
    }
    
    if (paymentModal) {
        paymentModal.onclick = function(e) {
            if (e.target === paymentModal) hidePaymentModal();
        };
    }

    // Enter key for password
    const adminPasswordInput = document.getElementById('admin-password');
    if (adminPasswordInput) {
        adminPasswordInput.onkeypress = function(e) {
            if (e.key === 'Enter') {
                handleLogin();
            }
        };
    }
}

