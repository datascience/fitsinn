FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY ./frontend/package.json ./
COPY ./frontend/package-lock.json ./

RUN npm ci --legacy-peer-deps --no-audit --no-fund

COPY ./frontend/.env ./
COPY ./frontend/public ./public
COPY ./frontend/src ./src
RUN npm run build


FROM nginx:stable-alpine-slim
COPY --from=build /app/build /usr/share/nginx/html
COPY ./nginx/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]

