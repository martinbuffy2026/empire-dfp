# Container image for any host (Railway, Fly.io, Google Cloud Run, a VPS, etc.).
FROM node:20-slim
WORKDIR /app
# The server is self-contained and has no dependencies, so we only need the one file.
COPY package.json empire-server.js ./
RUN npm install --omit=dev
# Hosts set PORT; default to 8080 for local "docker run -p 8080:8080".
ENV PORT=8080
EXPOSE 8080
CMD ["node", "empire-server.js"]
