import { Server } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import ShareDB from 'sharedb';
// @ts-ignore
import ShareDBPostgres from 'sharedb-postgres';
// @ts-ignore
import WebSocketJSONStream from '@teamwork/websocket-json-stream';

export function setupShareDB(server: Server) {
  const db = ShareDBPostgres({
    connectionString: process.env.DATABASE_URL || 'postgres://admin:secret@localhost:5432/collab_editor'
  });
  
  const backend = new ShareDB({ db });

  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    if (request.url === '/sharedb') {
      wss.handleUpgrade(request, socket, head, (ws: WebSocket) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    const stream = new WebSocketJSONStream(ws);
    backend.listen(stream);
  });
}
