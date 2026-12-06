import { neon } from '@neondatabase/serverless';
import { proteger } from '../lib/auth.js';

let db;
function getDb() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  if (!db) {
    const sql = neon(url);
    db = {
      query: (t, p = []) => sql.query(t, p),
      transaction: (list) => sql.transaction(list.map(([t, p = []]) => sql.query(t, p))),
    };
  }
  return db;
}
export default proteger(getDb);
