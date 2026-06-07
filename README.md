# Sistema de Gestión de Docentes

Aplicación fullstack para gestión de docentes con Node.js/Express + React.

## Estructura

```
/
├── backend/          # API REST con Express y MySQL
├── frontend/         # Aplicación React
├── docker-compose.yml  # Base de datos MySQL
└── README.md
```

## Backend

Ver [backend/README.md](backend/README.md) para instrucciones completas.

```bash
cd backend
npm install
npm run migrate
npm run dev    # http://localhost:3001
npm run api-docs  # http://localhost:3001/api-docs/
```

## Frontend

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173 (Vite/React)
```

## Docker

```bash
docker compose up -d
```

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run migrate` | Ejecuta migraciones BD |
| `npm run db:start` | Inicia MySQL con Docker |
| `npm run db:stop` | Detiene MySQL |

## Tech Stack

- **Backend**: Node.js, Express, MySQL2, Swagger
- **Frontend**: React (por implementar)
- **Base de datos**: MySQL 8.0

## Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | /docentes | Listar docentes |
| GET | /docentes/:id | Obtener docente |
| POST | /docentes | Crear docente |
| PUT | /docentes/:id | Actualizar docente |
| DELETE | /docentes/:id | Eliminar docente |