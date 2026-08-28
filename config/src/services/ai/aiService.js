async function openAIResponse({text,language,slang}){
  const key=process.env.OPENAI_API_KEY||process.env.AI_API_KEY;
  const model=process.env.OPENAI_MODEL||process.env.AI_MODEL||'gpt-5.6-luna';
  if(!key)throw new Error('OPENAI_API_KEY_MISSING');
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,input:[{role:'system',content:[{type:'input_text',text:`You are THANXIE AI. Respond in ${language||'English'}. If slang is enabled, use ${slang||'standard'} naturally. Keep answers helpful, warm and concise.`}]},{role:'user',content:[{type:'input_text',text}]}]})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(`OPENAI_API_FAILED:${response.status}`);
  const output=data.output_text || data.output?.flatMap(x=>x.content||[]).map(x=>x.text||'').filter(Boolean).join('\n') || '';
  if(!output)throw new Error('OPENAI_EMPTY_RESPONSE');
  return output;
}

export async function generateResponse({text,language='en',slang='standard'}){
  const provider=(process.env.AI_PROVIDER||'none').toLowerCase();
  if(provider==='openai')return openAIResponse({text,language,slang});
  if(provider==='none')return `AI provider is not configured. Set AI_PROVIDER=openai and OPENAI_API_KEY to enable THANXIE AI responses.`;
  throw new Error('UNSUPPORTED_AI_PROVIDER');
}
