FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY . .

RUN mkdir -p /app/logs
RUN npm install
RUN npx prisma generate
COPY prisma ./prisma/

COPY .env .env

#CMD ["sh", "-c", "npm run db:deploy"]
CMD ["sh", "-c", "npm run db:deploy && npm run start:dev"]
