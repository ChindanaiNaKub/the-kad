let testDatabase: D1Database | undefined;

export function setTestDatabase(database?: D1Database) {
  testDatabase = database;
}

export async function db(): Promise<D1Database> {
  if (testDatabase) return testDatabase;
  return (await import('cloudflare:workers')).env.DB;
}
