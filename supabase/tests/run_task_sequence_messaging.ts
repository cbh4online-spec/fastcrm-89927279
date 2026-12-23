import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const db = new PGlite();
await db.exec(readFileSync(new URL('./task_sequence_messaging.fixture.sql',import.meta.url),'utf8'));
for (const f of ['0214_crm_task_sequences.sql','0215_task_sequence_creator_user_reference.sql']) await db.exec(readFileSync(new URL('../../drizzle/migrations/',import.meta.url).pathname+f,'utf8'));
const files=readdirSync(new URL('../../drizzle/migrations/',import.meta.url)).filter(f=>/^022[0-5]_|^0219_/.test(f)).sort();
for (let pass=1;pass<=2;pass++) for(const f of files){ await db.exec(readFileSync(new URL('../../drizzle/migrations/',import.meta.url).pathname+f,'utf8')); console.log('PASS replay',pass,f); }
console.log('Local idempotency: seven migrations twice');
await db.exec(readFileSync(new URL('./task_sequence_messaging.sql',import.meta.url),'utf8'));
console.log('PASS: dates, explicit override, enrollment, chaining, manual confirmation, duplicates and RLS roles');
for(const f of files.slice().reverse()) { const down=readFileSync(new URL('../sequence-reversals/'+f.replace('.sql','.down.sql'),import.meta.url),'utf8'); await db.exec(down); }
console.log('PASS: seven reversals in dependency order');
await db.close();
