import { Server } from 'http';
import WebSocket, { WebSocketServer } from 'ws';

interface PresenceData {
  userId: string;
  roomCode: string;
  cursor: { lineNumber: number; column: number } | null;
  selection: any | null;
  color: string;
  name: string;
}

export function setupPresence(server: Server) {
  const wss = new WebSocketServer({ noServer: true });
  
  // Map<roomCode, Map<userId, PresenceData>>
  const rooms = new Map<string, Map<string, PresenceData>>();

  server.on('upgrade', (request, socket, head) => {
    if (request.url === '/presence') {
      wss.handleUpgrade(request, socket, head, (ws: WebSocket) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    let currentUserId: string | null = null;
    let currentRoomCode: string | null = null;

    ws.on('message', (message: string) => {
      try {
        const data: PresenceData = JSON.parse(message);
        currentUserId = data.userId;
        currentRoomCode = data.roomCode;

        if (!rooms.has(data.roomCode)) {
          rooms.set(data.roomCode, new Map());
        }
        
        const room = rooms.get(data.roomCode)!;
        room.set(data.userId, data);

        // Track room on the websocket object
        (ws as any).roomCode = data.roomCode;

        // Broadcast to all other clients in the same room
        wss.clients.forEach((client: WebSocket) => {
          if (client !== ws && client.readyState === WebSocket.OPEN && (client as any).roomCode === data.roomCode) {
            client.send(JSON.stringify({ type: 'presence', data }));
          }
        });
      } catch (err) {
        console.error('Invalid presence message', err);
      }
    });

    ws.on('close', () => {
      if (currentUserId && currentRoomCode) {
        const room = rooms.get(currentRoomCode);
        if (room) {
          room.delete(currentUserId);
          if (room.size === 0) {
            rooms.delete(currentRoomCode);
          }
          
          const leaveMessage = JSON.stringify({
            type: 'user-left',
            userId: currentUserId,
            roomCode: currentRoomCode
          });

          wss.clients.forEach((client: WebSocket) => {
            if (client !== ws && client.readyState === WebSocket.OPEN && (client as any).roomCode === currentRoomCode) {
              client.send(leaveMessage);
            }
          });
        }
      }
    });
  });
}
