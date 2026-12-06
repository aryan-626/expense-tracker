import { pool } from "../../db/pool.js";
import { AppError } from "../../error.js";

type Transaction = {
  id: string
  amountMinor: string;
};

export async function listTransactions(): Promise<Transaction[]> {
  const result = await pool.query(`
    SELECT id, amount_minor 
    FROM transactions
    ORDER BY created_at
  `);
  return result.rows.map(row => ({id: row.id, amountMinor: row.amount_minor}));
}

export async function createTransaction(amountMinor: bigint): Promise<Transaction> {
  const result = await pool.query(
    `
      INSERT INTO transactions (amount_minor) 
      VALUES ($1) 
      RETURNING id, amount_minor
    `, 
    [amountMinor]
  );

  const row = result.rows[0];
  return {id: row.id, amountMinor: row.amount_minor};
}

export async function deleteTransaction(id: string) {
  const result = await pool.query(`DELETE FROM transactions WHERE id = $1 RETURNING id`, [id]);

  if (result.rowCount === 0) {
    throw new AppError("not_found", `no record with id = '${id}'`)
  }
}

export async function updateTransaction(id:string, amountMinor: number) {
  const result = await pool.query<{id: string}>(
    `
      UPDATE transactions
      SET amount_minor = $1
      WHERE id = $2
      RETURNING id
    `,
    [amountMinor, id]
  );

  if (result.rowCount === 0) {
    throw new AppError("not_found", `no record with id = '${id}'`)
  }
}