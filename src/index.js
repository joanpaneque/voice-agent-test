const Fastify = require('fastify');
const fastifyWebsocket = require('@fastify/websocket');

const fastify = Fastify({ logger: true });

// Ruta principal - responde a peticiones GET
fastify.get('/', async (request, reply) => {
  return { 
    message: '¡Hola! El servidor Fastify está funcionando correctamente.',
    timestamp: new Date().toISOString()
  };
});

// Ruta de ejemplo para peticiones POST
fastify.post('/api/echo', async (request, reply) => {
  return { 
    received: request.body,
    message: 'Datos recibidos correctamente'
  };
});

const start = async () => {
  try {
    await fastify.register(async function (fastify) {
      await fastify.register(fastifyWebsocket);

      fastify.get('/ws', { websocket: true }, (socket, request) => {
        fastify.log.info('Cliente WebSocket conectado');

        socket.on('message', (message) => {
          const data = message.toString();
          fastify.log.info({ data }, 'Mensaje recibido');
          socket.send(JSON.stringify({ echo: data, timestamp: new Date().toISOString() }));
        });

        socket.on('close', () => {
          fastify.log.info('Cliente WebSocket desconectado');
        });
      });
    });

    const host = process.env.HOST || '0.0.0.0';
    const port = parseInt(process.env.PORT || '3000', 10);

    await fastify.listen({ host, port });

    // Workaround IPv6: reenviar upgrade a todos los servidores (fix 404 con localhost)
    const { kServerBindings } = require('fastify/lib/symbols.js');
    const servers = fastify[kServerBindings] || [];
    const mainServer = fastify.server;
    servers.forEach((server) => {
      if (server !== mainServer) {
        server.on('upgrade', (...args) => mainServer.emit('upgrade', ...args));
      }
    });

    console.log(`Servidor escuchando en http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
