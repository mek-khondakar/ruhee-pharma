FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json *.html *.js *.css manifest.webmanifest robots.txt sitemap.xml ./
COPY --chown=node:node assets ./assets
COPY --chown=node:node backend/*.mjs backend/website-defaults.json ./backend/
USER node
ENV HOST=0.0.0.0 PORT=8080 RUHEE_DATA_DIR=/data
EXPOSE 8080
CMD ["node","backend/server.mjs"]
