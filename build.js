// node build.js : packs the page and its scripts into one file, dist/index.html (and docs/index.html, which GitHub serves), so a browser can never mix old and new files.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, f);
const out = fs.readFileSync(at('index.html'), 'utf8').replace(/<script src="(.+?)"><\/script>/g, (_, f) => '<script>\n' + fs.readFileSync(at(f), 'utf8') + '\n</script>');
if (/<script src/.test(out)) throw new Error('a script was left out'); fs.mkdirSync(at('dist'), { recursive: true }); fs.writeFileSync(at('dist/index.html'), out); fs.mkdirSync(at('docs'), { recursive: true }); fs.writeFileSync(at('docs/index.html'), out); console.log('dist/index.html', out.length);
