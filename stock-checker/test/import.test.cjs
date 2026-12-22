const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const kit=require("../../packages/mtg-report-kit/report-kit.js");
const links=require("../../packages/mtg-report-kit/store-links.js");
const app=fs.readFileSync(path.join(__dirname,"../app.js"),"utf8");

// Minimal DOM harness: exercise the real application's import handler and rendering,
// without making HTTP requests (including optional Scryfall art lookup).
function mount(){
 const elements=new Map();
 function get(id){
  if(!elements.has(id))elements.set(id,{
   value:"",hidden:true,innerHTML:"",textContent:"",style:{},listeners:{},options:[],
   classList:{add(){},toggle(){}},addEventListener(event,handler){this.listeners[event]=handler;},
   replaceChildren(...options){this.options=options;},setAttribute(){}
  });
  return elements.get(id);
 }
 const doc={getElementById:get,querySelectorAll:()=>[],addEventListener(){}};
 vm.runInNewContext(app,{window:{MTGReportKit:kit,MTGStoreLinks:links},document:doc,
  Option:function(label,value){this.label=label;this.value=value;}});
 return get;
}
function file(name,contents){return{name,size:contents.length,text:async()=>contents};}
const data="carta;preco_loja;loja;loja_id;origem\nSol Ring;5,00;Armageddon Card Shop;7500;Want\n";
test("Dashboard importa o relatório canônico e renderiza Armageddon com link e filtro",async()=>{
 const get=mount();
 await get("filesInput").listeners.change({target:{files:[file("oportunidades.csv",data)]}});
 assert.equal(get("dashboard").hidden,false);
 assert.match(get("importStatus").textContent,/Dados carregados localmente: 1 linhas/);
 assert.deepEqual(Array.from(get("storeFilter").options,o=>o.value),["","Armageddon Card Shop"]);
 assert.match(get("offerResults").innerHTML,/www\.armageddoncardshop\.com/);
});
test("Dashboard importa um relatório legado sem arquivo canônico",async()=>{
 const get=mount();
 const legacy=data.replace("Armageddon Card Shop;7500","Taberna Geek;41369");
 await get("filesInput").listeners.change({target:{files:[file("oportunidades_es.csv",legacy)]}});
 assert.equal(get("dashboard").hidden,false);
 assert.match(get("offerResults").innerHTML,/Taberna Geek/);
});
