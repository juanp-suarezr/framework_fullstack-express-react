const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function createMigrationsTable(connection) {
    await connection.query(`
        CREATE TABLE IF NOT EXISTS \`migrations\` (
            \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            \`filename\` VARCHAR(255) NOT NULL UNIQUE,
            \`executed_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
}

async function hasMigration(connection, filename) {
    const [rows] = await connection.query('SELECT id FROM migrations WHERE filename = ?', [filename]);
    return rows.length > 0;
}

async function recordMigration(connection, filename) {
    await connection.query('INSERT INTO migrations (filename) VALUES (?)', [filename]);
}

async function main() {
    const connectionParams = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    };

    const dbName = process.env.DB_NAME || 'docentes_db';

    console.log('Intentando conectar a MySQL...');
    let connection = await mysql.createConnection(connectionParams);
    console.log('Conectado a MySQL');

    // Crear base de datos si no existe
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`Base de datos ${dbName} verificada`);

    await connection.end();

    // Conectar a la base de datos
    connection = await mysql.createConnection({ ...connectionParams, database: dbName });
    console.log(`Usando base de datos: ${dbName}`);

    await createMigrationsTable(connection);

    // Ejecutar migraciones
    const migrationsDir = path.join(__dirname, 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
        .filter(f => f.endsWith('.sql'))
        .sort();

    for (const file of migrationFiles) {
        if (await hasMigration(connection, file)) {
            console.log(`Migración ya ejecutada: ${file}`);
            continue;
        }
        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf-8');
        await connection.query(sql);
        await recordMigration(connection, file);
        console.log(`Migración ejecutada: ${file}`);
    }

    // Ejecutar seeds (si no están registrados)
    const seedsDir = path.join(__dirname, 'seeds');
    const seedFiles = fs.readdirSync(seedsDir)
        .filter(f => f.endsWith('.sql'))
        .sort();

    for (const file of seedFiles) {
        if (await hasMigration(connection, file)) {
            console.log(`Seed ya ejecutado: ${file}`);
            continue;
        }
        const filePath = path.join(seedsDir, file);
        const sql = fs.readFileSync(filePath, 'utf-8');
        await connection.query(sql);
        await recordMigration(connection, file);
        console.log(`Seed ejecutado: ${file}`);
    }

    await connection.end();
    console.log('Migraciones completadas');
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});