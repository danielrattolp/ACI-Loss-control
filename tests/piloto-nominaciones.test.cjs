const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const source=readFileSync(resolve(__dirname,'../app/app.js'),'utf8');
function boot(query) {
  const mem=new Map([['aci_ops',JSON.stringify([{code:'ACICH-26-006'}])]]);
  const requests=[];
  const c={document:{addEventListener(){}},window:{location:{search:query}}, URLSearchParams, Response, JSON,
    localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},
    fetch:(...args)=>{requests.push(args);return Promise.resolve(new Response('[]'))}};
  runInNewContext(source.split('// ===== INIT =====')[0],c);
  return {c,mem,requests};
}
const {c}=boot('?piloto=1');
test('precarga dos productos y no inventa viaje',()=>{
  const x=c.aciPilotParse('Buque: Ensayo\nPaís: Chile\nPuerto: San Vicente\nProductos: A;B');
  assert.equal(x.country,'CL');assert.equal(x.voyage,'');assert.equal(x.products.length,2);
});
test('marca valores contradictorios y contenido no apto para los formularios legados',()=>{
  assert.throws(()=>c.aciPilotParse('Buque: Uno\nVessel: Dos'),/distintos/);
  assert.throws(()=>c.aciPilotParse('Buque: <valor>'),/caracteres/);
});
test('compara duplicados dentro de la misma empresa, no entre empresas',()=>{
  const ops=[{code:'DEMO',clients:[{empresa_id:'X',ref:' REF-01 '}]}];
  assert.equal(c.aciPilotMatchOp(ops,[{empresa_id:'X',ref:'ref-01'}]).code,'DEMO');
  assert.equal(c.aciPilotMatchOp(ops,[{empresa_id:'Y',ref:'ref-01'}]),undefined);
  assert.equal(c.aciPilotMatchOp(ops,[{empresa_id:'X',ref:''}]),undefined);
});
test('toma cifras por producto y no sustituye NSV vacío o incoherente',()=>{
  const op={products:[{crudeName:'A'},{crudeName:'B'}],modules:{'ullage-arribo':{_activeProdIdx:1,summary:{gsv60:'200',gsvVef:'250'},totals:{nsv:'220'},_prodStore:{0:{summary:{gsv60:'100'},totals:{nsv:''}}}}}};
  const [a,b]=c.aciPilotCertificateRows(op);
  assert.equal(a.gsv,100);assert.equal(a.nsv,null);assert.equal(b.gsv,200);assert.equal(b.nsv,null);
});
test('requiere seleccionar el ullage para el certificado',()=>{
  c.document={querySelector:(s)=>({checked:s.includes('certificado-piloto')})};
  assert.throws(()=>c.aciPilotPreset(),/Ullage/);
  c.document={querySelector:(s)=>({checked:/certificado-piloto|ullage-arribo/.test(s)})};
  const p=c.aciPilotPreset();
  assert.ok(p.modules['ullage-arribo']);assert.ok(p.modules['preinforme-piloto']);
  assert.equal(p.modules['discharge-record'],undefined);
});
test('nunca escribe contra el servidor ni toca claves operativas en piloto',async()=>{
  const {c,mem,requests}=boot('?piloto=1');
  c.saveOp({id:'ficticio'});c.saveCounters({CL:2});await c.syncFromServer();
  const blocked=await c.aciFetch('/api/ops',{method:'DELETE'});
  assert.equal(blocked.status,503);assert.equal(requests.length,0);
  assert.equal(JSON.parse(mem.get('aci_ops'))[0].code,'ACICH-26-006');
  assert.equal(JSON.parse(mem.get('aci_pilot_ops_v1'))[0].id,'ficticio');
});
test('fuera del piloto mantiene las claves y la llamada al servidor',async()=>{
  const {c,requests}=boot('');
  assert.equal(c.loadOps()[0].code,'ACICH-26-006');
  await c.aciFetch('/api/ops');
  assert.equal(requests.length,1);
});
