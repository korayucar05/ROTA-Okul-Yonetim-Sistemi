import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { pool } from "./src/db/index.ts";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ limit: "20mb", extended: true }));

  // Database initialization and seeding
  async function initDb() {
    try {
      const client = await pool.connect();
      
      // Create scheduling_libraries table
      await client.query(`
        CREATE TABLE IF NOT EXISTS scheduling_libraries (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) UNIQUE NOT NULL,
          developer VARCHAR(100),
          description TEXT,
          penalty_rules JSONB,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create scheduling_runs table
      await client.query(`
        CREATE TABLE IF NOT EXISTS scheduling_runs (
          id SERIAL PRIMARY KEY,
          algorithm VARCHAR(100) NOT NULL,
          initial_penalty INTEGER NOT NULL,
          final_penalty INTEGER NOT NULL,
          duration_ms INTEGER NOT NULL,
          status VARCHAR(50) NOT NULL,
          details TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create tts_links table
      await client.query(`
        CREATE TABLE IF NOT EXISTS tts_links (
          id VARCHAR(12) PRIMARY KEY,
          text TEXT NOT NULL,
          voice VARCHAR(50) NOT NULL,
          student_name VARCHAR(150),
          exam_name VARCHAR(150),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Seed data
      await client.query(`
        INSERT INTO scheduling_libraries (name, developer, description, penalty_rules)
        VALUES 
          ('Google OR-Tools', 'Google', 'An open-source software suite for optimization, specialized in vehicle routing, flows, integer and linear programming, and constraint programming (CP-SAT solver).', '{"gap_1h_penalty": 10, "gap_2h_penalty": 20, "unwanted_day_penalty": 50}'),
          ('OptaPlanner / Timefold', 'Red Hat / Community', 'A lightweight, embeddable planning engine that optimizes business resource planning use cases such as school timetabling, employee rostering, and vehicle routing.', '{"gap_1h_penalty": 10, "gap_2h_penalty": 20, "unwanted_day_penalty": 50}')
        ON CONFLICT (name) DO NOTHING
      `);

      client.release();
      console.log("Database initialized and seeded successfully.");
    } catch (err: any) {
      console.error("Error initializing database schema:", err.message);
    }
  }

  // Call database initialization
  await initDb();

  // API routes
  app.get("/api/health", async (req, res) => {
    try {
      // Test DB connection
      const client = await pool.connect();
      client.release();
      res.json({ status: "ok", db: "connected" });
    } catch (err: any) {
      console.error("DB Connection Error:", err.message);
      res.status(500).json({ status: "error", db: "disconnected", error: err.message });
    }
  });

  app.get("/api/scheduling/libraries", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM scheduling_libraries ORDER BY id ASC");
      res.json(result.rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/scheduling/runs", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM scheduling_runs ORDER BY id DESC LIMIT 50");
      res.json(result.rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/scheduling/runs", async (req, res) => {
    try {
      const { algorithm, initial_penalty, final_penalty, duration_ms, status, details } = req.body;
      const result = await pool.query(
        "INSERT INTO scheduling_runs (algorithm, initial_penalty, final_penalty, duration_ms, status, details) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        [algorithm, initial_penalty, final_penalty, duration_ms, status, details]
      );
      res.json(result.rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/scheduling/gemini", async (req, res) => {
    try {
      const { classrooms, teachers, scheduleData } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY ortam değişkeni tanımlı değil. Lütfen Ayarlar > Sırlar (Secrets) sekmesinden ekleyin.");
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
      const HOURS = [1, 2, 3, 4, 5, 6, 7, 8];

      // Format teacher data for Gemini
      const ogretmenlerData = teachers.map((t: any) => {
        const kapali_saatler: string[] = [];
        DAYS.forEach((day) => {
          HOURS.forEach((hour) => {
            if (scheduleData[`blocked_teacher_${t.id}_${day}_${hour}`]) {
              kapali_saatler.push(`${day} ${hour}. Saat`);
            }
          });
        });
        return {
          isim: t.name,
          id: t.id,
          kapali_saatler,
        };
      });

      // Format classroom data for Gemini
      const siniflarData = classrooms.map((cls: any) => {
        const kapali_saatler: string[] = [];
        DAYS.forEach((day) => {
          HOURS.forEach((hour) => {
            if (scheduleData[`blocked_class_${cls.id}_${day}_${hour}`]) {
              kapali_saatler.push(`${day} ${hour}. Saat`);
            }
          });
        });

        const dersler = (cls.assignedCourses || []).map((ac: any) => {
          let blok_yapisi = "2";
          if (ac.weeklyHours === 4) {
            blok_yapisi = "2+2";
          } else if (ac.weeklyHours === 6) {
            blok_yapisi = "2+2+2";
          } else if (ac.weeklyHours === 2) {
            blok_yapisi = "2";
          } else if (ac.weeklyHours === 1) {
            blok_yapisi = "1";
          } else if (ac.weeklyHours === 3) {
            blok_yapisi = "2+1";
          } else if (ac.weeklyHours === 5) {
            blok_yapisi = "2+2+1";
          } else {
            blok_yapisi = String(ac.weeklyHours);
          }

          return {
            ders_adi: ac.courseName,
            ogretmen: ac.teacherName,
            ogretmen2: ac.teacherName2 || "",
            haftalik_saat: ac.weeklyHours || 0,
            blok_yapisi,
            grupName: ac.groupName || ""
          };
        });

        return {
          sinif_adi: cls.name,
          id: cls.id,
          kapali_saatler,
          dersler
        };
      });

      const prompt = `Aşağıdaki okul ders dağıtım bilgilerini ve kısıtları kullanarak haftalık ders programını oluştur:

GİRİŞ VERİLERİ (JSON FORMATINDA):
${JSON.stringify({ ogretmenler: ogretmenlerData, siniflar: siniflarData }, null, 2)}

KATI KURALLAR:
1. Bir öğretmen aynı gün ve aynı saat diliminde (Örn: Pazartesi 3. Saat) kesinlikle birden fazla sınıfa atanamaz.
2. Bir sınıf aynı saat diliminde sadece bir ders alabilir.
3. Öğretmenlerin "kapali_saatler" listesindeki gün ve saatlere kesinlikle ders yazamazsın.
4. Sınıfların "kapali_saatler" listesindeki gün ve saatlere kesinlikle ders yazamazsın.
5. "blok_yapisi" 2+2+2 veya 2+2 vb. olan derslerde, 2 saatlik blokları gün içinde ardışık iki saat (Örn: 1. ve 2. saat, veya 3. ve 4. saat, veya 5. ve 6. saat, veya 7. ve 8. saat) olacak şekilde yerleştirmelisin. 2 saatlik blok bölünemez. Haftalık ders saatini tamamlamak için dersleri günlere dağıt.
6. Bir sınıfın bir günde alabileceği maksimum ders saati 8 saattir. Eğer sınıfa atanan toplam haftalık ders saati haftalık ders kapasitesinden az ise, ders olmayan saatler için "Boş" yazmalısın. Her gün tam olarak 8 elemandan oluşmalıdır.
7. Tüm sınıfların tüm derslerinin haftalık saat sayıları tam olarak karşılanmalıdır.

ÇIKTI FORMATI:
Sadece ve sadece geçerli bir JSON objesi döndür. Metin açıklaması, giriş veya çıkış konuşması ekleme. Çıktı şu yapıda olmalıdır:
{
  "sinif_programlari": {
    "9-A": {
      "Pazartesi": ["Matematik", "Matematik", "Tarih", "Tarih", "Boş", "Boş", "Boş", "Boş"],
      "Salı": ["Fizik", "Fizik", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş"],
      "Çarşamba": ["Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş"],
      "Perşembe": ["Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş"],
      "Cuma": ["Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş", "Boş"]
    }
  }
}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Sen bir okul ders dağıtım optimizasyon motorusun. Görevin, verilen JSON verisindeki kısıtlara %100 uyarak haftalık ders programı tablosunu JSON olarak üretmektir.",
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sinif_programlari: {
                type: Type.OBJECT,
                description: "Sınıf isimleri anahtar (örn: '9-A'), değer her gün için 8 elemanlı ders listesi içeren bir nesne"
              }
            },
            required: ["sinif_programlari"]
          }
        }
      });

      const responseText = response.text || "{}";
      const resultObj = JSON.parse(responseText.trim());
      res.json(resultObj);
    } catch (err: any) {
      console.error("Gemini optimizer error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/tts/stream", async (req, res) => {
    try {
      const text = req.query.text as string;
      const voice = (req.query.voice as string) || "Kore";

      if (!text) {
        return res.status(400).send("Seslendirilecek metin belirtilmedi.");
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).send("GEMINI_API_KEY ortam değişkeni tanımlı değil.");
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: text,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice
              }
            }
          }
        }
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const audioBase64 = inlineData?.data;
      const mimeType = inlineData?.mimeType || "audio/pcm";

      if (!audioBase64) {
        throw new Error("Yapay zeka ses dökümü üretemedi.");
      }

      const audioBuffer = Buffer.from(audioBase64, 'base64');

      // If it's already a playable format like wav or mp3, just send it back
      if (mimeType.includes('wav') || mimeType.includes('mp3') || mimeType.includes('mpeg')) {
         res.set('Content-Type', mimeType);
         return res.send(audioBuffer);
      }

      // Convert raw PCM to WAV
      const numChannels = 1;
      const sampleRate = 24000;
      const bitsPerSample = 16;
      const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
      const blockAlign = numChannels * (bitsPerSample / 8);
      
      const wavBuffer = Buffer.alloc(44 + audioBuffer.length);
      
      // RIFF chunk descriptor
      wavBuffer.write('RIFF', 0);
      wavBuffer.writeUInt32LE(36 + audioBuffer.length, 4);
      wavBuffer.write('WAVE', 8);
      
      // "fmt " sub-chunk
      wavBuffer.write('fmt ', 12);
      wavBuffer.writeUInt32LE(16, 16); // Subchunk1Size
      wavBuffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
      wavBuffer.writeUInt16LE(numChannels, 22);
      wavBuffer.writeUInt32LE(sampleRate, 24);
      wavBuffer.writeUInt32LE(byteRate, 28);
      wavBuffer.writeUInt16LE(blockAlign, 32);
      wavBuffer.writeUInt16LE(bitsPerSample, 34);
      
      // "data" sub-chunk
      wavBuffer.write('data', 36);
      wavBuffer.writeUInt32LE(audioBuffer.length, 40);
      
      audioBuffer.copy(wavBuffer, 44);

      res.set('Content-Type', 'audio/wav');
      res.send(wavBuffer);
    } catch (err: any) {
      console.error("Gemini Stream TTS Error:", err);
      res.status(500).send("Ses dökümü akışı üretilemedi: " + err.message);
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voice } = req.body;

      if (!text) {
        return res.status(400).json({ error: "Seslendirilecek metin belirtilmedi." });
      }

      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY ortam değişkeni tanımlı değil. Lütfen Ayarlar > Sırlar (Secrets) sekmesinden ekleyin.");
      }

      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: text,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice || "Kore"
              }
            }
          }
        }
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const audioBase64 = inlineData?.data;
      const mimeType = inlineData?.mimeType || "audio/pcm";

      if (!audioBase64) {
        throw new Error("Yapay zeka ses dökümü üretemedi.");
      }

      // If it's already a playable format like wav or mp3, just send it back
      if (mimeType.includes('wav') || mimeType.includes('mp3') || mimeType.includes('mpeg')) {
         return res.json({ audio: audioBase64, mimeType });
      }

      // Otherwise assume raw PCM and Convert raw PCM to WAV
      const pcmBuffer = Buffer.from(audioBase64, 'base64');
      const numChannels = 1;
      const sampleRate = 24000;
      const bitsPerSample = 16;
      const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
      const blockAlign = numChannels * (bitsPerSample / 8);
      
      const wavBuffer = Buffer.alloc(44 + pcmBuffer.length);
      
      // RIFF chunk descriptor
      wavBuffer.write('RIFF', 0);
      wavBuffer.writeUInt32LE(36 + pcmBuffer.length, 4);
      wavBuffer.write('WAVE', 8);
      
      // "fmt " sub-chunk
      wavBuffer.write('fmt ', 12);
      wavBuffer.writeUInt32LE(16, 16); // Subchunk1Size
      wavBuffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
      wavBuffer.writeUInt16LE(numChannels, 22);
      wavBuffer.writeUInt32LE(sampleRate, 24);
      wavBuffer.writeUInt32LE(byteRate, 28);
      wavBuffer.writeUInt16LE(blockAlign, 32);
      wavBuffer.writeUInt16LE(bitsPerSample, 34);
      
      // "data" sub-chunk
      wavBuffer.write('data', 36);
      wavBuffer.writeUInt32LE(pcmBuffer.length, 40);
      
      pcmBuffer.copy(wavBuffer, 44);

      res.json({ audio: wavBuffer.toString('base64'), mimeType: 'audio/wav' });
    } catch (err: any) {
      console.error("Gemini TTS Error:", err);
      res.status(500).json({ error: err.message || "Bilinmeyen bir hata oluştu." });
    }
  });

  // Shorten a single TTS link
  app.post("/api/tts/shorten", async (req, res) => {
    try {
      const { text, voice, studentName, examName } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Metin belirtilmedi." });
      }
      const id = Math.random().toString(36).substring(2, 10); // 8 chars
      
      await pool.query(
        "INSERT INTO tts_links (id, text, voice, student_name, exam_name) VALUES ($1, $2, $3, $4, $5)",
        [id, text, voice || "Kore", studentName || "", examName || ""]
      );

      res.json({ id });
    } catch (err: any) {
      console.error("Shorten error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Shorten multiple TTS links in a batch
  app.post("/api/tts/shorten-batch", async (req, res) => {
    try {
      const { items } = req.body; // array of { text, voice, studentName, examName, studentId }
      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Geçersiz veri formatı." });
      }

      const results: { studentName: string; studentId: string; shortId: string }[] = [];
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const item of items) {
          const id = Math.random().toString(36).substring(2, 10);
          await client.query(
            "INSERT INTO tts_links (id, text, voice, student_name, exam_name) VALUES ($1, $2, $3, $4, $5)",
            [id, item.text, item.voice || "Kore", item.studentName || "", item.examName || ""]
          );
          results.push({ 
            studentName: item.studentName, 
            studentId: item.studentId,
            shortId: id 
          });
        }
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }

      res.json({ success: true, results });
    } catch (err: any) {
      console.error("Batch shorten error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Serve a beautiful visual player page for a shortened link
  app.get("/api/tts/s/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const result = await pool.query("SELECT * FROM tts_links WHERE id = $1", [id]);
      if (result.rows.length === 0) {
        return res.status(404).send(`
          <html>
            <head>
              <title>Sesli Karne Bulunamadı</title>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <script src="https://cdn.tailwindcss.com"></script>
              <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&display=swap" rel="stylesheet">
              <style>body { font-family: 'Inter', sans-serif; }</style>
            </head>
            <body class="bg-slate-50 min-h-screen flex items-center justify-center p-4">
              <div class="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm max-w-md w-full text-center space-y-4">
                <div class="text-4xl">⚠️</div>
                <h2 class="text-lg font-black text-slate-850">Bağlantı Geçersiz</h2>
                <p class="text-xs text-slate-450 font-bold leading-relaxed">İstediğiniz sesli karne kaydı bulunamadı veya süresi dolmuş olabilir.</p>
                <a href="/" class="inline-block bg-orange-650 text-white font-black text-xs px-6 py-3 rounded-2xl">Ana Sayfaya Dön</a>
              </div>
            </body>
          </html>
        `);
      }

      const link = result.rows[0];
      const audioUrl = `/api/tts/stream?voice=${encodeURIComponent(link.voice)}&text=${encodeURIComponent(link.text)}`;

      res.send(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>\${link.student_name ? link.student_name + ' - ' : ''}Sesli Karne Raporu</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Inter', sans-serif;
            }
            .sound-wave-bar {
              animation: wave-bounce 1s ease-in-out infinite alternate;
              animation-play-state: paused;
            }
            @keyframes wave-bounce {
              0% { height: 4px; }
              100% { height: 32px; }
            }
            .wave-delay-1 { animation-delay: 0.1s; }
            .wave-delay-2 { animation-delay: 0.2s; }
            .wave-delay-3 { animation-delay: 0.3s; }
            .wave-delay-4 { animation-delay: 0.4s; }
            .wave-delay-5 { animation-delay: 0.5s; }
          </style>
        </head>
        <body class="bg-slate-50 min-h-screen flex flex-col justify-between p-4 antialiased selection:bg-orange-500/10">
          <div class="flex-1 flex items-center justify-center py-12">
            <div class="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 max-w-md w-full p-8 space-y-8 relative overflow-hidden">
              
              <!-- Top soft gradient accent -->
              <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 to-amber-500"></div>

              <!-- Header -->
              <div class="text-center space-y-2">
                <span class="inline-flex items-center gap-1.5 bg-orange-50 text-orange-650 px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase">
                  <span class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                  </span>
                  Yapay Zeka Sesli Karne
                </span>
                <h1 class="text-2xl font-black text-slate-850 tracking-tight leading-none pt-2">\${link.student_name || 'Değerli Öğrencimiz'}</h1>
                <p class="text-xs text-slate-400 font-bold">\${link.exam_name || 'Deneme Sınavı Analiz Raporu'}</p>
              </div>

              <!-- Waveform Visualizer -->
              <div class="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4">
                <div id="wave-container" class="flex items-center justify-center gap-1.5 h-10 w-full opacity-40 transition-opacity duration-300">
                  <div class="sound-wave-bar wave-delay-1 w-1.5 bg-orange-500 rounded-full h-4"></div>
                  <div class="sound-wave-bar wave-delay-2 w-1.5 bg-orange-500 rounded-full h-6"></div>
                  <div class="sound-wave-bar wave-delay-3 w-1.5 bg-orange-500 rounded-full h-8"></div>
                  <div class="sound-wave-bar wave-delay-4 w-1.5 bg-orange-500 rounded-full h-10"></div>
                  <div class="sound-wave-bar wave-delay-5 w-1.5 bg-orange-500 rounded-full h-8"></div>
                  <div class="sound-wave-bar wave-delay-3 w-1.5 bg-orange-500 rounded-full h-6"></div>
                  <div class="sound-wave-bar wave-delay-1 w-1.5 bg-orange-500 rounded-full h-4"></div>
                </div>
                <div id="status-text" class="text-[11px] font-bold text-slate-450 tracking-wide uppercase">DİNLEMEYE HAZIR</div>
              </div>

              <!-- Audio Player Core -->
              <audio id="audio-player" src="\${audioUrl}" preload="auto"></audio>

              <!-- Controls -->
              <div class="space-y-4">
                <button id="play-btn" class="w-full flex items-center justify-center gap-3 h-14 rounded-2xl font-black text-sm text-white bg-orange-650 hover:bg-orange-700 active:scale-[0.98] transition-all shadow-md shadow-orange-650/10 cursor-pointer">
                  <!-- Play Icon -->
                  <svg id="play-icon" class="w-5 h-5 fill-white" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                  <!-- Pause Icon (Hidden by default) -->
                  <svg id="pause-icon" class="w-5 h-5 fill-white hidden" viewBox="0 0 24 24">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
                  </svg>
                  <span id="btn-text">Analizi Dinle</span>
                </button>

                <!-- Progress Bar -->
                <div id="progress-container" class="space-y-1 hidden">
                  <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden relative cursor-pointer" id="progress-bar-bg">
                    <div id="progress-bar" class="h-full bg-orange-500 w-0 transition-all duration-100"></div>
                  </div>
                  <div class="flex justify-between text-[10px] font-mono text-slate-400 font-bold">
                    <span id="current-time">0:00</span>
                    <span id="duration">0:00</span>
                  </div>
                </div>
              </div>

              <!-- Content summary collapse -->
              <div class="border-t border-slate-100 pt-5 space-y-3">
                <details class="group">
                  <summary class="flex justify-between items-center text-xs font-bold text-slate-500 cursor-pointer select-none">
                    <span>Yazılı Analiz Raporunu Göster</span>
                    <svg class="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div class="mt-3 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-650 leading-relaxed font-bold whitespace-pre-wrap max-h-48 overflow-y-auto">
                    \${escapeHtml(link.text)}
                  </div>
                </details>
              </div>

            </div>
          </div>

          <!-- Footer -->
          <div class="text-center py-6">
            <p class="text-[10px] text-slate-400 font-bold">
              Bu sesli karne yapay zeka tarafından analiz edilerek üretilmiştir.
            </p>
          </div>

          <script>
            const audio = document.getElementById('audio-player');
            const playBtn = document.getElementById('play-btn');
            const playIcon = document.getElementById('play-icon');
            const pauseIcon = document.getElementById('pause-icon');
            const btnText = document.getElementById('btn-text');
            const statusText = document.getElementById('status-text');
            const waveBars = document.querySelectorAll('.sound-wave-bar');
            const waveContainer = document.getElementById('wave-container');
            const progressContainer = document.getElementById('progress-container');
            const progressBar = document.getElementById('progress-bar');
            const progressBarBg = document.getElementById('progress-bar-bg');
            const currentTimeEl = document.getElementById('current-time');
            const durationEl = document.getElementById('duration');

            function formatTime(secs) {
              if (isNaN(secs)) return '0:00';
              const m = Math.floor(secs / 60);
              const s = Math.floor(secs % 60);
              return m + ':' + (s < 10 ? '0' : '') + s;
            }

            playBtn.addEventListener('click', () => {
              if (audio.paused) {
                audio.play().then(() => {
                  playIcon.classList.add('hidden');
                  pauseIcon.classList.remove('hidden');
                  btnText.innerText = 'Analizi Duraklat';
                  statusText.innerText = 'SESLİ RAPOR OYNATILIYOR';
                  waveContainer.classList.remove('opacity-40');
                  waveBars.forEach(bar => bar.style.animationPlayState = 'running');
                  progressContainer.classList.remove('hidden');
                }).catch(err => {
                  console.error(err);
                  statusText.innerText = 'YÜKLENEMEDİ. TEKRAR DENEYİN';
                });
              } else {
                audio.pause();
                playIcon.classList.remove('hidden');
                pauseIcon.classList.add('hidden');
                btnText.innerText = 'Analizi Dinle';
                statusText.innerText = 'DURAKLATILDI';
                waveContainer.classList.add('opacity-40');
                waveBars.forEach(bar => bar.style.animationPlayState = 'paused');
              }
            });

            audio.addEventListener('timeupdate', () => {
              const percent = (audio.currentTime / audio.duration) * 100;
              progressBar.style.width = percent + '%';
              currentTimeEl.innerText = formatTime(audio.currentTime);
              if (audio.duration) {
                durationEl.innerText = formatTime(audio.duration);
              }
            });

            audio.addEventListener('loadedmetadata', () => {
              durationEl.innerText = formatTime(audio.duration);
            });

            audio.addEventListener('ended', () => {
              playIcon.classList.remove('hidden');
              pauseIcon.classList.add('hidden');
              btnText.innerText = 'Yeniden Dinle';
              statusText.innerText = 'TAMAMLANDI';
              waveContainer.classList.add('opacity-40');
              waveBars.forEach(bar => bar.style.animationPlayState = 'paused');
              progressBar.style.width = '0%';
              currentTimeEl.innerText = '0:00';
            });

            // Progress bar scrub
            progressBarBg.addEventListener('click', (e) => {
              const rect = progressBarBg.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const width = rect.width;
              const duration = audio.duration;
              if (duration) {
                audio.currentTime = (clickX / width) * duration;
              }
            });
          </script>
        </body>
        </html>
      `);
    } catch (err: any) {
      console.error("GET /api/tts/s/:id error:", err);
      res.status(500).send("Bir hata oluştu: " + err.message);
    }
  });

  function escapeHtml(text: string) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Send automatic direct WhatsApp message via mhatsapp.com API
  app.post("/api/whatsapp/send-direct", async (req, res) => {
    try {
      const { apiUrl, apiKey, phone, numbers, message, type, filename, file } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API anahtarı (Token) eksik." });
      }
      
      // Support both phone (from older versions) or numbers (for multi-receiver / newer versions)
      let targetNumbers = phone || numbers;
      if (!targetNumbers) {
        return res.status(400).json({ error: "Alıcı telefon numarası/numaraları belirtilmedi." });
      }
      
      const targetUrl = apiUrl || "https://api.mhatsapp.com/api/v3/message/send/";
      const messageType = type || "text";
      const isMedia = messageType === "image" || messageType === "document";
      
      if (!message && !isMedia) {
        return res.status(400).json({ error: "Gönderilecek mesaj içeriği boş olamaz." });
      }

      // Support personalized messages (where message is an array and numbers is an array)
      // Always use array for numbers since mhatsapp API likely expects an array
      let finalNumbers: string[] = [];
      if (typeof targetNumbers === "string") {
        finalNumbers = targetNumbers.split(",").map(num => String(num).trim()).filter(Boolean);
      } else if (Array.isArray(targetNumbers)) {
        finalNumbers = targetNumbers.map(num => String(num).trim()).filter(Boolean);
      }

      // Construct exact payload specified by user's curls
      const payload: any = {
        action: {
          type: messageType,
          token: [apiKey],
          numbers: finalNumbers
        }
      };
      
      // Mhatsapp API uses "message" for text content or captions
      if (message) {
         payload.action.message = message;
      }

      // Add file attachment if type is image or document
      if (messageType === "image" || messageType === "document") {
        if (file) {
          if (messageType === "image") {
            payload.action.image = file;
          } else {
            // Keep it as document or file based on API expectations
            payload.action.file = file; 
            payload.action.document = file;
          }
        }
        if (filename) {
          payload.action.filename = filename;
        }
      }

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = { rawResponse: responseText };
      }

      if (!response.ok) {
        return res.status(response.status).json({
          error: `API Hatası (${response.status})`,
          details: responseData
        });
      }

      res.json({ success: true, data: responseData });
    } catch (err: any) {
      console.error("WhatsApp send API error:", err);
      res.status(500).json({ error: err.message || "Bilinmeyen bir hata oluştu." });
    }
  });

  // Example generic query endpoint if needed
  // app.post("/api/query", async (req, res) => { ... });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
