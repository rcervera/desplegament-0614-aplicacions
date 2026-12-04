# Laboratori · Nginx com a porta d'entrada: estàtics + proxy invers cap a l'app Node
FROM nginx:alpine

# Configuració: estàtics, proxy invers i pàgina d'error
COPY default.conf /etc/nginx/conf.d/default.conf

# Fitxers estàtics (CSS, imatges) i pàgina d'error pròpia
COPY static/ /usr/share/nginx/html/static/
COPY 50x.html /usr/share/nginx/html/50x.html

EXPOSE 80
