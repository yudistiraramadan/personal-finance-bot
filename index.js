import "dotenv/config";
import express from "express";
import cors from 'cors'
import path from 'path'
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import multer from "multer";
import fs from "fs/promises";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename)

const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-3.1-flash-lite";

const upload = multer({ storage: multer.memoryStorage() });

app.use(cors())
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server berhasil dijalankan di http://localhost:${PORT}`));

app.post("/api/chat", async (req, res) => {
    const { conversation } = req.body;
    try{
        if (!Array.isArray(conversation)) throw new Error ('Pesan harus dalam bentuk array!');

        const contents = conversation.map(({role, text}) => ({
            role,
            parts: [{text}]
        }));

        const response = await ai.models.generateContent({
            model: model,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: "Posisikan anda sebagai seorang ahli dalam manajemen keuangan pribadi. anda akan membantu saya dalam mengelola keuangan saya seperti mencatat pemasukan dan pengeluaran, baik dari chat maupun gambar",
            },
        });
        res.status(200).json({result: response.text});
    }catch (e) {
        res.status(500).json({error: e.message});
    }
})

app.post("/api/chat-with-image", upload.single("image"), async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!req.file) {
            return res.status(400).json({ error: 'Gambar wajib diunggah!' });
        }

        const base64Image = req.file.buffer.toString("base64");

        const contents = [
            { parts: [{ text: prompt || "Analisis gambar ini dan jelaskan struktur belanja atau keuangan yang ada di dalamnya. Berikan ringkasan pemasukan dan pengeluaran jika ada." }] },
            { parts: [{ inlineData: { data: base64Image, mimeType: req.file.mimetype } }] }
        ];

        const response = await ai.models.generateContent({
            model: model,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: "Posisikan anda sebagai seorang ahli dalam manajemen keuangan pribadi. anda akan membantu saya dalam mengelola keuangan saya seperti mencatat pemasukan dan pengeluaran, baik dari chat maupun gambar",
            },
        });

        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

// Latihan sesi 2

// app.post("/generate-text", async (req, res) => {
//   const { prompt } = req.body;

//   try {
//     const response = await ai.models.generateContent({
//       model: model,
//       contents: prompt,
//     });

//     res.status(200).json({ result: response.text });
//   } catch (e) {
//     console.log(e);
//     res.status(500).json({ message: e.message });
//   }
// });

// app.post("/generate-from-image", upload.single("image"), async (req, res) => {
//   const { prompt } = req.body;
//   const base64Image = req.file.buffer.toString("base64");

//   try {
//     const response = await ai.models.generateContent({
//       model: model,
//       contents: [{ text: prompt, type: "text" }, { inlineData: { data: base64Image, mimeType: req.file.mimetype } }],
//     });

//     res.status(200).json({ result: response.text });
//   } catch (e) {
//     console.log(e);
//     res.status(500).json({ message: e.message });
//   }
// });

// app.post("/generate-from-document", upload.single("document"), async (req, res) => {
//   const { prompt } = req.body;
//   const base64Document = req.file.buffer.toString("base64");

//   try {
//     const response = await ai.models.generateContent({
//       model: model,
//       contents: [
//         { text: prompt ?? "Tolong buat ringkasan dari dokumen berikut. Jelaskan point-point nya", type: "text" }, 
//         { inlineData: { data: base64Document, mimeType: req.file.mimetype } }],
//     });

//     res.status(200).json({ result: response.text });
//   } catch (e) {
//     console.log(e);
//     res.status(500).json({ message: e.message });
//   }
// });
