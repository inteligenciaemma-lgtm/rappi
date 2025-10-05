# Proyecto Rappi Agentesia

Sistema de gestión de pedidos para restaurante con capacidad PWA y API REST completa.

## 🚀 Características

- **Interfaz Web Responsive**: Diseño moderno y adaptable
- **API REST**: Backend completo para gestión de pedidos
- **PWA Capable**: Progressive Web App con Service Worker
- **Docker Ready**: Contenerizado para fácil despliegue
- **Offline Support**: Funcionalidad básica sin conexión

## 📋 Requisitos

- Node.js 16+
- Docker y Docker Compose (opcional)
- Nginx (para producción)

## 🛠️ Instalación

### Opción 1: Instalación Local

```bash
# Clonar el repositorio
git clone <URL-del-repositorio>
cd rappi.agentesia.cloud

# Instalar dependencias
npm install

# Iniciar aplicación
npm start
```

### Opción 2: Docker

```bash
# Construir imagen
docker build -t rappi-agentesia .

# O usar docker-compose
docker-compose up -d
```

## 📁 Estructura del Proyecto

```
├── app.js          # Aplicación principal
├── api.js          # API REST
├── index.html      # Interfaz web
├── style.css       # Estilos
├── sw.js           # Service Worker
├── Dockerfile      # Configuración Docker
├── docker-compose.yml # Orquestación Docker
└── package.json    # Dependencias
```

## 🔧 Configuración

Variables de entorno en `.env`:
```
PORT=3000
NODE_ENV=production
```

## 📱 Uso

1. Acceder a `http://localhost:3000`
2. Escanear QR de productos
3. Gestionar pedidos
4. Imprimir tickets

## 🐳 Despliegue con Docker

```bash
# Construir y ejecutar
docker-compose up -d

# Ver logs
docker-compose logs -f
```

## 📝 Documentación

- [Guía de Instalación](GUIA-INSTALACION.md)
- [Configuración Docker](README-Docker.md)

## 📄 Licencia

MIT License