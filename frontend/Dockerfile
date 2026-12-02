FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Les URL sont celles vues par le navigateur, pas les noms de services Docker.
ARG VITE_API_URL_CLIENT=http://localhost:8001
ARG VITE_API_URL_MANAGER=http://localhost:8000
ARG VITE_API_URL_AGENT=http://localhost:8002
ARG VITE_GOOGLE_MAPS_API_KEY=
ENV VITE_API_URL_CLIENT=$VITE_API_URL_CLIENT \
    VITE_API_URL_MANAGER=$VITE_API_URL_MANAGER \
    VITE_API_URL_AGENT=$VITE_API_URL_AGENT \
    VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY

# tsc en mode natif (Go) peut saturer la mémoire en parallélisant trop.
ENV GOMAXPROCS=1

RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
