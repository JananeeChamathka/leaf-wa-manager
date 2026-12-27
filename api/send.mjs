import { timingSafeEqual, createHash } from 'node:crypto'
const digest = s => createHash('sha256').update(s).digest()
export default async function send(req,res){
  const reply=(code,message)=>res.status(code).json({message})
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')) return reply(400,'Expected JSON POST')
  const {WA_PASSWORD,WA_TOKEN,WA_PHONE_ID,WA_TO,WA_VERSION}=process.env
  if(!WA_TOKEN||!WA_PASSWORD||WA_PASSWORD.length<16||!/^\d+$/.test(WA_PHONE_ID||'')||!/^v\d+\.\d+$/.test(WA_VERSION||'')||!WA_TO) return reply(503,'Test sender is not configured')
  const {password,to,text,template}=req.body||{}
  if(typeof password!=='string'||!timingSafeEqual(digest(password),digest(WA_PASSWORD))) return reply(403,'Check the API password')
  if(typeof to!=='string'||!(/^[1-9]\d{7,14}$/).test(to)||!WA_TO.split(',').map(s=>s.trim()).includes(to)) return reply(422,'Only approved test recipients are allowed')
  if(typeof text!=='string'||!text.trim()||text.length>4096) return reply(422,'Check message length')
  const content=template===true?{type:'template',template:{name:'hello_world',language:{code:'en_US'}}}:{type:'text',text:{body:text}}
  try {
    const response=await fetch('https://graph.facebook.com/'+WA_VERSION+'/'+WA_PHONE_ID+'/messages',{
      method:'POST',headers:{Authorization:'Bearer '+WA_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({messaging_product:'whatsapp',to,...content}),signal:AbortSignal.timeout(15000)
    })
    const data=await response.json()
    if(response.ok&&data.messages?.[0]?.id) return reply(200,'Accepted by Meta')
    return reply(502,'Meta rejected the request. Check test number, template or chat window.')
  } catch {return reply(504,'Status unknown. Check WhatsApp before retrying.')}
}
