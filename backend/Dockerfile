FROM node:20-bullseye-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl libssl1.1 ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
COPY src ./src

RUN npm run prisma:generate

EXPOSE 5000

CMD ["node", "src/index.js"]
