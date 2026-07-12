# --- Étape 1 : build de l'application React avec Vite ---
FROM node:20-slim AS build

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# --- Étape 2 : image de production, légère ---
FROM node:20-slim

WORKDIR /usr/src/app

# On n'installe que les dépendances de production (express, http-proxy-middleware)
COPY package*.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY --from=build /usr/src/app/dist ./dist

USER node

EXPOSE 8080

CMD ["node", "server.js"]
