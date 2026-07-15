import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Terminal, Users } from 'lucide-react';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export default function LandingPage() {
  const [roomCode, setRoomCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const navigate = useNavigate();

  const handleCreateRoom = async () => {
    if (!displayName) return alert('Please enter a display name');
    try {
      const res = await axios.post(`${SERVER_URL}/api/rooms`, { language: 'javascript' });
      localStorage.setItem('displayName', displayName);
      navigate(`/room/${res.data.roomCode}`);
    } catch (err) {
      console.error(err);
      alert('Failed to create room');
    }
  };

  const handleJoinRoom = async () => {
    if (!displayName) return alert('Please enter a display name');
    if (!roomCode) return alert('Please enter a room code');
    try {
      await axios.get(`${SERVER_URL}/api/rooms/${roomCode}`);
      localStorage.setItem('displayName', displayName);
      navigate(`/room/${roomCode.toUpperCase()}`);
    } catch (err) {
      console.error(err);
      alert('Room not found');
    }
  };

  return (
    <div className="landing-container">
      <div className="landing-card">
        <h1>CollabCode</h1>
        <p>Real-time collaborative code editor</p>

        <div className="input-group">
          <label>Display Name</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="Your name..." 
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={handleCreateRoom}>
          <Terminal size={18} /> Create New Room
        </button>

        <div style={{ margin: '2rem 0', color: 'var(--text-secondary)' }}>— OR —</div>

        <div className="input-group">
          <label>Room Code</label>
          <input 
            type="text" 
            className="input-field" 
            placeholder="e.g. ABCDEF" 
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          />
        </div>

        <button className="btn btn-secondary" onClick={handleJoinRoom}>
          <Users size={18} /> Join Existing Room
        </button>
      </div>
    </div>
  );
}
