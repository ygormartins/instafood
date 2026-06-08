import pg from "pg";

const { Pool } = pg;

const pool = new Pool();

pool.on("error", (err: Error) => {
  console.error("Unexpected idle-client error on pool:", err.message);
});

export default pool;
