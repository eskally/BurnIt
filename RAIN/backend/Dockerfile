FROM node:20-alpine AS builder

# Nastavi delovno mapo znotraj kontejnerja
WORKDIR /app

# 3. Kopiraj package.json in package-lock.json
COPY package*.json ./

# Namesti produkcijske odvisnosti.
# RUN npm install --only=production
RUN npm ci

# Kopira preostalo kodo aplikacije v delovno mapo v kontejnerju
COPY . .

# Izpostavi vrata, na katerih bo aplikacija poslušala znotraj kontejnerja
# Vrata morajo biti ista kot jih uporabljave v server.js
EXPOSE 5000

# Določi ukaz, ki se bo izvedel ob zagonu kontejnerja
# To zažene Node.js aplikacijo.
CMD [ "node", "server.js" ]

# v terminali zaženi "docker build -t burnit-backend ." ka se ti docker zbuilda na tvojon pcji
# Ukaz da zaženeš docker kontejner: 
# docker run -d -p 5001:5000 --name burnit-backend-container -e MONGODB_URI="mongodb://host.docker.internal:27017/BurnItDB" burnit-backend
# zdaj odpreš na brskalniki z localhost:5001
# 5001 san dala namesto 5000 ker na mojon laptopi drugače nejde ker ma macos nekšni proces na ton porti