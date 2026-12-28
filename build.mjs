// Gathers the pages for the online version: the street at the front, the original prototype at /ride/.
import fs from 'node:fs'; fs.rmSync('dist', { recursive: true, force: true }); fs.cpSync('app/public', 'dist', { recursive: true });
for (const d of ['css', 'js', 'fonts', 'vendor', 'index.html']) fs.cpSync(`prototype/${d}`, `dist/ride/${d}`, { recursive: true }); console.log('Pages are in dist/');
