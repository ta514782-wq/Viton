import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import { Client } from "@gradio/client";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure multer for image uploads
const upload = multer({ dest: "uploads/" });

async function startServer() {
  // API routes
  app.post("/api/try-on", upload.fields([
    { name: 'person', maxCount: 1 },
    { name: 'garment', maxCount: 1 }
  ]), async (req: any, res: any) => {
    try {
      const personFile = req.files['person']?.[0];
      const garmentFile = req.files['garment']?.[0];

      if (!personFile || !garmentFile) {
        return res.status(400).json({ error: "Missing person or garment image." });
      }

      const hfToken = process.env.HF_TOKEN;
      console.log("Connecting to Gradio Space...");
      
      const client = await Client.connect("Kwai-Kolors/Kolors-Virtual-Try-On", {
        // @ts-ignore - hf_token is supported but might not be in the type definition
        hf_token: hfToken
      });

      // Prepare files for Gradio
      // We read the files from disk and send them as blobs/buffers
      const personBlob = new Blob([fs.readFileSync(personFile.path)], { type: personFile.mimetype });
      const garmentBlob = new Blob([fs.readFileSync(garmentFile.path)], { type: garmentFile.mimetype });

      console.log("Starting prediction...");
      const result = await client.predict("/tryon", {
		    person_img: personBlob,
		    garment_img: garmentBlob,
		    seed: Math.floor(Math.random() * 1000000),
		    is_checked: true,
      });

      // Clean up uploads
      fs.unlinkSync(personFile.path);
      fs.unlinkSync(garmentFile.path);

      if (result.data && result.data[0]) {
        res.json({ result: result.data[0] });
      } else {
        res.status(500).json({ error: "No result generated from model." });
      }
    } catch (error: any) {
      console.error("Server API Error:", error);
      res.status(500).json({ error: error.message || "Internal Server Error" });
    }
  });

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
