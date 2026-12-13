const http = require('http');
const config = require('./config');
const app = require('./app');
const { initWebSocket } = require('./websocket');

const server = http.createServer(app);
initWebSocket(server);

server.listen(config.port, () => {
  console.log(`PDF toolkit API listening on http://localhost:${config.port}`);
});
