import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Route every browser request locally. No credentials, email or database connection.
const browser=await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
try {
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('dialog',d=>d.accept());
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.host==='studio.invalid' && url.pathname==='/studio.html')
    return route.fulfill({contentType:'text/html',body:readFileSync(new URL('../studio.html',import.meta.url))});
   if(url.host==='studio.invalid' && /^\/(products|looks|outfits)\.json$/.test(url.pathname))
    return route.fulfill({json:{[url.pathname.slice(1,-5)]:[]}});
   return route.abort();
  });
  await page.addInitScript(()=>{
   const state=window.mock={user:null,writes:[],fail:false,rows:{
    products:[{id:'id-1',code:'DEMO',name:'Synthetic',category:'accessories',extra_data:{sizes:['M'],marker:'fixture'},verification_notes:'fixture',is_published:false}],
    looks:[{id:'look',title:'Example'}],outfits:[{id:'set',title:'Sample',items:[]}]
   }};
   const client={
    auth:{getSession:async()=>({data:{session:state.user?{user:{id:state.user}}:null}}),
      onAuthStateChange(cb){state.event=cb},
      signInWithOtp:async params=>{state.otp=params;return {}},
      signOut:async()=>{state.user=null;return {}}},
    from(table){return {
      select(){return this},eq(){return this},order(){return this},
      maybeSingle:async()=>({data:state.user==='admin'?{user_id:'admin'}:null}),
      range:async start=>state.fail===table?{error:new Error('test read failed')}:
          {data:state.rows[table].slice(start,start+1),count:state.rows[table].length},
      update(row){state.writes.push(row);return this},
      insert(row){state.writes.push(row);return this},
      delete(){this.eq=(key,value)=>{state.deleted=value;return this};return this},
      single:async()=>state.fail?{error:new Error('test write failed')}:{}
    }}
   };
   window.supabase={createClient:()=>client};
  });
  await page.goto('https://studio.invalid/studio.html?test=1#ignored');
  const click=selector=>page.locator(selector).click();
  const role=async user=>page.evaluate(async id=>{mock.user=id;await refreshAuth()},user);
  await page.fill('#adminEmail','test@example.invalid');
  await click('#sendMagic');
  assert.deepEqual(await page.evaluate(()=>mock.otp.options),{shouldCreateUser:false,emailRedirectTo:'https://studio.invalid/studio.html'});
  await role('member');
  assert(!await page.isVisible('#dbReload'));
  await role('admin');
  await click('#add');await page.fill('[data-key=code]','NEW');await page.fill('[data-key=name]','Example');await click('#save');
  assert.equal(await page.evaluate(()=>mock.writes.length),0);
  await page.evaluate(()=>{mock.fail='outfits'});
  await click('#dbReload');
  assert.equal(await page.evaluate(()=>databaseSnapshotLoaded),false);
  await page.evaluate(()=>{mock.fail=false;mock.rows.products.push({id:'id-2',code:'TWO',name:'Second'})});
  await click('#dbReload');await page.waitForFunction(()=>databaseSnapshotLoaded);
  assert.equal(await page.locator('.entry').count(),2);
  await page.locator('.entry').first().click();
  assert.equal(await page.inputValue('[data-key=category]'),'accessories');
  await page.fill('[data-key=name]','Edited');
  await page.evaluate(()=>{mock.fail=true});
  await click('#save');
  assert.equal(await page.evaluate(()=>collection()[0].name),'Synthetic');
  await page.evaluate(()=>{mock.fail=false});
  await click('#save');
  assert.equal(await page.evaluate(()=>mock.writes.at(-1).extra_data.marker),'fixture');
  assert.equal(await page.evaluate(()=>mock.writes.at(-1).verification_notes),'fixture');
  const dl=page.waitForEvent('download');await click('#export');
  const download=await dl;
  assert.equal(JSON.parse(readFileSync(await download.path())).products[0].name,'Edited');
  await download.delete();
  await click('#delete');
  assert.equal(await page.evaluate(()=>mock.deleted),'id-1');
  await click('#add');
  await page.fill('[data-key=code]','THREE');await page.fill('[data-key=name]','Created');
  await click('#save');
  assert.equal(await page.evaluate(()=>mock.writes.at(-1).id),'THREE');
  assert.equal(await page.evaluate(()=>mock.writes.at(-1).is_published),false);
  for(const tab of ['looks','outfits']){
   await click('[data-kind='+tab+']');await click('.entry');await click('#save');
   assert.equal(await page.evaluate(()=>mock.writes.at(-1).id),tab==='looks'?'look':'set');
  }
  await click('#dbLogout');
  assert(await page.evaluate(()=>!databaseSnapshotLoaded && !dbReady && !draft && collection().length===0 && !localStorage.getItem('jieallure-studio-local-v1')));
  assert.deepEqual(errors,[]);
  console.log(width,'PASS Studio mocked session, paging, CRUD, export, rejection and logout');
  await page.close();
 }
} finally {await browser.close()}
