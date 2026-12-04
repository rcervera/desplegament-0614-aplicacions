// Servidor d'aplicacions: Node.js + Express
const express = require('express');
const helmet = require('helmet');
const pool = require('./db');

const app = express();
app.disable('x-powered-by');                 // no diguis quina tecnologia hi ha al darrere
// Capçaleres HTTP de seguretat. Dues les desactivem perquè el TLS (HTTPS)
// és cosa de Nginx, no de l'app: si l'app les enviés per HTTP, el navegador
// intentaria passar el formulari a https i deixaria de funcionar.
app.use(helmet({
  contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  strictTransportSecurity: false
}));
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', true);                // fes cas de les capçaleres X-Forwarded-* de Nginx

// Registre de cada petició: amb trust proxy, req.ip és la IP real del client
app.use(function (req, res, next) {
  console.log(new Date().toISOString() + ' ' + req.method + ' ' + req.url +
    ' client=' + req.ip + ' proto=' + req.protocol);
  next();
});

function escapeHtml(text) {
  var s = (text === null || text === undefined) ? '' : String(text);
  return s
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;');
}

function renderPage(items) {
  var head =
    '<!DOCTYPE html>' +
    '<html lang="ca">' +
    '<head><meta charset="UTF-8">' +
    '<title>Directori de Contactes - Node</title>' +
    '<style>' +
    'body { font-family: sans-serif; background: #f4f4f4; padding: 20px; }' +
    '.container { max-width: 500px; background: white; padding: 20px; margin: auto; border-radius: 8px; }' +
    'input { width: 100%; padding: 10px; margin: 10px 0; box-sizing: border-box; }' +
    'button { background: #61dafb; border: none; padding: 10px; width: 100%; cursor: pointer; font-weight: bold; }' +
    'ul { list-style: none; padding: 0; }' +
    'li { background: #eee; margin: 5px 0; padding: 10px; border-radius: 4px; }' +
    '</style></head><body><div class="container">' +
    '<h1>Directori de Contactes (Node/Express)</h1>' +
    '<form method="POST">' +
    '<input type="text" name="nom" placeholder="Nom complet" required>' +
    '<input type="email" name="email" placeholder="Correu electronic">' +
    '<button type="submit">Afegir Contacte</button>' +
    '</form><hr><h2>Contactes Registrats</h2><ul>';
  var foot = '</ul></div></body></html>';
  return head + items + foot;
}

app.get('/', function (req, res) {
  pool.query('SELECT * FROM contactes ORDER BY id DESC').then(function (result) {
    var rows = result[0];
    var items = rows.map(function (c) {
      return '<li><strong>' + escapeHtml(c.nom) + '</strong><br><small>' + escapeHtml(c.email) + '</small></li>';
    }).join('');
    res.send(renderPage(items));
  }).catch(function (err) {
    res.status(500).send('Error de connexio: ' + err.message);
  });
});

app.post('/', function (req, res) {
  var nom = req.body.nom;
  var email = req.body.email;
  if (!nom) {
    return res.redirect('/');
  }
  pool.query('INSERT INTO contactes (nom, email) VALUES (?, ?)', [nom, email]).then(function () {
    res.redirect('/');
  }).catch(function (err) {
    res.status(500).send('Error en desar: ' + err.message);
  });
});

// Comprovació de salut: la fa servir el healthcheck de Docker
app.get('/salut', function (req, res) {
  res.json({ estat: 'ok' });
});

var port = process.env.PORT || 3000;
var server = app.listen(port, function () {
  console.log('Servidor Express escoltant al port ' + port);
});

// docker stop envia SIGTERM: tanquem ordenadament (si no, Docker espera 10 s i fa SIGKILL)
process.on('SIGTERM', function () {
  console.log('SIGTERM rebut: aturant el servidor...');
  server.close(function () {
    pool.end().finally(function () { process.exit(0); });
  });
});
