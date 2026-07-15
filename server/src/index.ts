import express from 'express';
import http from 'http';
import cors from 'cors';
import { setupShareDB } from './sharedb';
import { setupPresence } from './presence';
import roomsRouter from './routes/rooms';
import executeRouter from './routes/execute';
import languagesRouter from './routes/languages';
import { runMigrations } from './db';
import { ensurePistonPackages } from './pistonInit';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/rooms', roomsRouter);
app.use('/api/execute', executeRouter);
app.use('/api/languages', languagesRouter);

const server = http.createServer(app);

// Verify DB schema migrations, install Piston packages, and setup WebSockets
runMigrations();
ensurePistonPackages();
setupShareDB(server);
setupPresence(server);

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
