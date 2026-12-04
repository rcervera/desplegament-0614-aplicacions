# Laboratori · Servidor d'aplicacions Node.js + Express
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /usr/src/app

# 1r les dependències (capa que es reaprofita mentre package*.json no canviï)
COPY package*.json ./
RUN npm ci --omit=dev

# 2n el codi de l'aplicació i les plantilles
COPY server.js db.js ./
COPY views/ ./views/

# No executis l'aplicació com a root: la imatge ja porta l'usuari "node"
USER node

EXPOSE 3000
CMD ["node", "server.js"]
