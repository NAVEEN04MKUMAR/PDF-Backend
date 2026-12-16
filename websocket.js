const { Server } = require('socket.io');
const config = require('./config');

/**
 * Real-time channel for the collaborative editor in the frontend.
 * New clients receive the current shared text; chat messages are broadcast to everyone.
 */
function initWebSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: config.corsOrigins.includes('*') ? true : config.corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  const currentEditorContent = 'This is the initial paragraph text.';

  io.on('connection', (socket) => {
    socket.emit('receive-initial-text', { text: currentEditorContent });

    socket.on('sendmessage', (message) => {
      io.emit('received message', message);
    });
  });

  return io;
}

module.exports = { initWebSocket };
