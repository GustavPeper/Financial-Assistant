import test from "node:test";
import assert from "node:assert/strict";
import { interpret, available } from "../src/lib/ai/interpret.ts";

const input = { message:"Vill dra ner på restauranger med 2 000 kr", stage:"recovery" as const };
const env = {AI_LIVE_ENABLED:"true",OPENAI_API_KEY:"fake",ANTHROPIC_API_KEY:"fake",OPENAI_MODEL:"test",ANTHROPIC_MODEL:"test"};
test("hosted calls require an independent explicit opt-in",async()=>{
 assert.deepEqual(available({...env,AI_LIVE_ENABLED:"false"}),["ollama"]);
 await assert.rejects(interpret("openai",input,{},async()=>assert.fail("no dispatch")));
});
for(const p of ["ollama","openai","anthropic"] as const)test(p+" maps a paraphrase to a supported category",async()=>{
 const content=JSON.stringify({intent:"Utemat"});
 const result=await interpret(p,input,env,async(url,init)=>{
   assert.match(String(init?.body),/restauranger/);
   if(p==="ollama"){
    assert.equal(String(url),"http://127.0.0.1:11434/api/chat");
    assert.equal(JSON.parse(String(init?.body)).format.type,"object");
    return Response.json({done:true,message:{content}});
   }
   return Response.json(p==="openai"?{status:"completed",output:[{type:"message",content:[{type:"output_text",text:content,annotations:[]}]}]}:
     {type:"message",stop_reason:"end_turn",content:[{type:"text",text:content}],usage:{input_tokens:10,output_tokens:8}});
 });
 assert.equal(result,"Utemat");
});
test("model cannot add amounts, confirm changes or choose unsupported actions",async()=>{
 for(const data of [{intent:"Utemat",amount:800},{intent:"confirm"},{intent:"target"}]){
   await assert.rejects(interpret("ollama",input,{},async()=>Response.json({done:true,message:{content:JSON.stringify(data)}})));
 }
});
