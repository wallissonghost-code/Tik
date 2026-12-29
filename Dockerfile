# Imagem oficial do Playwright: ja vem com o Chromium e as libs do sistema.
FROM mcr.microsoft.com/playwright:v1.48.0-jammy

WORKDIR /app

# Instala dependencias. --ignore-scripts pula o download do browser (a imagem ja tem).
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts

COPY . .

ENV NODE_ENV=production
# O Render injeta a porta via variavel PORT; o server.js ja usa ela.
EXPOSE 3000

CMD ["node", "server.js"]
