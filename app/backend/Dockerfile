FROM node:20-slim

WORKDIR /usr/src/app

# Installation des dépendances (couche mise en cache si package*.json inchangé)
COPY package*.json ./
RUN npm install --omit=dev

# Copie du code source
COPY . .

# Utilisateur non-root pour la sécurité
USER node

EXPOSE 3001

CMD ["node", "server.js"]
