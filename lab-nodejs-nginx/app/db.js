// Connexió a MySQL. Les dades de connexió arriben per variables d'entorn
// (les mateixes RDS_* que farem servir després a AWS).
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.RDS_HOSTNAME || 'localhost',
  database: process.env.RDS_DB_NAME || 'contactes',
  user: process.env.RDS_USERNAME || 'root',
  password: process.env.RDS_PASSWORD || '',
  port: process.env.RDS_PORT || 3306,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 5
});

module.exports = pool;
