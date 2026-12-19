# --- сборка React (Vite) ---
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# VITE_* вшиваются в бандл при сборке, поэтому передаём их как build args
ARG VITE_API_URL=/api
ARG VITE_USE_MOCK=false
ARG VITE_PAGE_SIZE=6
ENV VITE_API_URL=$VITE_API_URL \
    VITE_USE_MOCK=$VITE_USE_MOCK \
    VITE_PAGE_SIZE=$VITE_PAGE_SIZE
RUN npm run build

# --- раздача через nginx ---
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
