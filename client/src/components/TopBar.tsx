import { useState, useEffect } from 'react';
import axios from 'axios';
import { Play } from 'lucide-react';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

interface TopBarProps {
  roomId: string;
  language: string;
  setLanguage: (lang: string) => void;
  onRun: () => void;
}

export default function TopBar({ roomId, language, setLanguage, onRun }: TopBarProps) {
  const [languages, setLanguages] = useState<any[]>([]);

  useEffect(() => {
    axios.get(`${SERVER_URL}/api/languages`).then(res => {
      setLanguages(res.data);
    }).catch(console.error);
  }, []);

  return (
    <div className="topbar">
      <div className="topbar-left">
        <div style={{ fontWeight: 'bold', color: 'var(--accent)' }}>CollabCode</div>
        <div className="room-badge">Room: {roomId}</div>
      </div>
      
      <div className="topbar-right">
        <select 
          className="select-language" 
          value={language} 
          onChange={e => setLanguage(e.target.value)}
        >
          {languages.length > 0 ? (
            languages.map(l => (
              <option key={l.language} value={l.language}>{l.language}</option>
            ))
          ) : (
            <>
              <option value="python">python</option>
              <option value="javascript">javascript</option>
              <option value="java">java</option>
              <option value="c++">c++</option>
            </>
          )}
        </select>
        
        <button className="btn btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem' }} onClick={onRun}>
          <Play size={16} /> Run Code
        </button>
      </div>
    </div>
  );
}
