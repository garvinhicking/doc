import {readFileSync, writeFileSync} from 'node:fs'
const read = name => readFileSync(name,'utf8')
const source = read('dist/index.html')
const css = read('dist'+source.match(/href="(\/assets\/[^"]+.css)"/)[1])
 .replace(/url\((\/assets\/[^)]+\.woff2)\)/g,(_,name)=>'url(data:font/woff2;base64,'+readFileSync('dist'+name).toString('base64')+')')
const js = read('dist'+source.match(/src="(\/assets\/[^"]+.js)"/)[1])
const licenses=['LICENSE','public/licenses/lilita-one.txt','public/licenses/nunito.txt'].map(read).join('\n')
writeFileSync('dist/Zahnzirkus.html',source
 .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css+'</style>')
 .replace(/<script type="module"[^>]*><\/script>/,()=>'<script type="module">'+js+'</script>')
 +'\n<!-- Zahnzirkus GPL-3.0-or-later\n'+licenses+'\n-->')
