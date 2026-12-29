import { createDb } from '../src/db/client';
import { bootstrap } from '../src/db/bootstrap';
const db = createDb();
bootstrap(db, process.env).then(() => console.log('Super Admin created. Remove the BOOTSTRAP_ variables now.'))
  .catch((e: Error) => { console.error(`Bootstrap failed: ${e.name === 'Error' ? e.message : 'database error'}`); process.exitCode = 1; })
  .finally(() => db.$disconnect());
