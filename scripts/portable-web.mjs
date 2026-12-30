// Produces one offline HTML file. Inline the same game and artwork as the Vite build.
import {build} from 'vite';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const outfile = process.argv[2] || 'release/Sisyphus-Clicker.html';
const {output} = await build({
  base:'./', logLevel:'warn',
  build:{write:false, assetsInlineLimit:Infinity, modulePreload:false}
});
const js = output.find(file => file.type === 'chunk' && file.isEntry).code.replace(/<\/script/gi,'<\\/script');
const css = output.find(file => file.fileName.endsWith('.css')).source;
const hash = createHash('sha256').update(js.replace(/\r\n/g,'\n')).digest('base64');
const licenses = await Promise.all(['Barlow-Condensed','DM-Sans'].map(font => readFile('src/assets/'+font+'-LICENSE.txt','utf8')));
const html = output.find(file => file.fileName === 'index.html').source
  .replace(/<script type="module"[^>]*><\/script>/, () => '<script type="module">'+js+'</script>')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>'+css+'</style>')
  .replace(/script-src (?:&#39;|')self(?:&#39;|')/, "script-src 'sha256-"+hash+"'")
  .replace(/font-src (?:&#39;|')self(?:&#39;|')/, 'font-src data:')
  .replace('</body>', () => '<!-- '+licenses.join('\n').replaceAll('--','- -')+' -->\n</body>');
if (!html.includes(js) || !html.includes(css) || !html.includes('sha256-'+hash) ||
    output.some(file => /\.(png|ttf|woff2?)$/i.test(file.fileName))) throw Error('Incomplete offline package');
await mkdir(dirname(outfile),{recursive:true});
await writeFile(outfile,html);
console.log('Built '+outfile);
