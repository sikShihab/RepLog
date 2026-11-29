import { GoogleGenAI, Type } from "@google/genai";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif"
]);

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.post("/api/analyze-meal", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Check Settings > Secrets."
      });
      return;
    }

    const { imageBase64, mimeType, notes } = req.body ?? {};
    if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
      res.status(400).json({ error: "Please capture or upload a meal photo first." });
      return;
    }

    const normalizedMime =
      typeof mimeType === "string" && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
        ? mimeType.toLowerCase() === "image/jpg"
          ? "image/jpeg"
          : mimeType.toLowerCase()
        : "image/jpeg";

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").trim();
    if (cleanBase64.length > 10_000_000) {
      res.status(400).json({ error: "Image is too large. Please upload a smaller photo." });
      return;
    }

    const extraNotes =
      typeof notes === "string" && notes.trim()
        ? `User notes about portion or ingredients: ${notes.trim().slice(0, 240)}`
        : "";

    try {
      const ai = createGeminiClient(apiKey);

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: cleanBase64
              }
            },
            {
              text: [
                "Analyze this food photo and estimate total calories and macronutrients for the visible serving.",
                "Be practical and realistic about portion sizes shown on the plate/bowl.",
                extraNotes
              ]
                .filter(Boolean)
                .join("\n")
            }
          ]
        },
        config: {
          systemInstruction:
            "You are an expert sports nutritionist. Inspect meal photos accurately, identify the food, estimate total calories (kcal) and grams of protein, carbs, and fat, and give a concise portion breakdown.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodName: {
                type: Type.STRING,
                description: "Concise name of the meal or main food items."
              },
              calories: {
                type: Type.INTEGER,
                description: "Estimated total calories in kcal."
              },
              protein: {
                type: Type.INTEGER,
                description: "Estimated protein in grams."
              },
              carbs: {
                type: Type.INTEGER,
                description: "Estimated carbohydrates in grams."
              },
              fat: {
                type: Type.INTEGER,
                description: "Estimated fat in grams."
              },
              portionSummary: {
                type: Type.STRING,
                description: "Short breakdown of estimated ingredients and portion sizes."
              },
              confidence: {
                type: Type.STRING,
                description: "One of: high, medium, low."
              },
              tip: {
                type: Type.STRING,
                description: "One short, practical fitness nutrition tip for this meal."
              }
            },
            required: [
              "foodName",
              "calories",
              "protein",
              "carbs",
              "fat",
              "portionSummary",
              "confidence",
              "tip"
            ]
          }
        }
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "No analysis was returned for this photo. Try a clearer shot." });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        foodName?: string;
        calories?: number;
        protein?: number;
        carbs?: number;
        fat?: number;
        portionSummary?: string;
        confidence?: string;
        tip?: string;
      };

      res.json({
        foodName: String(parsed.foodName || "Scanned Meal").slice(0, 120),
        calories: Math.max(0, Math.min(10000, Math.round(Number(parsed.calories) || 0))),
        protein: Math.max(0, Math.min(1000, Math.round(Number(parsed.protein) || 0))),
        carbs: Math.max(0, Math.min(1000, Math.round(Number(parsed.carbs) || 0))),
        fat: Math.max(0, Math.min(1000, Math.round(Number(parsed.fat) || 0))),
        portionSummary: String(parsed.portionSummary || "Estimated single serving").slice(0, 240),
        confidence:
          parsed.confidence === "high" || parsed.confidence === "low" ? parsed.confidence : "medium",
        tip: String(parsed.tip || "Pair with water and whole-food micronutrients.").slice(0, 200)
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to analyze food photo with Gemini.";
      console.error("Meal analysis error:", message);
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/analyze-form", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Check Settings > Secrets."
      });
      return;
    }

    const { imageBase64, exerciseName, repCount } = req.body ?? {};
    if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
      res.status(400).json({ error: "Missing camera frame for posture analysis." });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").trim();
    if (cleanBase64.length > 8_000_000) {
      res.status(400).json({ error: "Camera frame exceeds size limit." });
      return;
    }

    const exercise = typeof exerciseName === "string" && exerciseName.trim()
      ? exerciseName.trim().slice(0, 80)
      : "Strength exercise";
    const reps = Number.isFinite(Number(repCount)) ? Number(repCount) : 0;

    try {
      const ai = createGeminiClient(apiKey);
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: cleanBase64
              }
            },
            {
              text: `Evaluate the lifter's posture, joint alignment, and depth for "${exercise}" (current rep count: ${reps}). If alignment looks off or torso rounds/leans, return postureStatus "warning" with a concise spoken correction; otherwise return "good" with a crisp reinforcement cue.`
            }
          ]
        },
        config: {
          systemInstruction:
            "You are a concise strength and biomechanics coach giving instant audio-friendly posture cues during a gym set.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              postureStatus: {
                type: Type.STRING,
                description: "Either 'good' or 'warning'."
              },
              formScore: {
                type: Type.INTEGER,
                description: "Posture alignment rating from 0 to 100."
              },
              cue: {
                type: Type.STRING,
                description: "Short 4-8 word cue suitable for voice playback."
              },
              correction: {
                type: Type.STRING,
                description: "Practical one-sentence posture correction or reinforcement."
              }
            },
            required: ["postureStatus", "formScore", "cue", "correction"]
          }
        }
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "No posture analysis returned for this frame." });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        postureStatus?: string;
        formScore?: number;
        cue?: string;
        correction?: string;
      };

      res.json({
        postureStatus: parsed.postureStatus === "warning" ? "warning" : "good",
        formScore: Math.max(20, Math.min(100, Math.round(Number(parsed.formScore) || 85))),
        cue: String(parsed.cue || "Chest tall, control the tempo").slice(0, 100),
        correction: String(parsed.correction || "Keep your spine neutral and brace your core.").slice(0, 200)
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to analyze exercise form with Gemini.";
      console.error("Form analysis error:", message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SetLog server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
