# Guion de Presentación — Sistema de Gestión de Docentes (Fullstack React + Node.js)

**Duración estimada total:** ~4 minutos y 25 segundos (8 escenas)  
**Formato de video:** Full HD 1920×1080 · 30 fps · `.mp4` (H.264 + AAC)

> **Consejo para grabar tu voz:** Habla con ritmo natural y pausado, a unos 15–20 cm del micrófono. Puedes grabar escena por escena desde el **Estudio de Voz** (`http://localhost:4500`) para que cada diapositiva y demo se sincronice exactamente con la duración de tu voz.

---

## Escena 1 — Portada e Introducción (~25 s)
**En pantalla:** Portada del proyecto, stack tecnológico y vista previa de la aplicación.

> Hola, bienvenidos a esta presentación. Hoy les voy a mostrar el **Sistema de Gestión de Docentes**, una aplicación web fullstack desarrollada con **React** en el frontend y **Node.js con Express y MySQL** en el backend. El objetivo de este software es ofrecer una plataforma institucional limpia, rápida y confiable para registrar, consultar, actualizar y eliminar información de docentes, aplicando buenas prácticas de arquitectura moderna.

---

## Escena 2 — Arquitectura Fullstack y Estructura (~35 s)
**En pantalla:** Diagrama de flujo Cliente → Vite Proxy → Express API → MySQL (Docker) + estructura de carpetas.

> A nivel de arquitectura, el proyecto está claramente desacoplado en tres capas. En la carpeta `Frontend` tenemos la interfaz construida con **React 19 y Vite** ejecutándose en el puerto `5173`. Gracias al proxy configurado en `vite.config.js`, todas las peticiones hacia la ruta `/docentes` se redirigen automáticamente a nuestra API REST en el puerto `3001`. Esa API, ubicada en la carpeta `backend`, procesa las reglas de negocio con **Express 5** y se comunica con una base de datos **MySQL 8** contenida en Docker en el puerto `3306`.

---

## Escena 3 — Base de Datos MySQL, Docker y Migraciones (~35 s)
**En pantalla:** `docker-compose.yml`, `001_create_docentes_table.sql`, `run-db.js` y estructura de la tabla `docentes`.

> Para la persistencia de datos utilizamos **Docker Compose** con la imagen oficial de **MySQL 8.0**, incluyendo un volumen persistente y un *healthcheck* automático que garantiza que la base de datos esté lista antes de recibir conexiones. Además, implementamos un sistema propio de migraciones y *seeds* en `run-db.js`. Al ejecutar `npm run migrate`, se crea la tabla `docentes` con campos como nombre, correo único, teléfono, título, área académica, dedicación y años de experiencia, y se cargan cuatro registros iniciales sin duplicarlos gracias a la tabla de control `migrations`.

---

## Escena 4 — Backend: API REST con Node.js y Express 5 (~40 s)
**En pantalla:** `backend/db.js` y `backend/index.js` resaltando las 5 rutas CRUD, validaciones y consultas parametrizadas.

> Pasando al backend, en `db.js` gestionamos la conexión a **MySQL2** usando variables de entorno con `dotenv` para no exponer credenciales en el código. En `index.js` levantamos el servidor **Express** con los *middlewares* de CORS y parseo JSON, y exponemos cinco endpoints REST completos sobre el recurso `/docentes`: `GET` para listar todos o consultar un docente por ID, `POST` para crear, `PUT` para actualizar y `DELETE` para eliminar. Cada operación valida campos obligatorios, verifica que los años de experiencia no sean negativos, utiliza consultas parametrizadas contra inyección SQL y retorna códigos HTTP semánticos.

---

## Escena 5 — Documentación Interactiva con Swagger (~25 s)
**En pantalla:** Interfaz real de Swagger UI (`/api-docs`) con los endpoints y esquemas OpenAPI 3.0.

> Uno de los puntos fuertes del backend es su documentación interactiva. Mediante `swagger-ui-express` y el archivo `swagger.json` bajo el estándar **OpenAPI 3.0**, cualquier desarrollador puede entrar a la ruta `/api-docs`, visualizar los esquemas de entrada y salida de cada docente, revisar las respuestas de error y probar directamente todos los endpoints desde el navegador sin necesidad de herramientas externas.

---

## Escena 6 — Frontend: React 19, Tailwind v4 y Librerías (~40 s)
**En pantalla:** Código de `App.jsx`, `DocenteForm.jsx` y `DocenteList.jsx`.

> En el frontend combinamos **React 19** con **Tailwind CSS versión 4** para construir una interfaz moderna y responsiva. El componente `App.jsx` coordina toda la aplicación con dos estados clave: `editingDocente`, que indica si el formulario está en modo creación o edición, y `refreshKey`, que refresca automáticamente el listado después de cada cambio. En `DocenteForm.jsx` usamos **React Hook Form** para validar en tiempo real el correo, el teléfono y la experiencia antes de enviar peticiones con **Axios**, mientras que **SweetAlert2** ofrece retroalimentación visual clara al usuario.

---

## Escena 7 — Demostración CRUD en Vivo (~45 s)
**En pantalla:** Secuencia paso a paso de la app real funcionando (Listar → Crear → Editar → Eliminar).

> Veamos ahora el sistema en funcionamiento con un recorrido completo por el CRUD. Al abrir la aplicación, `DocenteList` consulta la API y muestra la tabla con los docentes registrados y el contador total. A la izquierda, podemos llenar el formulario para crear un nuevo docente; al pulsar **Guardar**, se envía el `POST` al backend, aparece la notificación de éxito con **SweetAlert2** y la tabla se actualiza de inmediato. Si hacemos clic en **Editar**, los datos se cargan en el formulario para modificarlos con `PUT`. Finalmente, al pulsar **Eliminar**, el sistema solicita confirmación antes de borrar el registro permanentemente.

---

## Escena 8 — Conclusiones y Cierre (~20 s)
**En pantalla:** Resumen de logros técnicos y pantalla de cierre.

> En conclusión, este **Sistema de Gestión de Docentes** integra de forma práctica y escalable el desarrollo frontend con React, una API REST bien documentada en Node.js y Express, y persistencia profesional con MySQL en Docker y migraciones controladas. Muchas gracias por ver esta presentación.
