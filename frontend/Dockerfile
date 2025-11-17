# Multi-stage build: build with Node, serve static files with nginx
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies and build
COPY frontend/package*.json ./
RUN npm ci --silent
COPY frontend/ .
RUN npm run build

# Production image with nginx
FROM nginx:stable-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html

# Optional: add a small nginx.conf to route SPA if needed
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
