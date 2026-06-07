const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
    console.log('Testing direct connection...');
    console.log('DB_HOST:', process.env.DB_HOST);
    console.log('DB_USER:', process.env.DB_USER);
    console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : '(vacío)');
    console.log('DB_NAME:', process.env.DB_NAME);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
        });
        console.log('Conexión exitosa!');
        const [rows] = await connection.query('SHOW DATABASES');
        console.log('Bases de datos:', rows);
        await connection.end();
    } catch (error) {
        console.error('Error de conexión:');
        console.error('  Mensaje:', error.message);
        console.error('  Código:', error.code);
        console.error('  Número:', error.errno);
        console.error('  SQL State:', error.sqlState);
        console.error('  Stack:', error.stack);
        process.exit(1);
    }
}

testConnection();
