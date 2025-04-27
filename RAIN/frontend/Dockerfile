# ./RAIN/frontend/Dockerfile

# Faza 1: Gradnja (če bi delala produkcijski build)
# FROM node:20-alpine as build
# WORKDIR /app
# COPY package*.json ./
# RUN npm install
# COPY . ./
# RUN npm run build

# Faza 2: Zagon razvojnega strežnika (za testiranje in razvoj)
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

# Kopiraj preostalo kodo
COPY . .

# Izpostavi privzeta vrata za React razvojni strežnik
EXPOSE 3000

# ukaz za zagon razvojnega strežnika
CMD ["npm", "start"]