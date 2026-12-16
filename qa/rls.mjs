import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Fresh in-memory PostgreSQL only. No connection string or project keys.
const db = new PGlite();
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const query = async sql => (await db.query(sql)).rows;
const admin = '00000000-0000-0000-0000-000000000001';
const member = '00000000-0000-0000-0000-000000000002';
const blocks = [...read('docs/security/rls-review.md').matchAll(/```sql\n([\s\S]*?)```/g)].map(m=>m[1]);
assert.equal(blocks.length,3);
try {
 await db.exec(`
 create role anon;
 create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as
 $$ select nullif(current_setting('demo.uid',true),'')::uuid $$;
 insert into auth.users values ('${admin}'),('${member}');
 `);
 await db.exec(read('supabase/schema.sql').replace('create extension if not exists pgcrypto;', ''));
 await db.exec(`
 alter table products add column code text, add column name text, add column brand text,
 add column category text, add column category_label text, add column price_idr integer,
 add column status text, add column image_url text, add column description text,
 add column gallery jsonb, add column marketplaces jsonb, add column extra_data jsonb,
 add column verification_notes text;
 insert into admin_users(user_id) values ('${admin}');
 insert into products(id,data,is_published,verification_notes,marketplaces,gallery,extra_data)
 values ('demo','{}',true,'PRIVATE','{"shopee":{"commission_note":"PRIVATE"}}',
 '[{"src":"demo","internal":"PRIVATE"}]','{"internal":"PRIVATE"}'),('draft','{}',false,null,null,null,null);
 grant truncate on products, looks, outfits, admin_users to anon,authenticated;
 grant select(verification_notes) on products to anon;
 `);
 await db.exec(read('supabase/public_catalog_products.sql'));
 await db.exec(blocks[0]);
 // Keep both review blocks in a single simulation transaction, then roll back.
 await db.exec(blocks[1].replace(/rollback;\s*$/i,''));
 const denied = async sql => {
   await db.exec('savepoint check_denial');
   await assert.rejects(db.query(sql),e=>e.code==='42501');
   await db.exec('rollback to check_denial');
 };
 for(const role of ['anon','authenticated']){
   await db.exec('set local role '+role);
   const rows=await query('select * from public_catalog_products');
   assert.deepEqual(rows.map(r=>r.id),['demo']);
   assert(!JSON.stringify(rows).includes('PRIVATE'));
   assert(!('verification_notes' in rows[0]));
   for(const table of ['products','looks','outfits','admin_users']){
     const [r]=await query(`select has_table_privilege(current_user,'${table}','TRUNCATE') as allowed`);
     assert.equal(r.allowed,false);
   }
   if(role==='anon'){
     await denied('select verification_notes from products');
     await denied('select user_id from admin_users');
   }else{
     await db.exec(`set local demo.uid='${member}'`);
     assert.equal((await query('select * from products')).length,0);
     assert.equal((await query('select user_id from admin_users')).length,0);
     assert.equal((await query("update products set name='demo' returning id")).length,0);
   }
   await denied("insert into products(id,data) values ('blocked','{}')");
   await db.exec('reset role');
 }
 await db.exec(blocks[2].replace(/^begin;/i,'').replace(/rollback;\s*$/i,''));
 await db.exec("set local role anon");
 for(const t of ['looks','outfits'])await denied('select id from '+t);
 await db.exec(`reset role;set local role authenticated;set local demo.uid='${member}'`);
 for(const t of ['looks','outfits'])await denied(`insert into ${t}(id,data) values ('blocked','{}')`);
 await db.exec(`set local demo.uid='${admin}'`);
 assert.equal((await query('select user_id from admin_users')).length,1);
 assert.equal((await query('select * from products')).length,2);
 for(const t of ['products','looks','outfits']){
   await db.exec(`insert into ${t}(id,data) values ('temporary','{}')`);
   assert.equal((await query(`update ${t} set is_published=true where id='temporary' returning id`)).length,1);
   assert.equal((await query(`delete from ${t} where id='temporary' returning id`)).length,1);
 }
 await db.exec('rollback');
 console.log('PASS: in-memory role checks, public projection, admin CRUD, editorial restrictions, TRUNCATE privileges, rollback');
} finally {await db.close()}
