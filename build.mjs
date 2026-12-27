import fs from 'node:fs'
import http from 'node:http'
import send from './api/send.mjs'
const read=file=>fs.readFileSync(file,'utf8')
const html=read('index.html').replace('<script src="./node_modules/papaparse/papaparse.min.js"></script>',()=>'<script>'+read('node_modules/papaparse/papaparse.min.js')+'\n</script>')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',html)
fs.copyFileSync('node_modules/papaparse/LICENSE','dist/PapaParse-LICENSE.txt')
if(process.argv.includes('--serve'))http.createServer(async(req,res)=>{
 if(req.url==='/'||req.url==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 if(req.url==='/api/send'){
  let data=''
  req.setEncoding('utf8')
  for await(const chunk of req){data+=chunk;if(data.length>30000)return res.end()}
  try{req.body=JSON.parse(data)}catch{}
  res.status=code=>({json(obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}})
  return send(req,res)
 }
 res.writeHead(404);res.end()
}).listen(4187,'127.0.0.1')
