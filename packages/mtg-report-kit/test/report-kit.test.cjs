const test = require("node:test");const assert=require("node:assert/strict");
const K=require("../report-kit.js");
test("CSV V3 com vírgula decimal, BOM e ponto-e-vírgula",()=>{
 const rows=K.parseCSV('\uFEFFcarta;preco_loja;diferenca_pct;deck\r\n"Tinybones, Bauble Burglar";6,00;1,87;"Piratas; Dimir"\r\n');
 assert.equal(rows[0].carta,"Tinybones, Bauble Burglar");assert.equal(rows[0].deck,"Piratas; Dimir");
 assert.equal(K.numberBR(rows[0].preco_loja),6);assert.equal(K.numberBR(rows[0].diferenca_pct),1.87);
});
test("aspas e quebras de linha",()=>{const r=K.parseCSV('a;b\n"X""Y";"c\nd"\n');assert.equal(r[0].a,'X"Y');assert.equal(r[0].b,"c\nd");});
test("escapar conteúdo remoto e restringir links",()=>{
 assert.equal(K.escapeHTML('<img src=x onerror="a">'),'&lt;img src=x onerror=&quot;a&quot;&gt;');
 assert.equal(K.safeURL('javascript:alert(1)'),null);
 assert.equal(K.safeURL('https://evil.com/?next=ligamagic.com.br'),null);
 assert.equal(K.safeURL('https://www.ligamagic.com.br/?view=cards/lista'),'https://www.ligamagic.com.br/?view=cards/lista');
});
test("valores ausentes e negativos",()=>{assert.equal(K.numberBR(''),null);assert.equal(K.numberBR('-97,05'),-97.05);assert.equal(K.numberBR('R$ 1.234,56'),1234.56);});
function mockFile(name,content){
 return {name,size:content.length,text:async()=>content};
}
const newCSV="carta;preco_loja;loja\nSol Ring;5,00;Armageddon Card Shop\n";
const oldCSV="carta;preco_loja;loja\nSol Ring;9,00;Taberna Geek\n";
test("oportunidades.csv funciona sem o nome legado",async()=>{
 const files=await K.readFiles([mockFile("oportunidades.csv",newCSV)]);
 assert.deepEqual(Object.keys(files),["oportunidades.csv"]);
 assert.equal(files["oportunidades.csv"][0].loja,"Armageddon Card Shop");
});
test("oportunidades_es.csv legado recebe chave canônica",async()=>{
 const files=await K.readFiles([mockFile("OPORTUNIDADES_ES.CSV",oldCSV)]);
 assert.deepEqual(Object.keys(files),["oportunidades.csv"]);
 assert.equal(files["oportunidades.csv"][0].loja,"Taberna Geek");
});
test("quando ambos existem, o canônico prevalece sem mesclar",async()=>{
 for(const list of [[mockFile("oportunidades_es.csv",oldCSV),mockFile("oportunidades.csv",newCSV)],
                    [mockFile("oportunidades.csv",newCSV),mockFile("oportunidades_es.csv",oldCSV)]]){
  const files=await K.readFiles(list);
  assert.equal(files["oportunidades.csv"].length,1);
  assert.equal(files["oportunidades.csv"][0].loja,"Armageddon Card Shop");
 }
 const empty=await K.readFiles([mockFile("oportunidades_es.csv",oldCSV),mockFile("oportunidades.csv","carta;preco_loja;loja\n")]);
 assert.deepEqual(empty["oportunidades.csv"],[]);
});
test("arquivos canônicos duplicados continuam sendo rejeitados",async()=>{
 await assert.rejects(async()=>K.readFiles([mockFile("oportunidades.csv",newCSV),mockFile("OPORTUNIDADES.CSV",oldCSV)]),/duplicados/);
});
