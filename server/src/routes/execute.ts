import { Router } from 'express';
import axios from 'axios';

const router = Router();

const PISTON_URL = process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston';

router.post('/', async (req, res) => {
  const { language, version = '*', code, stdin = '' } = req.body;
  
  try {
    let fileName: string | undefined;
    if (language === 'java') {
      const match = code?.match(/public\s+class\s+([A-Za-z0-9_]+)/);
      if (match && match[1]) {
        fileName = `${match[1]}.java`;
      } else {
        fileName = 'Main.java';
      }
    } else if (language === 'c++' || language === 'cpp') {
      fileName = 'main.cpp';
    } else if (language === 'python' || language?.startsWith('py')) {
      fileName = 'main.py';
    } else if (language === 'javascript' || language === 'js') {
      fileName = 'main.js';
    }

    const fileObj: any = { content: code || '' };
    if (fileName) {
      fileObj.name = fileName;
    }

    let response;
    try {
      response = await axios.post(`${PISTON_URL}/execute`, {
        language,
        version: '*',
        files: [fileObj],
        stdin
      });
    } catch (reqErr: any) {
      // If package/runtime not found (400 or 404), install missing package right now and retry
      const status = reqErr.response?.status;
      if (status === 400 || status === 404) {
        const pkgMap: Record<string, string> = {
          'python': 'python',
          'javascript': 'node',
          'js': 'node',
          'c++': 'gcc',
          'cpp': 'gcc',
          'java': 'java'
        };
        const pkgName = pkgMap[language] || language;
        console.log(`Runtime package ${pkgName} missing in Piston, installing now and retrying execution...`);
        try {
          await axios.post(`${PISTON_URL}/packages`, { language: pkgName, version: '*' });
          response = await axios.post(`${PISTON_URL}/execute`, {
            language,
            version: '*',
            files: [fileObj],
            stdin
          });
        } catch (retryErr: any) {
          throw retryErr;
        }
      } else {
        throw reqErr;
      }
    }
    
    const { run, compile, message } = response.data;
    
    if (message) {
      return res.status(400).json({ error: message });
    }

    if (compile && compile.code !== 0) {
      return res.json({
        stdout: compile.stdout || '',
        stderr: compile.stderr || 'Compilation failed',
        code: compile.code,
        signal: compile.signal
      });
    }
    
    res.json({
      stdout: run?.stdout || '',
      stderr: run?.stderr || '',
      code: run?.code || 0,
      signal: run?.signal || null
    });
  } catch (err: any) {
    console.error('Code execution error', err.response?.data || err.message);
    const apiError = err.response?.data?.message || err.response?.data?.error;
    res.status(500).json({ error: apiError || 'Failed to execute code' });
  }
});

export default router;
