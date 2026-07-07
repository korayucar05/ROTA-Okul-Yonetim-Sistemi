import pkg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const { Pool } = pkg;

// Fallback configuration
const FALLBACK_FILE = path.join(process.cwd(), 'db_fallback.json');

interface FallbackData {
  scheduling_libraries: any[];
  scheduling_runs: any[];
  tts_links: any[];
}

function readFallback(): FallbackData {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const content = fs.readFileSync(FALLBACK_FILE, 'utf8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Error reading database fallback file:", err);
  }
  
  // Return default seeded data
  return {
    scheduling_libraries: [
      {
        id: 1,
        name: 'Google OR-Tools',
        developer: 'Google',
        description: 'An open-source software suite for optimization, specialized in vehicle routing, flows, integer and linear programming, and constraint programming (CP-SAT solver).',
        penalty_rules: { gap_1h_penalty: 10, gap_2h_penalty: 20, unwanted_day_penalty: 50 },
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        name: 'OptaPlanner / Timefold',
        developer: 'Red Hat / Community',
        description: 'A lightweight, embeddable planning engine that optimizes business resource planning use cases such as school timetabling, employee rostering, and vehicle routing.',
        penalty_rules: { gap_1h_penalty: 10, gap_2h_penalty: 20, unwanted_day_penalty: 50 },
        created_at: new Date().toISOString()
      }
    ],
    scheduling_runs: [],
    tts_links: []
  };
}

function writeFallback(data: FallbackData) {
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error("Error writing database fallback file:", err);
  }
}

async function executeFallbackQuery(text: string, params?: any[]): Promise<{ rows: any[] }> {
  const queryNormalized = text.trim().replace(/\s+/g, ' ').toLowerCase();
  
  if (
    queryNormalized.startsWith('create table') || 
    queryNormalized.startsWith('begin') || 
    queryNormalized.startsWith('commit') || 
    queryNormalized.startsWith('rollback')
  ) {
    return { rows: [] };
  }
  
  if (queryNormalized.includes('insert into scheduling_libraries')) {
    return { rows: [] };
  }
  
  if (queryNormalized.includes('select * from scheduling_libraries')) {
    const data = readFallback();
    return { rows: data.scheduling_libraries };
  }
  
  if (queryNormalized.includes('select * from scheduling_runs')) {
    const data = readFallback();
    const sorted = [...data.scheduling_runs].sort((a, b) => b.id - a.id).slice(0, 50);
    return { rows: sorted };
  }
  
  if (queryNormalized.includes('insert into scheduling_runs')) {
    const data = readFallback();
    const p = params || [];
    const newId = data.scheduling_runs.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
    const newRun = {
      id: newId,
      algorithm: p[0],
      initial_penalty: p[1],
      final_penalty: p[2],
      duration_ms: p[3],
      status: p[4],
      details: p[5],
      created_at: new Date().toISOString()
    };
    data.scheduling_runs.push(newRun);
    writeFallback(data);
    return { rows: [newRun] };
  }
  
  if (queryNormalized.includes('insert into tts_links')) {
    const data = readFallback();
    const p = params || [];
    const newLink = {
      id: p[0],
      text: p[1],
      voice: p[2],
      student_name: p[3],
      exam_name: p[4],
      created_at: new Date().toISOString()
    };
    const idx = data.tts_links.findIndex(l => l.id === newLink.id);
    if (idx >= 0) {
      data.tts_links[idx] = newLink;
    } else {
      data.tts_links.push(newLink);
    }
    writeFallback(data);
    return { rows: [newLink] };
  }
  
  if (queryNormalized.includes('select * from tts_links')) {
    const data = readFallback();
    const p = params || [];
    const link = data.tts_links.find(l => l.id === p[0]);
    return { rows: link ? [link] : [] };
  }
  
  return { rows: [] };
}

// Initialise the native Pool if DATABASE_URL is defined
const nativePool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 50,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000 // fail fast if not reachable
    })
  : null;

let useFallback = !nativePool;

// Elegant interface-compliant wrapper for Pool
export const pool = {
  async connect() {
    if (useFallback) {
      return {
        async query(text: string, params?: any[]) {
          return executeFallbackQuery(text, params);
        },
        release() {}
      };
    }
    
    try {
      const client = await nativePool!.connect();
      // Wrap the client to intercept any subsequent query connection errors
      const originalQuery = client.query.bind(client);
      return {
        async query(text: string, params?: any[]) {
          try {
            return await originalQuery(text, params);
          } catch (err: any) {
            console.error("Query execution failed. Switching to database fallback store:", err.message);
            useFallback = true;
            return executeFallbackQuery(text, params);
          }
        },
        release() {
          client.release();
        }
      };
    } catch (err: any) {
      console.warn("PostgreSQL connection failed on connect. Falling back to local/in-memory file-based database:", err.message);
      useFallback = true;
      return {
        async query(text: string, params?: any[]) {
          return executeFallbackQuery(text, params);
        },
        release() {}
      };
    }
  },
  
  async query(text: string, params?: any[]) {
    if (useFallback) {
      return executeFallbackQuery(text, params);
    }
    
    try {
      return await nativePool!.query(text, params);
    } catch (err: any) {
      console.warn("PostgreSQL query execution failed. Falling back to local/in-memory file-based database:", err.message);
      useFallback = true;
      return executeFallbackQuery(text, params);
    }
  }
};
