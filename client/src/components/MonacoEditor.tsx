import { useRef, useEffect, useState } from 'react';
import Editor, { useMonaco } from '@monaco-editor/react';
import ReconnectingWebSocket from 'reconnecting-websocket';
import * as sharedb from 'sharedb/lib/client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const WS_URL = SERVER_URL.replace(/^http/, 'ws');

interface MonacoEditorProps {
  roomId: string;
  language: string;
  userId: string;
  color: string;
  displayName: string;
  onCodeChange: (code: string) => void;
  onLanguageChange?: (language: string) => void;
  onUsersChange: (users: any[]) => void;
}

export default function MonacoEditorComp({ 
  roomId, language, userId, color, displayName, onCodeChange, onLanguageChange, onUsersChange 
}: MonacoEditorProps) {
  const monaco = useMonaco();
  const editorRef = useRef<any>(null);
  const docRef = useRef<any>(null);
  const presenceWsRef = useRef<ReconnectingWebSocket | null>(null);
  const decorationsRef = useRef<string[]>([]);
  const remoteUsersRef = useRef<Map<string, any>>(new Map());
  const isApplyingRemoteOpRef = useRef(false);
  
  const onCodeChangeRef = useRef(onCodeChange);
  const onLanguageChangeRef = useRef(onLanguageChange);
  const onUsersChangeRef = useRef(onUsersChange);

  useEffect(() => {
    onCodeChangeRef.current = onCodeChange;
    onLanguageChangeRef.current = onLanguageChange;
    onUsersChangeRef.current = onUsersChange;
  }, [onCodeChange, onLanguageChange, onUsersChange]);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (docRef.current && docRef.current.data && docRef.current.data.language && docRef.current.data.language !== language) {
      const oldLang = docRef.current.data.language;
      docRef.current.submitOp([{ p: ['language'], od: oldLang, oi: language }], { source: 'monaco' });
    }
  }, [language]);

  useEffect(() => {
    // 1. ShareDB Connection
    const socket = new ReconnectingWebSocket(`${WS_URL}/sharedb`);
    const connection = new sharedb.Connection(socket as any);
    const doc = connection.get('coderooms', roomId);
    docRef.current = doc;

    doc.subscribe((err: any) => {
      if (err) {
        console.error('ShareDB subscribe error:', err);
        return;
      }
      if (!doc.type) {
        doc.create({ content: '', language: language || 'javascript' }, (createErr: any) => {
          if (createErr && createErr.code !== 4016 && createErr.message !== 'Document already exists') {
            console.error('ShareDB create error:', createErr);
          }
          if (editorRef.current && doc.data && typeof doc.data.content === 'string') {
            const val = doc.data.content;
            if (editorRef.current.getValue() !== val) {
              editorRef.current.setValue(val);
            }
            onCodeChangeRef.current(val);
          }
          setIsReady(true);
        });
      } else {
        if (editorRef.current && doc.data && typeof doc.data.content === 'string') {
          const val = doc.data.content;
          if (editorRef.current.getValue() !== val) {
            editorRef.current.setValue(val);
          }
          onCodeChangeRef.current(val);
        }
        if (doc.data && doc.data.language && onLanguageChangeRef.current && doc.data.language !== language) {
          onLanguageChangeRef.current(doc.data.language);
        }
        setIsReady(true);
      }
    });

    doc.on('op', (op: any, source: any) => {
      if (source === 'monaco') return; // Ignore our own ops
      
      const editor = editorRef.current;
      if (op && op.length > 0) {
        for (const o of op) {
          if (o.p && o.p[0] === 'language' && (o.oi || o.od)) {
            const newLang = o.oi || doc.data?.language;
            if (newLang && onLanguageChangeRef.current) {
              onLanguageChangeRef.current(newLang);
            }
          }
        }

        if (editor) {
          isApplyingRemoteOpRef.current = true;
          
          for (const textOp of op) {
            if (!textOp.p || textOp.p[0] !== 'content') continue;
            const p = textOp.p[1] || 0;
            const position = editor.getModel().getPositionAt(p);
            let range;
            let text = '';
            
            if (textOp.si !== undefined) {
              range = new monaco!.Range(position.lineNumber, position.column, position.lineNumber, position.column);
              text = textOp.si;
            } else if (textOp.sd !== undefined) {
              const endPosition = editor.getModel().getPositionAt(p + textOp.sd.length);
              range = new monaco!.Range(position.lineNumber, position.column, endPosition.lineNumber, endPosition.column);
            }
            
            if (range) {
              editor.executeEdits('sharedb', [{ range, text, forceMoveMarkers: true }]);
            }
          }
          
          isApplyingRemoteOpRef.current = false;
          onCodeChangeRef.current(editor.getValue());
        }
      }
    });

    // 2. Presence Connection
    const presenceWs = new ReconnectingWebSocket(`${WS_URL}/presence`);
    presenceWsRef.current = presenceWs;

    presenceWs.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'presence') {
          const data = msg.data;
          remoteUsersRef.current.set(data.userId, data);
          updateDecorations();
          updateUsersList();
        } else if (msg.type === 'user-left') {
          remoteUsersRef.current.delete(msg.userId);
          updateDecorations();
          updateUsersList();
        }
      } catch (e) {
        console.error(e);
      }
    });

    return () => {
      doc.destroy();
      socket.close();
      presenceWs.close();
    };
  }, [roomId, monaco]);

  const updateUsersList = () => {
    onUsersChange(Array.from(remoteUsersRef.current.values()));
  };

  const updateDecorations = () => {
    if (!editorRef.current || !monaco) return;
    
    const newDecorations: any[] = [];
    const styles: string[] = [];
    
    remoteUsersRef.current.forEach((user) => {
      const sanitizedUserId = user.userId.replace(/[^a-zA-Z0-9]/g, '');
      if (user.cursor) {
        const cursorClass = `cursor-${sanitizedUserId}`;
        styles.push(`
          .${cursorClass} { position: absolute; width: 2px !important; background-color: ${user.color} !important; z-index: 10; }
          .${cursorClass}-label { position: absolute; top: -1.2rem; left: 0; padding: 0.1rem 0.3rem; border-radius: 2px; font-size: 0.65rem; font-family: 'Inter', sans-serif; background-color: ${user.color}; color: white; white-space: nowrap; pointer-events: none; z-index: 11; }
          .${cursorClass}-label::before { content: '${user.name.replace(/'/g, "\\'")}'; }
        `);
        newDecorations.push({
          range: new monaco.Range(user.cursor.lineNumber, user.cursor.column, user.cursor.lineNumber, user.cursor.column),
          options: {
            className: cursorClass,
            hoverMessage: { value: user.name },
            beforeContentClassName: `${cursorClass}-label`,
          }
        });
      }

      if (user.selection && 
         (user.selection.startLineNumber !== user.selection.endLineNumber || 
          user.selection.startColumn !== user.selection.endColumn)) {
        const selectionClass = `selection-${sanitizedUserId}`;
        const hex = user.color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16) || 100;
        const g = parseInt(hex.substring(2, 4), 16) || 100;
        const b = parseInt(hex.substring(4, 6), 16) || 100;
        styles.push(`
          .${selectionClass} { background-color: rgba(${r}, ${g}, ${b}, 0.3) !important; }
        `);
        newDecorations.push({
          range: new monaco.Range(user.selection.startLineNumber, user.selection.startColumn, user.selection.endLineNumber, user.selection.endColumn),
          options: {
            className: selectionClass,
            hoverMessage: { value: `${user.name}'s selection` }
          }
        });
      }
    });
    
    let styleTag = document.getElementById('remote-cursors-style');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'remote-cursors-style';
      document.head.appendChild(styleTag);
    }
    styleTag.innerHTML = styles.join('\\n');
    
    decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, newDecorations);
  };

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
    
    if (docRef.current && docRef.current.data && typeof docRef.current.data.content === 'string') {
      const val = docRef.current.data.content;
      if (editor.getValue() !== val) {
        editor.setValue(val);
      }
      onCodeChangeRef.current(val);
    }
    
    editor.onDidChangeCursorSelection(() => {
      if (presenceWsRef.current?.readyState === WebSocket.OPEN) {
        presenceWsRef.current.send(JSON.stringify({
          userId,
          roomCode: roomId,
          cursor: editor.getPosition(),
          selection: editor.getSelection(),
          color,
          name: displayName
        }));
      }
    });
  };

  const handleChange = (val: string | undefined, ev: any) => {
    if (val === undefined) return;
    onCodeChangeRef.current(val);
    
    if (isApplyingRemoteOpRef.current) return;
    if (!docRef.current || !docRef.current.data || typeof docRef.current.data.content !== 'string') return;

    let currentContent = docRef.current.data.content;
    const ops: any[] = [];

    // Process Monaco changes
    for (const change of ev.changes) {
      const p = change.rangeOffset;
      if (change.rangeLength > 0) {
        const deletedStr = currentContent.substring(p, p + change.rangeLength);
        ops.push({ p: ['content', p], sd: deletedStr });
        currentContent = currentContent.substring(0, p) + currentContent.substring(p + change.rangeLength);
      }
      if (change.text.length > 0) {
        ops.push({ p: ['content', p], si: change.text });
        currentContent = currentContent.substring(0, p) + change.text + currentContent.substring(p);
      }
    }
    
    if (ops.length > 0) {
      docRef.current.submitOp(ops, { source: 'monaco' });
    }
  };

  return (
    <div style={{ flex: 1 }}>
      {!isReady && <div style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Connecting to ShareDB...</div>}
      <Editor
        height="100%"
        language={language}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'Fira Code', monospace",
          fontLigatures: true,
          padding: { top: 16 },
        }}
        onMount={handleEditorDidMount}
        onChange={handleChange}
      />
    </div>
  );
}
