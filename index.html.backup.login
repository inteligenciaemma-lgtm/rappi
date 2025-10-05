<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sistema POS - Doña María</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <!-- Vista del Empleado (Venta) -->
    <div id="employee-view" class="view">
        <div class="pos-container">
            <!-- Panel Izquierdo - Productos -->
            <div class="products-panel">
                <div class="panel-header">
                    <h2>Nuestros Platos</h2>
                    <button id="admin-access-btn" class="btn btn--outline admin-btn">👑 Admin</button>
                </div>
                
                <div class="products-grid" id="products-grid">
                    <!-- Los productos se cargarán dinámicamente -->
                </div>
                
                <div class="additionals-section">
                    <h3>Adicionales</h3>
                    <div class="additionals-grid" id="additionals-grid">
                        <!-- Los adicionales se cargarán dinámicamente -->
                    </div>
                </div>
            </div>

            <!-- Panel Derecho - Pedido Actual -->
            <div class="order-panel">
                <div class="panel-header">
                    <h2>El Pedido Actual</h2>
                </div>
                
                <div class="order-items" id="order-items">
                    <p class="empty-order">No hay productos en el pedido</p>
                </div>
                
                <div class="order-total">
                    <hr>
                    <p class="total-amount">TOTAL: $<span id="total-amount">0</span></p>
                </div>
                
                <div class="order-actions">
                    <button id="register-sale-btn" class="btn btn--primary btn--full-width register-btn">
                        💰 COBRAR
                    </button>
                    <button id="cancel-order-btn" class="btn btn--outline btn--full-width cancel-btn">
                        ❌ CANCELAR
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Vista del Administrador -->
    <div id="admin-view" class="view hidden">
        <!-- Menú Principal del Admin -->
        <div id="admin-menu" class="admin-section">
            <div class="admin-header">
                <h1>👑 ADMINISTRAR MI TIENDA</h1>
                <button id="back-to-sales-btn" class="btn btn--secondary admin-back-btn">↩️ Volver a Ventas</button>
            </div>
            
            <div class="admin-menu-buttons">
                <button id="manage-dishes-btn" class="admin-menu-btn">
                    📝 CAMBIAR PRODUCTOS
                </button>
                <button id="today-report-btn" class="admin-menu-btn">
                    📊 VER VENTAS
                </button>
                <button id="period-reports-btn" class="admin-menu-btn">
                    📅 VER REPORTES
                </button>
            </div>
        </div>

        <!-- Gestión de Platos -->
        <div id="manage-dishes" class="admin-section hidden">
            <div class="instructions-panel">
                <h4>📋 INSTRUCCIONES:</h4>
                <p>• Para <strong>agregar</strong> un producto nuevo: toque el botón verde abajo</p>
                <p>• Para <strong>cambiar</strong> nombre o precio: toque "CAMBIAR NOMBRE O PRECIO"</p>
                <p>• Para <strong>quitar</strong> un producto: toque "QUITAR PRODUCTO"</p>
                <p>• No se preocupe si se equivoca, puede volver a agregarlo</p>
            </div>
            <div class="admin-header">
                <h2>📝 ADMINISTRAR PRODUCTOS</h2>
                <button id="back-to-admin-menu-btn" class="btn btn--secondary">← Volver al Menú</button>
            </div>
            
            <div class="dishes-grid" id="dishes-grid">
                <!-- Los platos se cargarán dinámicamente -->
            </div>
            
            <div class="add-product-container">
                <button id="add-new-product-btn" class="add-product-btn">
                    + AGREGAR PRODUCTO
                </button>
            </div>
        </div>

        <!-- Reportes -->
        <div id="reports-section" class="admin-section hidden">
            <div class="admin-header">
                <h2>Reporte de Ventas</h2>
                <button id="back-to-admin-menu-reports-btn" class="btn btn--secondary">← Volver al Menú</button>
            </div>
            
            <div class="period-buttons">
                <button id="today-btn" class="period-btn active">Hoy</button>
                <button id="week-btn" class="period-btn">Esta Semana</button>
                <button id="month-btn" class="period-btn">Este Mes</button>
            </div>
            
            <div class="report-content">
                <p class="report-period">Mostrando el reporte para: <strong id="current-period">Hoy</strong></p>
                
                <div class="total-sales-box">
                    <p class="sales-label">Ventas Totales</p>
                    <p class="sales-amount">$<span id="sales-total">0</span></p>
                </div>
                
                <div class="daily-balance">
                    <h3>📊 Balance del Día</h3>
                    <div class="balance-row">
                        <span class="balance-label">Número de Ventas:</span>
                        <span class="balance-value" id="sales-count">0</span>
                    </div>
                    <div class="balance-row">
                        <span class="balance-label">Producto Más Vendido:</span>
                        <span class="balance-value" id="best-seller">-</span>
                    </div>
                    <div class="balance-row">
                        <span class="balance-label">Promedio por Venta:</span>
                        <span class="balance-value" id="average-sale">$0</span>
                    </div>
                    <div class="balance-total">
                        <span class="balance-label">Total del Día:</span>
                        <span class="balance-value" id="daily-total">$0</span>
                    </div>
                </div>

                <div class="products-summary">
                    <h3>Resumen de Productos Vendidos:</h3>
                    <div id="products-summary-list">
                        <p>No hay ventas registradas</p>
                    </div>
                </div>
                
                <button id="print-ticket-btn" class="print-ticket-btn">
                    🖨️ Imprimir Ticket Actual
                </button>

                <button id="print-report-btn" class="print-report-btn">
                    🖨️ Imprimir / Guardar Reporte del Día
                </button>
            </div>
        </div>
    </div>

    <!-- Modal de Contraseña de Administradora:  -->
    <div id="password-modal" class="modal hidden">
        <div class="modal-content">
            <h3>INGRESAR COMO ADMINISTRADORA</h3>
            <p>Escriba su contraseña de administradora: </p>
            <input type="password" id="admin-password" class="form-control modal-input" placeholder="Contraseña de Administradora: ">
            <div class="modal-actions">
                <button id="login-btn" class="btn btn--primary">Ingresar</button>
                <button id="cancel-login-btn" class="btn btn--outline">Cancelar</button>
            </div>
        </div>
    </div>

    <!-- Modal de Pago -->
    <div id="payment-modal" class="modal hidden">
        <div class="modal-content payment-modal-content">
            <h3>💰 Cobrar</h3>
            <div class="payment-info">
                <div class="payment-total">
                    <label>Total a pagar:</label>
                    <span class="total-amount" id="payment-total">$0</span>
                </div>
                <div class="form-group">
                    <label class="form-label">¿Cuánto dinero le dieron?</label>
                    <input type="number" id="amount-received" class="form-control modal-input" placeholder="Escriba el monto que le dieron" min="0">
                </div>
                <div class="change-info" id="change-info" style="display: none;">
                    <div class="change-amount">
                        <label>Cambio a devolver:</label>
                        <span class="change-total" id="change-total">$0</span>
                    </div>
                    <div class="change-breakdown" id="change-breakdown"></div>
                </div>
            </div>
            <div class="modal-actions">
                <button id="confirm-payment-btn" class="btn btn--primary">Confirmar Pago</button>
                <button id="cancel-payment-btn" class="btn btn--outline">Cancelar</button>
            </div>
        </div>
    </div>


    <!-- Modal de Edición de Producto -->
    <div id="product-modal" class="modal hidden">
        <div class="modal-content product-modal-content">
            <h3 id="product-modal-title">CAMBIAR PRODUCTO</h3>
            <div class="form-group">
                <label class="form-label">Nombre del producto (ej: "Bandeja Paisa"):</label>
                <input type="text" id="product-name" class="form-control modal-input">
            </div>
            <div class="form-group">
                <label class="form-label">Precio (solo números, ej: 25000):</label>
                <input type="number" id="product-price" class="form-control modal-input" min="0">
            </div>
            <div class="form-group">
                <label class="form-label">Foto (opcional):</label>
                <input type="url" id="product-image" class="form-control modal-input" placeholder="https://ejemplo.com/imagen.jpg">
                <small class="help-text">Deje este campo vacío si no tiene foto</small>
            </div>
            <div class="modal-actions">
                <button id="save-product-btn" class="btn btn--primary">GUARDAR CAMBIOS</button>
                <button id="cancel-product-btn" class="btn btn--outline">Cancelar</button>
            </div>
        </div>
    </div>

    <script src="app.js"></script>
</body>
</html>