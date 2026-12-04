# Laboratori · Base de dades MySQL per a l'aplicació de contactes
FROM mysql:8.4

# Zona horària del servidor (data_registre, NOW()...)
ENV TZ=Europe/Madrid

# Scripts d'inicialització: MySQL els executa SOLS la primera vegada,
# quan arrenca amb el volum de dades buit
COPY initdb/ /docker-entrypoint-initdb.d/

# Les dades han de viure fora del contenidor, en un volum
VOLUME /var/lib/mysql

EXPOSE 3306

# Les contrasenyes NO van aquí: es passen amb -e MYSQL_ROOT_PASSWORD=...
# al docker run o a la secció environment del docker-compose.yml
