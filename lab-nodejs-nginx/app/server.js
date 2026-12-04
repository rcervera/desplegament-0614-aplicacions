// Servidor d'aplicacions: Node.js + Express
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const pool = require('./db');

const app = express();

// Plantilles EJS: l'HTML viu a la carpeta views/, separat del codi
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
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

app.get('/', function (req, res) {
  pool.query('SELECT * FROM contactes ORDER BY id DESC').then(function (result) {
    // La lògica només prepara les dades; l'HTML és a views/index.ejs
    res.render('index', {
      contactes: result[0],
      hora: new Date().toLocaleTimeString('ca-ES', { timeZone: 'Europe/Madrid' })
    });
  }).catch(function (err) {
    res.status(500).type('text').send('Error de connexio: ' + err.message);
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
    res.status(500).type('text').send('Error en desar: ' + err.message);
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
