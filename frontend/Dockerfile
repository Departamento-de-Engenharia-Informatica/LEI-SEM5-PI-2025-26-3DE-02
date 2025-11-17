FROM node:18-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --silent
COPY . .
RUN npm run build

FROM nginx:stable-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
# Multi-stage build: build with Node, serve static files with nginx
FROM node:20-alpine AS build
WORKDIR /app

# Allow injecting the API base URL at build time (Vite reads VITE_ prefixed vars)
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL:-http://localhost:5000/api}

# Install dependencies and build
COPY package*.json ./
RUN npm ci --silent
COPY . .
RUN npm run build

# Production image with nginx
FROM nginx:stable-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html

# Optional: add a small nginx.conf to route SPA if needed
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
