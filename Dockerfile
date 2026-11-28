FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_SOUNDTRACK_BASE_URL
RUN npm run build && npm run build:server

FROM rust:1.88-bookworm AS rust-build
WORKDIR /app
COPY server-rust ./server-rust
RUN cargo build --release --locked --manifest-path server-rust/Cargo.toml

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4180 WUERFELWILD_DATA=/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force && install -d -o node -g node /data
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
COPY --from=rust-build /app/server-rust/target/release/browsercraft-server /usr/local/bin/browsercraft-server
USER node
VOLUME ["/data"]
EXPOSE 4180
HEALTHCHECK --interval=20s --timeout=3s --start-period=5s CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})"]
CMD ["browsercraft-server"]
