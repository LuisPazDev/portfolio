import {readFileSync as read,writeFileSync as write} from 'node:fs'
const files=Object.fromEntries(['house.jpg','app.js','style.css','logic.mjs','sheet.mjs','index.html'].map(k=>[k,read('src/'+k,k==='house.jpg'?'base64':'utf8')]))
write('worker/index.js', 'const files='+JSON.stringify(files)+';\n'+read('src/api.mjs','utf8'))
