FROM node:18-alpine

WORKDIR /workspace

COPY frontend/package.json package.json
RUN npm install

COPY frontend/ .

EXPOSE 5173

CMD ["npm", "run", "dev"]
