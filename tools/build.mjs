import { build } from 'esbuild'; import fs from 'fs'; import path from 'path';
const R = path.resolve(import.meta.dirname, '..'); const D = path.join(R, 'app'); fs.mkdirSync(D, { recursive: true });
const ids = JSON.parse(fs.readFileSync(path.join(R, 'tools/voice.json'), 'utf8')).map(v => v.id);
fs.writeFileSync(path.join(R, 'src/js/voices.gen.js'), ids.map(i => `import ${i} from '../../assets/voice/${i}.wav';`).join('\n') + `\nexport const VOICES={${ids.join(',')}};\n`);
const gb = path.join(R, 'assets/gi.bin'); if (!fs.existsSync(gb)) fs.writeFileSync(gb, ''); await build({ entryPoints: [path.join(R, 'src/js/main.js')], bundle: true, minify: true, format: 'iife', target: 'chrome130', loader: { '.wav': 'binary', '.bin': 'binary' }, outfile: path.join(D, 'game.js'), logLevel: 'warning' });
for (const f of ['index.html', 'style.css']) fs.copyFileSync(path.join(R, 'src', f), path.join(D, f)); fs.cpSync(path.join(R, 'src/fonts'), path.join(D, 'fonts'), { recursive: true }); console.log('build ok', (fs.statSync(path.join(D, 'game.js')).size / 1e6).toFixed(1) + ' MB');
