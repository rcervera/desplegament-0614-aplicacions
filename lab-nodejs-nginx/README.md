# Node.js + Express darrere de Nginx, amb MySQL

Un servidor web (**Nginx**) és la porta d'entrada d'un servidor d'aplicacions
(**Node.js + Express**), que és l'únic que parla amb la base de dades (**MySQL**).
Només Nginx publica un port cap a fora.

| Petició | Qui la respon |
|---|---|
| `/static/...` (CSS, imatges) | **Nginx**, directament des del disc, amb memòria cau (7 dies) i gzip. No arriba mai a Node. |
| qualsevol altra | Nginx la reenvia (`proxy_pass`) a `app:3000`, que consulta MySQL i genera l'HTML. |
| si l'app no respon | **Nginx** retorna la seva pàgina `50x.html`. |

Per què Nginx i no publicar directament el port 3000 de Node? Perquè serveix els
estàtics molt més de pressa, dona la cara amb una pàgina d'error quan l'app cau,
és l'únic punt d'entrada (l'app i la BD queden amagades), i és on es configura
l'HTTPS i, més endavant, el repartiment de càrrega.

![Com queden els contenidors](arquitectura.png)

```
lab-nodejs-nginx/
├── bd/
│   ├── Dockerfile               # mysql:8.4 + initdb
│   └── initdb/01-contactes.sql  # taula contactes + 2 contactes (només el 1r cop)
├── app/
│   ├── Dockerfile               # node:22-alpine, npm ci, USER node
│   ├── package.json / package-lock.json
│   ├── db.js                    # pool de connexions (variables RDS_*)
│   ├── server.js                # rutes /, POST / i /salut (sense HTML)
│   └── views/                   # plantilles EJS
│       ├── index.ejs            # formulari + llista de contactes
│       └── partials/            # cap.ejs i peu.ejs, comuns a totes les pàgines
├── nginx/
│   ├── Dockerfile               # nginx:alpine + default.conf + estàtics
│   ├── default.conf             # /static/ des del disc, la resta → proxy_pass http://app:3000
│   ├── 50x.html                 # pàgina d'error si l'app no respon
│   └── static/                  # css/estils.css, img/logo.svg
├── docker-compose.yml           # els tres serveis junts
├── arquitectura.png
└── captura-app.png             # com s'ha de veure al navegador
```

| Contenidor | Imatge | Port | Paper |
|---|---|---|---|
| `nginx` | `contactes-nginx:1.0` | **8400** → 80 | porta d'entrada: estàtics, pàgina d'error i proxy invers |
| `app` | `contactes-app:1.0` | 3000 (intern) | servidor d'aplicacions: dades de MySQL + plantilles EJS |
| `bd` | `contactes-bd:1.0` | 3306 (intern) | base de dades, volum `dades_contactes` |

Totes les ordres s'executen a la VM, des de `~/desplegament-0614-aplicacions/lab-nodejs-nginx`.

```sh
su -c "apk add git"     # només la primera vegada
git clone https://github.com/rcervera/desplegament-0614-aplicacions.git
cd desplegament-0614-aplicacions/lab-nodejs-nginx
```

Regla de VirtualBox (Xarxa › Adaptador 1 (NAT) › Avançat › Reenviament de ports):

| Nom      | Protocol | IP amfitrió | Port amfitrió | Port convidat |
|----------|----------|-------------|---------------|---------------|
| node8400 | TCP      | 127.0.0.1   | 8400          | 8400          |

---

## Part A · Pas a pas, contenidor a contenidor

L'ordre importa: **bd → app → nginx**. Cada contenidor es prova abans d'aixecar el següent.

### 0. Xarxa i volum

```sh
docker network create xarxa-contactes
docker volume create dades_contactes
```

### 1. Base de dades (`bd`)

```sh
docker build -t contactes-bd:1.0 ./bd
docker run -d --name bd --network xarxa-contactes \
  -e MYSQL_ROOT_PASSWORD=secret1234 \
  -e MYSQL_DATABASE=contactes \
  -e MYSQL_USER=daw -e MYSQL_PASSWORD=daw1234 \
  -v dades_contactes:/var/lib/mysql \
  contactes-bd:1.0
docker logs -f bd          # espera "ready for connections" ... port: 3306 (Ctrl+C)
```

Prova:

```sh
docker exec -it bd mysql -udaw -pdaw1234 contactes -e "SHOW TABLES; SELECT * FROM contactes;"
```

✔ Hi ha d'haver la taula `contactes` amb 2 files.

### 2. Servidor d'aplicacions (`app`)

```sh
docker build -t contactes-app:1.0 ./app
docker run -d --name app --network xarxa-contactes \
  -e RDS_HOSTNAME=bd -e RDS_DB_NAME=contactes \
  -e RDS_USERNAME=daw -e RDS_PASSWORD=daw1234 -e RDS_PORT=3306 \
  contactes-app:1.0
docker logs app            # "Servidor Express escoltant al port 3000"
```

Proves (l'app **no** publica cap port: es prova des de dins de Docker):

```sh
docker exec app wget -qO- http://localhost:3000/salut          # des de dins del mateix contenidor
docker run --rm --network xarxa-contactes alpine \
  wget -qO- http://app:3000/                                   # des d'un altre contenidor, pel NOM "app"
curl -m 3 http://localhost:3000/                               # des de la VM: falla, el port no és publicat
docker exec app wget -qO- http://localhost:3000/static/css/estils.css   # 404: els estàtics NO són a l'app
```

✔ `/salut` respon `{"estat":"ok"}` i `/` retorna l'HTML amb els 2 contactes
(prova que l'app arriba a `bd`). L'últim `curl` ha de fallar.

### 3. Servidor web (`nginx`)

```sh
docker build -t contactes-nginx:1.0 ./nginx
docker run -d --name nginx --network xarxa-contactes -p 8400:80 contactes-nginx:1.0
docker ps                  # bd, app i nginx en marxa; només nginx té PORTS 0.0.0.0:8400->80
```

Proves:

```sh
curl -I http://localhost:8400/                 # 200 OK, Server: nginx + capçaleres de Helmet
curl http://localhost:8400/salut               # la respon Express, a través de Nginx
curl -d "nom=Anna Soler&email=anna@exemple.cat" http://localhost:8400/   # afegeix un contacte (302)
docker exec bd mysql -udaw -pdaw1234 contactes -e "SELECT * FROM contactes;"  # ja hi és
docker logs app                                # cada petició, amb la IP real del client

curl -I http://localhost:8400/static/css/estils.css   # el respon Nginx: Cache-Control, sense capçaleres de Helmet
docker logs app                                # cap petició a /static/: no han arribat a Node
```

Navegador de l'amfitrió: <http://localhost:8400>

![L'aplicació al navegador](captura-app.png)

> **Prova-ho:** si aixeques `nginx` sense que existeixi `app`, Nginx no arrenca:
> `docker logs nginx` mostra `host not found in upstream "app"`.
> Si atures només l'app (`docker stop app`), Nginx respon **502 Bad Gateway** amb la seva
> pàgina `50x.html`, i els fitxers de `/static/` continuen funcionant.

### 4. Neteja de la part A

```sh
docker rm -f nginx app bd
docker network rm xarxa-contactes
docker volume rm dades_contactes
```

---

## Part B · Tot junt amb Docker Compose

El `docker-compose.yml` fa exactament el mateix que la part A (mateixes imatges,
mateixos noms `bd`, `app`, `nginx`), i a més espera que cada servei estigui
**healthy** abans d'arrencar el següent.

```sh
docker compose up -d --build
docker compose ps                          # bd i app (healthy), nginx (running)
curl -I http://localhost:8400/
docker compose logs -f app                 # Ctrl+C
```

També es pot provar servei a servei:

```sh
docker compose exec bd mysql -udaw -pdaw1234 contactes -e "SELECT * FROM contactes;"
docker compose exec app wget -qO- http://localhost:3000/salut
docker compose exec nginx wget -qO- http://app:3000/salut
curl -I http://localhost:8400/static/css/estils.css          # el respon Nginx sol
docker compose stop app && curl -I http://localhost:8400/    # 502 Bad Gateway
docker compose start app
```

Prova de rendiment:

```sh
docker run --rm --network host httpd:2.4-alpine ab -n 200 -c 20 http://localhost:8400/
```

Neteja:

```sh
docker compose down -v     # atura i elimina contenidors, xarxa i volum
```
