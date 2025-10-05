// Application State
let currentOrder = [];
let products = [
    {id: 1, nombre: "Plato 1", precio: 15000, imagen_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop", tipo: "plato"},
    {id: 2, nombre: "Plato 2", precio: 18000, imagen_url: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=300&h=200&fit=crop", tipo: "plato"},
    {id: 3, nombre: "Gaseosa", precio: 3000, imagen_url: "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=300&h=200&fit=crop", tipo: "adicional"},
    {id: 4, nombre: "Postre", precio: 4000, imagen_url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300&h=200&fit=crop", tipo: "adicional"}
];

// Initialize with sample sales data
let sales = [
    {
        id: 1,
        fecha: new Date("2025-09-17"),
        items: [
            {id: 1, nombre: "Plato 1", precio: 15000, quantity: 2},
            {id: 3, nombre: "Gaseosa", precio: 3000, quantity: 1}
        ],
        total: 33000
    },
    {
        id: 2,
        fecha: new Date("2025-09-17"),
        items: [
            {id: 2, nombre: "Plato 2", precio: 18000, quantity: 1},
            {id: 4, nombre: "Postre", precio: 4000, quantity: 2}
        ],
        total: 26000
    }
];

let editingProductId = null;
const ADMIN_PASSWORD = "admin123";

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
        existingItem.quantity += 1;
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

function deleteProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    if (confirm(`¿Está seguro de que desea eliminar "${product.nombre}"?`)) {
        products = products.filter(p => p.id !== productId);
        renderDishesManagement();
        renderProducts();
    }
}

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded');
    initializeApp();
});

function initializeApp() {
    console.log('Initializing app');
    renderProducts();
    renderOrder();
    showEmployeeView();
    bindEventListeners(); // Move this after DOM is ready
}

