# Backend API - Sistema de Gestión de Docentes

API REST desarrollada con **Node.js**, **Express** y **MySQL** para la gestión de información de docentes.

## Tecnologías

- Node.js >= 18.x
- Express 5.x
- MySQL2
- dotenv
- cors
- swagger-ui-express
- nodemon

## Requisitos

- Node.js >= 18.x
- MySQL >= 8.0 (XAMPP, WAMP, Laragon, o Docker)

## Configuración

### 1. Instalar dependencias

```bash
cd backend
npm install
```

### 2. Variables de entorno

El archivo `.env` contiene las credenciales de conexión. Configuración predeterminada:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=docentes_db
```

#### Opciones de conexión MySQL

| Entorno | DB_HOST | DB_PORT | DB_USER | DB_PASSWORD |
|---------|---------|---------|---------|-------------|
| XAMPP (por defecto) | 127.0.0.1 | 3306 | root | (vacío) |
| XAMPP (configurado) | 127.0.0.1 | 3306 | root | tu_password |
| Docker | localhost | 3306 | root | admin |
| Laragon | 127.0.0.1 | 3306 | root | (vacío) |
| WAMP | localhost | 3306 | root | root |


## Base de datos con Docker

```bash
# Desde la raíz del proyecto
docker compose up -d
npm run migrate
```

## Base de datos local (XAMPP/WAMP)

1. Inicia MySQL desde el panel de control
2. Ejecuta migraciones: `npm run migrate`

## Migraciones

El script `run-db.js`:
- Crea la base de datos si no existe
- Ejecuta migraciones solo si no están registradas
- Registra cada ejecución en tabla `migrations`
- Es idempotente (no duplica datos)

```bash
npm run migrate
```

## Iniciar servidor

```bash
npm run dev   # Desarrollo (auto-reload)
npm start     # Producción
```

Servidor: http://localhost:3001

## Documentación API (Swagger)

http://localhost:3001/api-docs/

## Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | /docentes | Obtener todos |
| GET | /docentes/:id | Obtener por ID |
| POST | /docentes | Crear |
| PUT | /docentes/:id | Actualizar |
| DELETE | /docentes/:id | Eliminar |

## Ejemplo - Crear docente

```json
{
  "nombre": "María González",
  "correo": "maria.gonzalez@universidad.edu",
  "telefono": "3001234567",
  "titulo": "Licenciatura en Matemáticas",
  "areaAcademica": "Ciencias Básicas",
  "dedicacion": "Tiempo completo",
  "aniosExperiencia": 12
}
```

## Códigos de respuesta

| Código | Descripción |
|--------|-------------|
| 200 | Éxito |
| 400 | Error de validación |
| 404 | No encontrado |
| 500 | Error servidor |

