import { createDb } from '../src/db/client';
import { seed } from '../src/db/seed';
const db = createDb();
seed(db).then((n) => console.log(`Seed complete: ${n} permission assignments added`))
  .catch((e: Error) => { console.error(`Seed failed, nothing changed: ${e.message}`); process.exitCode = 1; })
  .finally(() => db.$disconnect());
