import { Router } from 'express';
import { pool } from '../db';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Generate unique 6-char room code
function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

router.post('/', async (req, res) => {
  const { language = 'javascript' } = req.body;
  const roomCode = generateRoomCode();
  
  try {
    await pool.query(
      'INSERT INTO rooms (room_code, language) VALUES ($1, $2)',
      [roomCode, language]
    );
    res.json({ roomCode, language });
  } catch (err) {
    console.error('Error creating room', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

router.get('/:roomCode', async (req, res) => {
  const { roomCode } = req.params;
  try {
    const result = await pool.query(
      'SELECT room_code as "roomCode", language, created_at FROM rooms WHERE room_code = $1',
      [roomCode.toUpperCase()]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching room', err);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

export default router;
