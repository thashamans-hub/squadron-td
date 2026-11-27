FROM node:20-alpine
WORKDIR /app
COPY package.json server.js ./
COPY src ./src
COPY assets ./assets
COPY index.html double-h.html double-h.js styles.css ./
ENV PORT=3000 HOST=0.0.0.0
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.js"]
