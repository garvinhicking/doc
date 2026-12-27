import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath, pathToFileURL} from 'node:url'
const read = name => readFileSync(name, 'utf8')
const sourcePath = 'dist/index.html'
const sourceUrl = pathToFileURL(sourcePath)
const resolveAsset = asset => fileURLToPath(new URL(asset, sourceUrl))
const source = read(sourcePath)
const cssMatch = source.match(/href="([^"]+\.css)"/)
if (!cssMatch) throw new Error('Vite build is missing CSS asset')
const cssPath = resolveAsset(cssMatch[1])
const css = read(cssPath)
 .replace(/url\(\s*(['"]?)([^'")]+\.woff2)\1\s*\)/g,(_,quote,name) => {
  const cleanName = name
  const fontPath = fileURLToPath(new URL(cleanName, pathToFileURL(cssPath)))
  return 'url(data:font/woff2;base64,' + readFileSync(fontPath).toString('base64') + ')'
 })
const jsMatch = source.match(/src="([^"]+\.js)"/)
if (!jsMatch) throw new Error('Vite build is missing JavaScript asset')
const js = read(resolveAsset(jsMatch[1]))
const licenses=['LICENSE','public/licenses/lilita-one.txt','public/licenses/nunito.txt'].map(read).join('\n')
writeFileSync('dist/Zahnzirkus.html',source
 .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css+'</style>')
 .replace(/<script type="module"[^>]*><\/script>/,()=>'<script type="module">'+js+'</script>')
 +'\n<!-- Zahnzirkus GPL-3.0-or-later\n'+licenses+'\n-->')