function bindEventListeners() {
    console.log('Binding event listeners');
    
    // Employee View Events
    const adminAccessBtn = document.getElementById('admin-access-btn');
    const registerSaleBtn = document.getElementById('register-sale-btn');
    const cancelOrderBtn = document.getElementById('cancel-order-btn');
    
    if (adminAccessBtn) {
        adminAccessBtn.onclick = function(e) {
            console.log('Admin access button clicked');
            e.preventDefault();
            showPasswordModal();
        };
    }
    
    if (registerSaleBtn) {
        registerSaleBtn.onclick = function(e) {
            e.preventDefault();
            registerSale();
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
    if (todayReportBtn) todayReportBtn.onclick = () => showReports('today');
    if (periodReportsBtn) periodReportsBtn.onclick = () => showReports('today');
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
    const loginBtn = document.getElementById('login-btn');
    const cancelLoginBtn = document.getElementById('cancel-login-btn');
    const saveProductBtn = document.getElementById('save-product-btn');
    const cancelProductBtn = document.getElementById('cancel-product-btn');
    
    if (loginBtn) loginBtn.onclick = () => handleLogin();
    if (cancelLoginBtn) cancelLoginBtn.onclick = () => hidePasswordModal();
    if (saveProductBtn) saveProductBtn.onclick = () => saveProduct();
    if (cancelProductBtn) cancelProductBtn.onclick = () => hideProductModal();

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
    
    totalAmount.textContent = formatPrice(total);
    console.log('Order rendered successfully, total:', total);
}

function registerSale() {
    console.log('Registering sale');
    if (currentOrder.length === 0) {
        alert('No hay productos en el pedido para registrar');
        return;
    }
    
    const sale = {
        id: sales.length + 1,
        fecha: new Date(),
        items: [...currentOrder],
        total: currentOrder.reduce((sum, item) => sum + (item.precio * item.quantity), 0)
    };
    
    sales.push(sale);
    console.log('Sale registered:', sale);
    currentOrder = [];
    renderOrder();
    
    // Show success message
    const registerBtn = document.getElementById('register-sale-btn');
    const originalText = registerBtn.textContent;
    registerBtn.textContent = '✅ ¡Venta Registrada!';
    registerBtn.disabled = true;
    
    setTimeout(() => {
        registerBtn.textContent = originalText;
        registerBtn.disabled = false;
    }, 2000);
}

function cancelOrder() {
    if (currentOrder.length === 0) return;
    
    if (confirm('¿Está seguro de que desea cancelar el pedido?')) {
        currentOrder = [];
        renderOrder();
    }
}

// View Management
function showEmployeeView() {
    console.log('Showing employee view');
    const employeeView = document.getElementById('employee-view');
    const adminView = document.getElementById('admin-view');
    
    if (employeeView) employeeView.classList.remove('hidden');
    if (adminView) adminView.classList.add('hidden');
}

function showAdminView() {
    console.log('Showing admin view');
    const employeeView = document.getElementById('employee-view');
    const adminView = document.getElementById('admin-view');
    
    if (employeeView) employeeView.classList.add('hidden');
    if (adminView) adminView.classList.remove('hidden');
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

function showReports(period = 'today') {
    const adminMenu = document.getElementById('admin-menu');
    const manageDishes = document.getElementById('manage-dishes');
    const reportsSection = document.getElementById('reports-section');
    
    if (adminMenu) adminMenu.classList.add('hidden');
    if (manageDishes) manageDishes.classList.add('hidden');
    if (reportsSection) reportsSection.classList.remove('hidden');
    switchReportPeriod(period);
}

// Admin Authentication
function showPasswordModal() {
    console.log('Showing password modal');
    const modal = document.getElementById('password-modal');
    if (modal) {
        modal.classList.remove('hidden');
        const passwordInput = document.getElementById('admin-password');
        if (passwordInput) {
            passwordInput.focus();
            passwordInput.value = '';
        }
    }
}

function hidePasswordModal() {
    const modal = document.getElementById('password-modal');
    if (modal) {
        modal.classList.add('hidden');
        const passwordInput = document.getElementById('admin-password');
        if (passwordInput) passwordInput.value = '';
    }
}

function handleLogin() {
    const passwordInput = document.getElementById('admin-password');
    if (!passwordInput) return;
    
    const password = passwordInput.value;
    console.log('Attempting login with password:', password);
    
    if (password === ADMIN_PASSWORD) {
        console.log('Login successful');
        hidePasswordModal();
        showAdminView();
    } else {
        alert('Contraseña incorrecta');
        passwordInput.value = '';
        passwordInput.focus();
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
                <div class="dish-price">$${formatPrice(product.precio)}</div>
            </div>
            <div class="dish-actions">
                <button class="btn btn--sm edit-btn" onclick="editProduct(${product.id})">✏️ Editar</button>
                <button class="btn btn--sm delete-btn" onclick="deleteProduct(${product.id})">🗑️ Eliminar</button>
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
    
    if (!modal || !title || !nameInput || !priceInput || !imageInput) {
        console.error('Product modal elements not found');
        return;
    }
    
    if (product) {
        title.textContent = 'Editar Producto';
        nameInput.value = product.nombre;
        priceInput.value = product.precio;
        imageInput.value = product.imagen_url;
    } else {
        title.textContent = 'Agregar Nuevo Producto';
        nameInput.value = '';
        priceInput.value = '';
        imageInput.value = '';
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

function saveProduct() {
    const nameInput = document.getElementById('product-name');
    const priceInput = document.getElementById('product-price');
    const imageInput = document.getElementById('product-image');
    
    if (!nameInput || !priceInput || !imageInput) return;
    
    const nombre = nameInput.value.trim();
    const precio = parseInt(priceInput.value);
    const imagen_url = imageInput.value.trim();
    
    if (!nombre || !precio || precio <= 0) {
        alert('Por favor complete todos los campos correctamente');
        return;
    }
    
    const imagen = imagen_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop";
    
    if (editingProductId) {
        // Edit existing product
        const product = products.find(p => p.id === editingProductId);
        if (product) {
            product.nombre = nombre;
            product.precio = precio;
            product.imagen_url = imagen;
        }
    } else {
        // Add new product
        const newId = Math.max(...products.map(p => p.id)) + 1;
        products.push({
            id: newId,
            nombre: nombre,
            precio: precio,
            imagen_url: imagen,
            tipo: 'plato'
        });
    }
    
    hideProductModal();
    renderDishesManagement();
    renderProducts();
}

// Reports
function switchReportPeriod(period) {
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
    
    // Generate report
    generateReport(period);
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
        <p style="font-size: 12px; color: #666;">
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
                    font-family: Arial, sans-serif; 
                    padding: 20px; 
                    max-width: 800px;
                    margin: 0 auto;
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
                    body { padding: 0; }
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