//servidor API

///get obtener - post crear - put actualizar - delete eliminar

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
const db = require('./db');

const app = express();

app.use(cors());

app.use(express.json());

app.get('/', (req, res) => {
    res.json({ message: 'API Sistema de Gestión de Docentes', docs: '/api-docs' });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

//RUTA 1 OBTENER LA LISTA DE DOCENTES
app.get('/docentes', (req, res) => {
    const sql = 'SELECT * FROM docentes';
    db.query(sql, (err, results) => {
        if (err) {
            //500 error interno de servidor, fallo la bd
            return res.status(500).json({ error: 'error al obtener los docentes' });
        }
        res.json(results);
    });
});

//RUTA 2 OBTENER UN DOCENTE POR ID
app.get('/docentes/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT * FROM docentes WHERE id = ?';
    db.query(sql, [id], (err, results) => {
        if (err) {
            //500 error interno de servidor, fallo la bd
            return res.status(500).json({ error: 'error al obtener al docente' });
        }

        if (!results.length) {
            //404 no encontrado
            return res.status(404).json({ error: 'docente no encontrado' });
        }

        res.json(results[0]);
    });
});


//RUTA 3 GUARDAR UN DOCENTE

app.post('/docentes', (req, res) => {
     const { nombre, correo, telefono, titulo, areaAcademica, dedicacion, aniosExperiencia } = req.body;
     if (!nombre?.trim() || !correo?.trim() || !telefono?.trim() || !titulo?.trim() || !areaAcademica?.trim() || !dedicacion?.trim()) {
         return res.status(400).json({ error: 'todos los campos son requeridos' });
     }
     const anios = Number(aniosExperiencia);

     if (Number.isNaN(anios) || anios < 0) {
         return res.status(400).json({ error: 'anios de experiencia del docente invalidos' });
     }
     const sql = 'INSERT INTO docentes(nombre, correo, telefono, titulo, areaAcademica, dedicacion, aniosExperiencia) VALUES (?,?,?,?,?,?,?)';

     db.query(sql, [nombre.trim(), correo.trim(), telefono.trim(), titulo.trim(), areaAcademica.trim(), dedicacion.trim(), anios], (err, result) => {
        if (err) {
            //500 error interno de servidor, fallo la bd
            return res.status(500).json({ error: 'error al guardar al docente' });
        }
        res.json({
            id: result.insertId,
            nombre: nombre.trim(),
            correo: correo.trim(),
            telefono: telefono.trim(),
            titulo: titulo.trim(),
            areaAcademica: areaAcademica.trim(),
            dedicacion: dedicacion.trim(),
            aniosExperiencia: anios
        });
    });
});

//RUTA 4 ACTUALIZAR UN DOCENTE
app.put('/docentes/:id', (req, res) => {
    const { id } = req.params;

     const { nombre, correo, telefono, titulo, areaAcademica, dedicacion, aniosExperiencia } = req.body;

     if (!nombre?.trim() || !correo?.trim() || !telefono?.trim() || !titulo?.trim() || !areaAcademica?.trim() || !dedicacion?.trim()) {
         return res.status(400).json({ error: 'todos los campos son requeridos' });
     }

     const anios = Number(aniosExperiencia);

     if (Number.isNaN(anios) || anios < 0) {
         return res.status(400).json({ error: 'anios de experiencia del docente invalidos' });
     }

     const sql = 'UPDATE docentes SET  nombre=?, correo=?, telefono=?, titulo=?, areaAcademica=?, dedicacion=?, aniosExperiencia=? WHERE id = ?';

     db.query(sql, [nombre.trim(), correo.trim(), telefono.trim(), titulo.trim(), areaAcademica.trim(), dedicacion.trim(), anios, id], (err) => {
        if (err) {
            //500 error interno de servidor, fallo la bd
            return res.status(500).json({ error: 'error al actualizar al docente' });
        }
        res.json({ message: 'docente actualizado correctamente' });
    });
});


//RUTA 5 ELIMINAR DOCENTE
app.delete('/docentes/:id', (req, res) => {
    const { id } = req.params;

    const sql = 'DELETE FROM docentes WHERE id = ?';

    db.query(sql, [id], (err) => {
        if (err) {
            //500 error interno de servidor, fallo la bd
            return res.status(500).json({ error: 'error al eliminar al docente' });
        }
        res.json({ message: 'docente eliminado correctamente' });
    });
});

app.listen(3001, () => {
    console.log('servidor backend corriendo desde el puerto 3001');
})




