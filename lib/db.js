
import mysql from "mysql2/promise";

// Database connection settings
const host = process.env.DB_HOST || "127.0.0.1";

const isTiDBCloud = host
  .toLowerCase()
  .endsWith(".tidbcloud.com");

// TiDB Cloud always requires TLS.
// Local MySQL can continue without TLS.
const useSSL =
  isTiDBCloud || process.env.DB_SSL === "true";

const pool = mysql.createPool({
  host,

  port: Number(
    process.env.DB_PORT ||
      (isTiDBCloud ? 4000 : 3307)
  ),

  user: process.env.DB_USER || "root",

  password: process.env.DB_PASSWORD || "",

  database:
    process.env.DB_NAME || "shuttlemate_db",

  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,

  enableKeepAlive: true,

  ...(useSSL
    ? {
        ssl: {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
        },
      }
    : {}),
});

// Safe diagnostic information.
// Never print passwords or secret keys.
console.log("ShuttleMate Database Configuration:", {
  cloud: isTiDBCloud,
  tlsEnabled: useSSL,
  database:
    process.env.DB_NAME || "shuttlemate_db",
});

export default pool;
