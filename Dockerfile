# ---- build the React client ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY . .
# Set to false to hide the demo-login buttons on the sign-in page
ARG VITE_SHOW_DEMO_LOGINS=true
ENV VITE_SHOW_DEMO_LOGINS=$VITE_SHOW_DEMO_LOGINS
RUN npm run build

# ---- runtime: Express API that also serves the built client ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# Server dependencies only (installed standalone, outside the workspace)
COPY server/package.json server/
RUN cd server && npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server server
COPY --from=build /app/client/dist client/dist
USER node
EXPOSE 5000
CMD ["node", "server/src/index.js"]
