// Genera audio-embed.js a partir del primer .mp3 encontrado en la carpeta del proyecto.
// Permite abrir index.html con doble clic (file://) manteniendo el análisis Web Audio en tiempo real.
// Uso:  node tools/embed-audio.js
const fs = require('fs');
const path = require('path');
const dir = path.resolve(__dirname, '..');
const mp3 = fs.readdirSync(dir).find(f => f.toLowerCase().endsWith('.mp3'));
if (!mp3) { console.error('No se encontró ningún .mp3 en', dir); process.exit(1); }
const b64 = fs.readFileSync(path.join(dir, mp3)).toString('base64');
fs.writeFileSync(path.join(dir, 'audio-embed.js'),
  `/* Auto-generado por tools/embed-audio.js a partir de: ${mp3.replace(/\*\//g, '')} */\n` +
  `window.__AUDIO_EMBED__={name:${JSON.stringify(mp3)},type:"audio/mpeg",b64:"${b64}"};\n`);
console.log('audio-embed.js generado desde', mp3, '(' + (b64.length / 1048576).toFixed(1) + ' MB)');
