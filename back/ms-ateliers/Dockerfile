# Étape de construction
FROM node:22-alpine AS build
WORKDIR /app

# Copier les fichiers de package et installer les dépendances
COPY package*.json ./
# Le script « preinstall » du package relance « npm install » : sans ce retrait, l'installation se répète à l'infini.
RUN npm pkg delete scripts.preinstall && npm install --legacy-peer-deps

# Copier le reste des fichiers source
COPY . .

# Construire l'application
RUN npm run build

# Étape de production
FROM node:22-alpine AS production
WORKDIR /app

# Copier les fichiers de package et installer les dépendances de production
COPY package*.json ./
RUN npm install --omit=dev --legacy-peer-deps

# Copier les fichiers construits depuis l'étape de construction
COPY --from=build /app/dist ./dist
COPY --from=build /app/assets ./assets
COPY --from=build /app/storage ./storage

# Exposer le port
EXPOSE 3000

# Commande pour démarrer l'application
CMD ["node", "dist/main"]
