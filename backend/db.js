require("dotenv").config();
const mysql = require("mysql2");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "hospital_erp",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // dates come as "2026-12-05" text (no timezone problems)
});

pool.getConnection((err, conn) => {
  if (err) {
    console.error("MySQL Connection Error:", err.message);
  } else {
    console.log("MySQL Connected");
    conn.release();
  }
});

module.exports = pool.promise(); // use with await db.query(...)
