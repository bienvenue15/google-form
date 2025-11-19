const mysql = require('mysql2/promise');

// Create a connection pool
const pool = mysql.createPool({
  host: 'localhost', // or your MySQL host
  user: 'root', // replace with your MySQL username
  password: '', // replace with your MySQL password
  database: 'google_form', // your database name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Example query function
async function query(sql, params) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

// Export the pool for use in other files
module.exports = { pool, query };
