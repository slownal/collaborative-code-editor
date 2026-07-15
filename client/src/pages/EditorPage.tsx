import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import TopBar from '../components/TopBar.tsx';
import MonacoEditor from '../components/MonacoEditor.tsx';
import OutputPanel from '../components/OutputPanel.tsx';
import UserList from '../components/UserList.tsx';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];

export default function EditorPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  
  const [language, setLanguage] = useState('javascript');
  const [output, setOutput] = useState('');
  const [error, setError] = useState(false);
  const [code, setCode] = useState('');
  const codeRef = useRef('');
  const [userId] = useState(() => uuidv4());
  const [color] = useState(() => {
    const saved = localStorage.getItem('userColor');
    if (saved) return saved;
    const newColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    localStorage.setItem('userColor', newColor);
    return newColor;
  });
  const [displayName] = useState(() => localStorage.getItem('displayName') || 'Anonymous');
  const [users, setUsers] = useState<any[]>([]);

  const handleCodeChange = (newCode: string) => {
    codeRef.current = newCode;
    setCode(newCode);
  };

  useEffect(() => {
    // Validate room
    axios.get(`${SERVER_URL}/api/rooms/${roomId}`)
      .then(res => setLanguage(res.data.language || 'javascript'))
      .catch(() => {
        alert('Room not found');
        navigate('/');
      });
  }, [roomId, navigate]);

  const handleRunCode = async () => {
    setOutput('Running...');
    setError(false);
    try {
      const codeToRun = codeRef.current || code;
      // Find piston version for language
      const langsRes = await axios.get(`${SERVER_URL}/api/languages`);
      const langObj = langsRes.data.find((l: any) => l.language === language || l.aliases?.includes(language));
      const version = langObj ? langObj.version : '*';

      const res = await axios.post(`${SERVER_URL}/api/execute`, {
        language,
        version,
        code: codeToRun
      });
      
      if (res.data.stderr) {
        setOutput(res.data.stderr);
        setError(true);
      } else {
        setOutput(res.data.stdout || 'Program exited with no output');
        setError(false);
      }
    } catch (err: any) {
      const serverError = err.response?.data?.error || 'Execution failed. See console.';
      setOutput(serverError);
      setError(true);
    }
  };

  if (!roomId) return null;

  return (
    <div className="editor-layout">
      <TopBar 
        roomId={roomId} 
        language={language} 
        setLanguage={setLanguage} 
        onRun={handleRunCode} 
      />
      
      <div className="workspace">
        <div className="sidebar">
          <div className="sidebar-header">Collaborators</div>
          <UserList users={users} currentUser={{ id: userId, name: displayName, color }} />
        </div>
        
        <div className="editor-container">
          <MonacoEditor 
            roomId={roomId} 
            language={language} 
            userId={userId}
            color={color}
            displayName={displayName}
            onCodeChange={handleCodeChange}
            onLanguageChange={setLanguage}
            onUsersChange={setUsers}
          />
          <OutputPanel output={output} isError={error} />
        </div>
      </div>
    </div>
  );
}
