const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const https = require('https');
const fs = require('fs');
const app = express();
const PORT = 3001;

// Database connection
const db = new sqlite3.Database('./data/pos.db', (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    // Create products table
    db.run(`
        CREATE TABLE IF NOT EXISTS productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            precio INTEGER NOT NULL,
            imagen_url TEXT,
            tipo TEXT DEFAULT 'plato',
            creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
            actualizado_en DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating products table:', err);
            return;
        }

        // Create sales table
        db.run(`
            CREATE TABLE IF NOT EXISTS ventas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fecha DATETIME NOT NULL,
                items TEXT NOT NULL,
                total INTEGER NOT NULL,
                amount_received INTEGER,
                change_amount INTEGER,
                sincronizado INTEGER DEFAULT 0,
                creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error creating sales table:', err);
                return;
            }

            // Insert sample products if table is empty
            db.get("SELECT COUNT(*) as count FROM productos", (err, row) => {
                if (err) {
                    console.error('Error checking products table:', err);
                    return;
                }

                if (row.count === 0) {
            const sampleProducts = [
                { nombre: 'Bandeja Paisa', precio: 25000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Sancocho', precio: 20000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Ajiaco', precio: 22000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Mondongo', precio: 18000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Lechona', precio: 28000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Arroz con Pollo', precio: 20000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Pescado Frito', precio: 25000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Caldo de Costilla', precio: 15000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Tamal', precio: 12000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'plato' },
                { nombre: 'Empanada', precio: 3000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Chicharrón', precio: 5000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Papa Criolla', precio: 2000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Arepa', precio: 2000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Limonada', precio: 7000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Jugo de Lulo', precio: 7000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Gaseosa', precio: 5000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' },
                { nombre: 'Agua', precio: 3000, imagen_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop', tipo: 'adicional' }
            ];

            const stmt = db.prepare("INSERT INTO productos (nombre, precio, imagen_url, tipo) VALUES (?, ?, ?, ?)");
            sampleProducts.forEach(product => {
                stmt.run(product.nombre, product.precio, product.imagen_url, product.tipo);
            });
            stmt.finalize();
                    console.log('Sample products inserted');
                }
            });
        });
    });
}

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Get all products
app.get('/api/products', (req, res) => {
    db.all("SELECT * FROM productos ORDER BY nombre", (err, rows) => {
        if (err) {
            console.error('Error fetching products:', err);
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json(rows);
        }
    });
});

// Add new product
app.post('/api/products', (req, res) => {
    const { nombre, precio, imagen_url, tipo = 'plato' } = req.body;

    db.run(
        "INSERT INTO productos (nombre, precio, imagen_url, tipo) VALUES (?, ?, ?, ?)",
        [nombre, precio, imagen_url, tipo],
        function(err) {
            if (err) {
                console.error('Error creating product:', err);
                res.status(500).json({ error: 'Internal server error' });
            } else {
                db.get("SELECT * FROM productos WHERE id = ?", [this.lastID], (err, row) => {
                    if (err) {
                        res.status(500).json({ error: 'Internal server error' });
                    } else {
                        res.status(201).json(row);
                    }
                });
            }
        }
    );
});

// Update product
app.put('/api/products/:id', (req, res) => {
    const { id } = req.params;
    const { nombre, precio, imagen_url, tipo } = req.body;

    db.run(
        "UPDATE productos SET nombre = ?, precio = ?, imagen_url = ?, tipo = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id = ?",
        [nombre, precio, imagen_url, tipo, id],
        function(err) {
            if (err) {
                console.error('Error updating product:', err);
                res.status(500).json({ error: 'Internal server error' });
            } else if (this.changes === 0) {
                res.status(404).json({ error: 'Product not found' });
            } else {
                db.get("SELECT * FROM productos WHERE id = ?", [id], (err, row) => {
                    if (err) {
                        res.status(500).json({ error: 'Internal server error' });
                    } else {
                        res.json(row);
                    }
                });
            }
        }
    );
});

// Delete product
app.delete('/api/products/:id', (req, res) => {
    const { id } = req.params;

    db.run("DELETE FROM productos WHERE id = ?", [id], function(err) {
        if (err) {
            console.error('Error deleting product:', err);
            res.status(500).json({ error: 'Internal server error' });
        } else if (this.changes === 0) {
            res.status(404).json({ error: 'Product not found' });
        } else {
            res.json({ message: 'Product deleted successfully' });
        }
    });
});

// Get sales
app.get('/api/sales', (req, res) => {
    const { period = 'today' } = req.query;
    let query = 'SELECT * FROM ventas';
    const params = [];

    if (period === 'today') {
        query += ' WHERE DATE(fecha) = DATE("now")';
    } else if (period === 'week') {
        query += ' WHERE fecha >= datetime("now", "-7 days")';
    } else if (period === 'month') {
        query += ' WHERE fecha >= datetime("now", "-30 days")';
    }

    query += ' ORDER BY fecha DESC';

    db.all(query, params, (err, rows) => {
        if (err) {
            console.error('Error fetching sales:', err);
            res.status(500).json({ error: 'Internal server error' });
        } else {
            // Parse JSON items
            rows.forEach(row => {
                try {
                    row.items = JSON.parse(row.items);
                } catch (e) {
                    console.error('Error parsing sale items:', e);
                }
            });
            res.json(rows);
        }
    });
});

// Create sale
app.post('/api/sales', (req, res) => {
    const { fecha, items, total, amount_received, change_amount } = req.body;

    db.run(
        "INSERT INTO ventas (fecha, items, total, amount_received, change_amount) VALUES (?, ?, ?, ?, ?)",
        [fecha, JSON.stringify(items), total, amount_received, change_amount],
        function(err) {
            if (err) {
                console.error('Error creating sale:', err);
                res.status(500).json({ error: 'Internal server error' });
            } else {
                db.get("SELECT * FROM ventas WHERE id = ?", [this.lastID], (err, row) => {
                    if (err) {
                        res.status(500).json({ error: 'Internal server error' });
                    } else {
                        try {
                            row.items = JSON.parse(row.items);
                        } catch (e) {
                            console.error('Error parsing sale items:', e);
                        }
                        res.status(201).json(row);
                    }
                });
            }
        }
    );
});

// Sync pending sales (for offline functionality)
app.post('/api/sales/sync', (req, res) => {
    const { sales } = req.body;
    const results = [];
    let completed = 0;

    sales.forEach((sale, index) => {
        db.run(
            "INSERT INTO ventas (fecha, items, total, amount_received, change_amount, sincronizado) VALUES (?, ?, ?, ?, ?, 1)",
            [sale.fecha, JSON.stringify(sale.items), sale.total, sale.amount_received, sale.change_amount],
            function(err) {
                if (!err) {
                    results.push({ id: this.lastID, success: true });
                }
                completed++;

                if (completed === sales.length) {
                    res.json({ synced: results.length, results });
                }
            }
        );
    });
});

// Start HTTPS server
if (fs.existsSync('/etc/ssl/private/api-selfsigned.key') && fs.existsSync('/etc/ssl/certs/api-selfsigned.crt')) {
    const httpsOptions = {
        key: fs.readFileSync('/etc/ssl/private/api-selfsigned.key'),
        cert: fs.readFileSync('/etc/ssl/certs/api-selfsigned.crt')
    };

    https.createServer(httpsOptions, app).listen(PORT, () => {
        console.log(`POS API server running on port ${PORT} with HTTPS`);
    });
} else {
    // Fallback to HTTP if certificates don't exist
    app.listen(PORT, () => {
        console.log(`POS API server running on port ${PORT} with HTTP`);
    });
}

module.exports = app;