import pg from 'pg';
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const query = async (sql, params) => (await pool.query(sql, params)).rows;
export const fail = (status, message) => Object.assign(new Error(message), { status });
