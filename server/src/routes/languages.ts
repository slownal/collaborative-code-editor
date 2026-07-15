import { Router } from 'express';
import axios from 'axios';

const router = Router();

const PISTON_URL = process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston';

let cachedLanguages: any[] | null = null;
let cacheTime = 0;

const FALLBACK_LANGUAGES = [
  { language: 'python', version: '3.10.0', aliases: ['py', 'py3', 'python3'] },
  { language: 'javascript', version: '18.15.0', aliases: ['js', 'node-js', 'node-javascript'] },
  { language: 'java', version: '15.0.2', aliases: [] },
  { language: 'c++', version: '10.2.0', aliases: ['cpp', 'g++'] }
];

router.get('/', async (req, res) => {
  const now = Date.now();
  // Cache for 1 hour
  if (cachedLanguages && (now - cacheTime < 3600000)) {
    return res.json(cachedLanguages);
  }

  try {
    const response = await axios.get(`${PISTON_URL}/runtimes`);
    const runtimes = response.data;
    
    const targetLanguages = ['python', 'javascript', 'java', 'c++'];
    const filtered: any[] = [];

    for (const lang of targetLanguages) {
      // For javascript, prefer node over deno if both are present
      const found = runtimes.find((r: any) => r.language === lang && r.runtime !== 'deno') ||
                    runtimes.find((r: any) => r.language === lang || (r.aliases && r.aliases.includes(lang)));
      if (found) {
        filtered.push({
          language: found.language,
          version: found.version,
          aliases: found.aliases || []
        });
      } else {
        const fallback = FALLBACK_LANGUAGES.find(f => f.language === lang);
        if (fallback) filtered.push(fallback);
      }
    }

    cachedLanguages = filtered;
    cacheTime = now;
    
    res.json(cachedLanguages);
  } catch (err: any) {
    console.error('Error fetching languages from Piston:', err.response?.data || err.message);
    // If Piston API fails or is unreachable, return reliable fallbacks
    cachedLanguages = FALLBACK_LANGUAGES;
    cacheTime = now;
    res.json(cachedLanguages);
  }
});

export default router;

