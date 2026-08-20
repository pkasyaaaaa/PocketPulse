FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY init.sql ./

EXPOSE 5000

CMD ["node", "server.js"]
