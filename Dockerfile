# syntax=docker/dockerfile:1.6

# Build stage: compile the Vite app to static assets
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY tsconfig*.json ./
RUN npm install

# Copy the rest of the source and build
COPY . .
RUN npm run build

# Production stage: serve with nginx
FROM nginx:1.27-alpine AS production

# Copy custom nginx config for SPA routing
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from the previous stage
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
