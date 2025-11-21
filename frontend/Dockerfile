FROM node:20-alpine AS build
WORKDIR /app

# Accept build arguments for API URLs
ARG VITE_API_BASE_URL=https://api.freeportmalta.xyz/api
ARG VITE_PROLOG_API_URL=https://scheduling.freeportmalta.xyz

# Set them as environment variables for the build
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_PROLOG_API_URL=$VITE_PROLOG_API_URL

COPY package*.json ./
RUN npm ci --only=production --ignore-scripts && npm cache clean --force
COPY . .
RUN npm run build

FROM nginx:alpine
RUN rm -rf /usr/share/nginx/html/*
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]