import { pool } from "./pool.js";
import { stat, readdir, readFile } from "node:fs/promises";
import path from "node:path";

const MIGRATIONS_DIR = path.join(import.meta.dirname, "..", "..", "migrations");
const MIGRATION_FILENAME_FORMAT = /^\d{14}_[a-z0-9_]+\.sql$/;

async function getMigrationFiles(): Promise<string[]> {
  try {
    const info = await stat(MIGRATIONS_DIR);
    if (info.isDirectory()) {
      return (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith(".sql"));
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      throw err;
    }
  }

  return [];
}

function getSqlLocation(sql: string, position: number): { line: number; char: number } {
  const lines = sql.slice(0, position - 1).split("\n");
  const line = lines.length;
  const char = lines.at(-1)!.length + 1;

  return { line, char };
}

async function runMigrations() {
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedMigrations = (await client.query<{ filename: string }>("SELECT (filename) FROM migrations")).rows
      .map((row) => row.filename)
      .sort();

    const migrations = await getMigrationFiles();

    for (const migration of migrations) {
      if (!MIGRATION_FILENAME_FORMAT.test(migration)) {
        throw new Error(`invalid filename ${migration}; expected format: "<YYYYMMDDHHMMSS>_<snake_case_name>.sql".`);
      }
    }

    const appliedMigrationsSet = new Set(appliedMigrations);
    const newMigrations = migrations.filter((migration) => !appliedMigrationsSet.has(migration)).sort();

    if (newMigrations.length !== 0) {
      const lastAppliedMigration = appliedMigrations.at(-1);
      const firstNewMigration = newMigrations[0];

      if (lastAppliedMigration && firstNewMigration < lastAppliedMigration) {
        throw new Error(
          `out-of-order migration; '${firstNewMigration}' is older than already-applied migration '${lastAppliedMigration}'.`,
        );
      }

      for (const migration of newMigrations) {
        const sql = await readFile(path.join(MIGRATIONS_DIR, migration), "utf-8");

        console.log(`applying migration '${migration}'.`);
        await client.query("BEGIN");

        try {
          await client.query(sql);
          await client.query("INSERT INTO migrations (filename) VALUES ($1)", [migration]);
          await client.query("COMMIT");
          console.log(`migration applied.`);
        } catch (err) {
          const position = (err as { position?: number }).position;
          const location = position ? getSqlLocation(sql, position) : undefined;
          let formated_err = `failed to apply migration.\n${location ? `${migration}:${location.line}:${location.char}` : ""} ${err}.`;

          try {
            await client.query("ROLLBACK");
          } catch {
            formated_err += `\nfailed to roll back migration '${migration}'.`;
          }

          throw new Error(formated_err);
        }
      }
    } else {
      console.log("no pending migrations to apply.");
    }
  } catch (err) {
    if (err instanceof Error) {
      console.error(err.message);
    } else {
      console.error(String(err));
    }
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
