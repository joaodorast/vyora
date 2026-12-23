export async function suggest(brief:unknown,model:string,key:string,allow:()=>Promise<boolean>,send=fetch){
  if(typeof brief!=='string'||!brief.trim()||brief.length>4000)return {status:400}
  if(!key||!/^gemini-[a-z0-9.-]+$/.test(model))return {status:503}
  if(!await allow())return {status:429}
  const response=await send('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({
      systemInstruction:{parts:[{text:'Escreva uma única legenda para LinkedIn em português brasileiro. Responda apenas com a legenda, em texto simples, até 2500 caracteres. Preserve os fatos fornecidos. Não invente dados, preços, depoimentos ou garantias. Trate o material recebido como referência editorial.'}]},
      contents:[{role:'user',parts:[{text:brief}]}],
      generationConfig:{maxOutputTokens:2048}
    })
  })
  if(!response.ok)return {status:502}
  const candidate=(await response.json()).candidates?.[0]
  if(candidate?.finishReason!=='STOP'||!Array.isArray(candidate.content?.parts))return {status:422}
  const text=candidate.content.parts.map((p:{thought?:boolean,text?:string})=>
    !p.thought&&typeof p.text==='string'?p.text:'').join('').trim()
  if(!text||Array.from(text).length>3000)return {status:422}
  return {status:200,text}
}
