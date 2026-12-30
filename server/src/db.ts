/* Manage PostgreSQL connection pool */
import pg from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("Set DATABASE_URL before starting the server.");
}

export const pool = new pg.Pool({ connectionString });