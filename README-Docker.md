# Docker Setup para Rappi POS System

## Configuración con Traefik

Este proyecto incluye una configuración completa con Docker Compose y Traefik como reverse proxy.

### Requisitos previos

- Docker y Docker Compose instalados
- Dominio configurado apuntando al servidor (rappi.agentesia.cloud)

### Instalación

1. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env
   # Editar .env con tus configuraciones específicas
   ```

2. **Iniciar los servicios:**
   ```bash
   docker-compose up -d
   ```

3. **Verificar que los servicios estén ejecutándose:**
   ```bash
   docker-compose ps
   ```

### Servicios incluidos

- **Traefik**: Reverse proxy con certificados SSL automáticos
  - Dashboard: https://traefik.rappi.agentesia.cloud:8080
  - Usuario: admin / Contraseña: admin123

- **Rappi POS**: Aplicación web del sistema POS
  - URL: https://rappi.agentesia.cloud

### Características

- ✅ Certificados SSL automáticos con Let's Encrypt
- ✅ Redirección automática HTTP → HTTPS
- ✅ Headers de seguridad configurados
- ✅ Compresión gzip habilitada
- ✅ Cache optimizado para archivos estáticos
- ✅ Dashboard de monitoreo de Traefik
- ✅ Logs centralizados

### Comandos útiles

```bash
# Ver logs de todos los servicios
docker-compose logs -f

# Ver logs de un servicio específico
docker-compose logs -f rappi-pos

# Reiniciar servicios
docker-compose restart

# Detener servicios
docker-compose down

# Detener y eliminar volúmenes
docker-compose down -v

# Reconstruir imágenes
docker-compose build --no-cache
```

### Configuración DNS

Asegúrate de que tu DNS apunte a la IP del servidor:

```
A     rappi.agentesia.cloud     → IP_DEL_SERVIDOR
A     traefik.rappi.agentesia.cloud → IP_DEL_SERVIDOR
```

### Seguridad

- Los certificados SSL se renuevan automáticamente
- Headers de seguridad configurados
- Dashboard de Traefik protegido con autenticación básica
- Logs de acceso habilitados para monitoreo

### Troubleshooting

1. **Certificados no se generan:**
   - Verificar que el dominio apunte correctamente
   - Revisar logs de Traefik: `docker-compose logs traefik`

2. **Aplicación no accesible:**
   - Verificar estado de contenedores: `docker-compose ps`
   - Revisar logs: `docker-compose logs rappi-pos`

3. **Dashboard de Traefik no accesible:**
   - Verificar configuración de autenticación básica
   - Revisar puertos abiertos: `netstat -tlnp | grep :8080`