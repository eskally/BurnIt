FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

# Namesti produkcijske odvisnosti.
RUN npm ci

# Kopira preostalo kodo aplikacije v delovno mapo v kontejnerju
COPY . .

# Izpostavi vrata, na katerih bo aplikacija poslušala znotraj kontejnerja
EXPOSE 5000

# To zažene Node.js aplikacijo.
CMD [ "node", "server.js" ]

