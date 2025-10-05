# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Spanish restaurant POS (Point of Sale) web application called "Rappi POS System". It's a single-page application built with vanilla JavaScript, HTML, and CSS that allows restaurant staff to take orders and administrators to manage products and view sales reports.

## Architecture

### Core Components

- **app.js**: Main application logic containing:
  - Product management system (CRUD operations)
  - Order processing and cart functionality
  - Admin authentication (password: "admin123")
  - Sales reporting and analytics
  - View switching between employee and admin interfaces

- **index.html**: Single-page application structure with two main views:
  - Employee view: Product catalog and order management
  - Admin view: Product management and sales reports

- **style.css**: Comprehensive styling for the POS interface

### Key Features

1. **Employee Interface**:
   - Product catalog with images and prices
   - Shopping cart with quantity controls
   - Order registration and cancellation
   - Real-time total calculation

2. **Admin Interface**:
   - Product CRUD operations (add/edit/delete)
   - Sales reports by period (today/week/month)
   - Printable reports with product summaries
   - Password-protected admin access

3. **Data Management**:
   - In-memory data storage (products, orders, sales)
   - Sample data initialization for development
   - Colombian Peso (COP) currency formatting

## Development Environment

### Running the Application

```bash
# Development mode (using local web server)
python -m http.server 8000
# or
npx serve .

# Production deployment (Docker)
docker-compose up -d
```

### Docker Configuration

The application is containerized using:
- **nginx:alpine** as the web server
- **Traefik** as reverse proxy with automatic SSL
- **docker-compose.yml** for service orchestration

Key Docker commands:
```bash
# Build and start services
docker-compose up -d

# View logs
docker-compose logs -f rappi-pos

# Stop services
docker-compose down

# Rebuild images
docker-compose build --no-cache
```

## Application Structure

### State Management

- `products[]`: Array of menu items with properties: id, nombre, precio, imagen_url, tipo
- `currentOrder[]`: Array of items in current shopping cart
- `sales[]`: Array of completed sales transactions
- `editingProductId`: Currently edited product ID (for admin)

### View Management

The application uses simple view switching:
- `showEmployeeView()`: Main POS interface for taking orders
- `showAdminView()`: Admin dashboard with navigation
- `showAdminMenu()`, `showManageDishes()`, `showReports()`: Admin sub-views

### Event Handling

All event listeners are bound in `bindEventListeners()` function after DOM loads. Uses inline onclick handlers for dynamic elements.

## Important Notes

### Security Considerations

- Admin password is hardcoded as "admin123" (app.js:33)
- No persistent storage - data resets on page refresh
- Basic XSS protection through nginx headers
- Content Security Policy allows inline scripts and external images

### Internationalization

- All UI text is in Spanish
- Currency formatting uses Colombian Peso (es-CO locale)
- Date/time formatting uses Spanish locale and Bogota timezone

### Development Patterns

- Vanilla JavaScript with no external dependencies
- Functional programming approach for business logic
- Direct DOM manipulation for UI updates
- Modal dialogs for admin authentication and product editing

### File Structure

```
/
├── app.js           # Main application logic
├── index.html       # HTML structure and views
├── style.css        # Application styling
├── nginx.conf       # Nginx server configuration
├── docker-compose.yml # Docker service configuration
├── Dockerfile       # Container build configuration
├── .env            # Environment variables
└── README-Docker.md # Docker deployment instructions
```

## Common Development Tasks

### Adding New Products

Products are managed through the admin interface or can be added directly to the `products[]` array in app.js. Each product requires:
- id: unique integer
- nombre: string (Spanish)
- precio: integer (COP)
- imagen_url: string (URL or empty for default)
- tipo: "plato" or "adicional"

### Styling Guidelines

- CSS uses BEM-like naming convention
- Responsive design with mobile-first approach
- Color scheme uses teal (#21808d) as primary color
- Grid layouts for product displays

### Testing

No automated tests are currently implemented. Manual testing should include:
- Adding/removing items from cart
- Admin authentication
- Product management operations
- Sales report generation
- Print functionality
