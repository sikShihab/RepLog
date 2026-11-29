import { GoogleGenAI, Type } from "@google/genai";
import express from "express";
import fs from "node:fs";
import crypto from "node:crypto";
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

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function getAppBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const proto = req.get("x-forwarded-proto") || req.protocol || "https";
  const host = req.get("x-forwarded-host") || req.get("host") || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function getSpotifyRedirectUrls(req: express.Request): string[] {
  const base = getAppBaseUrl(req);
  const urls = new Set<string>([`${base}/auth/spotify/callback`]);
  const shared = process.env.SHARED_APP_URL?.trim();
  if (shared) {
    urls.add(`${shared.replace(/\/+$/, "")}/auth/spotify/callback`);
  }
  return Array.from(urls);
}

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
  app.set("trust proxy", true);
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/maps-config", (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.MAPS_API_KEY ||
      "";
    res.json({
      apiKey: apiKey.trim(),
      configured: Boolean(apiKey.trim())
    });
  });

  app.get("/api/spotify/status", async (req, res) => {
    const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
    const configured = Boolean(clientId && clientSecret);
    const cookies = parseCookies(req.headers.cookie);
    const accessToken = cookies.spotify_token;
    const redirectUrls = getSpotifyRedirectUrls(req);

    if (!accessToken) {
      res.json({
        configured,
        connected: false,
        redirectUrls
      });
      return;
    }

    try {
      const meRes = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!meRes.ok) {
        res.json({
          configured,
          connected: false,
          redirectUrls
        });
        return;
      }
      const me = (await meRes.json()) as {
        id?: string;
        display_name?: string;
        product?: string;
      };
      res.json({
        configured,
        connected: true,
        displayName: me.display_name || me.id || "Spotify Athlete",
        product: me.product || "free",
        redirectUrls
      });
    } catch {
      res.json({
        configured,
        connected: false,
        redirectUrls
      });
    }
  });

  app.get("/api/spotify/auth-url", (req, res) => {
    const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
    const redirectUrls = getSpotifyRedirectUrls(req);

    if (!clientId || !clientSecret) {
      res.json({
        configured: false,
        redirectUrls,
        message: "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Settings > Secrets to enable Spotify OAuth."
      });
      return;
    }

    const baseUrl = getAppBaseUrl(req);
    const redirectUri = `${baseUrl}/auth/spotify/callback`;
    const state = crypto.randomBytes(16).toString("hex");

    res.cookie("spotify_oauth_state", state, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 10 * 60 * 1000
    });

    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      scope:
        "user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-recently-played user-read-private",
      redirect_uri: redirectUri,
      state,
      show_dialog: "true"
    });

    res.json({
      configured: true,
      url: `https://accounts.spotify.com/authorize?${params.toString()}`,
      redirectUrls
    });
  });

  app.get(["/auth/spotify/callback", "/auth/spotify/callback/"], async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const oauthError = typeof req.query.error === "string" ? req.query.error : "";
    const cookies = parseCookies(req.headers.cookie);

    const renderPopupResult = (ok: boolean, message: string) => {
      const payload = JSON.stringify(
        ok
          ? { type: "OAUTH_AUTH_SUCCESS", provider: "spotify" }
          : { type: "OAUTH_AUTH_ERROR", provider: "spotify", error: message }
      );
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(`<!doctype html>
<html>
  <head><title>Spotify Connection</title></head>
  <body style="background:#060709;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
    <div>
      <h2 style="color:#d8f255;margin-bottom:8px;">${ok ? "Spotify Connected" : "Spotify Connection Failed"}</h2>
      <p style="opacity:0.75;font-size:14px;">${message}</p>
      <script>
        try {
          if (window.opener) {
            window.opener.postMessage(${payload}, "*");
          }
        } catch (e) {}
        setTimeout(function () { window.close(); }, 350);
      </script>
    </div>
  </body>
</html>`);
    };

    if (oauthError || !code) {
      renderPopupResult(false, oauthError || "Authorization canceled.");
      return;
    }

    if (cookies.spotify_oauth_state && state !== cookies.spotify_oauth_state) {
      renderPopupResult(false, "State verification failed.");
      return;
    }

    const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      renderPopupResult(false, "Spotify credentials are not configured on the server.");
      return;
    }

    try {
      const redirectUri = `${getAppBaseUrl(req)}/auth/spotify/callback`;
      const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
      const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri
        }).toString()
      });

      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        error_description?: string;
      };

      if (!tokenRes.ok || !tokenJson.access_token) {
        renderPopupResult(false, tokenJson.error_description || "Token exchange failed.");
        return;
      }

      const maxAgeMs = Math.max(300, Number(tokenJson.expires_in) || 3600) * 1000;
      res.cookie("spotify_token", tokenJson.access_token, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/",
        maxAge: maxAgeMs
      });

      if (tokenJson.refresh_token) {
        res.cookie("spotify_refresh_token", tokenJson.refresh_token, {
          httpOnly: true,
          secure: true,
          sameSite: "none",
          path: "/",
          maxAge: 30 * 24 * 3600 * 1000
        });
      }

      res.clearCookie("spotify_oauth_state", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/"
      });

      renderPopupResult(true, "Returning to SetLog...");
    } catch {
      renderPopupResult(false, "Network error exchanging Spotify authorization code.");
    }
  });

  app.get("/api/spotify/now-playing", async (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const accessToken = cookies.spotify_token;
    if (!accessToken) {
      res.json({ connected: false, isPlaying: false, track: null });
      return;
    }

    try {
      const currentRes = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (currentRes.status === 200) {
        const data = (await currentRes.json()) as {
          is_playing?: boolean;
          item?: {
            name?: string;
            artists?: Array<{ name?: string }>;
            album?: { images?: Array<{ url?: string }> };
            external_urls?: { spotify?: string };
          };
        };
        if (data.item) {
          res.json({
            connected: true,
            isPlaying: Boolean(data.is_playing),
            track: {
              trackName: data.item.name || "Spotify Track",
              artistName: (data.item.artists || []).map((a) => a.name).filter(Boolean).join(", ") || "Spotify",
              albumArt: data.item.album?.images?.[0]?.url || "",
              spotifyUrl: data.item.external_urls?.spotify || "https://open.spotify.com"
            }
          });
          return;
        }
      }

      const recentRes = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (recentRes.ok) {
        const recent = (await recentRes.json()) as {
          items?: Array<{
            track?: {
              name?: string;
              artists?: Array<{ name?: string }>;
              album?: { images?: Array<{ url?: string }> };
              external_urls?: { spotify?: string };
            };
          }>;
        };
        const t = recent.items?.[0]?.track;
        if (t) {
          res.json({
            connected: true,
            isPlaying: false,
            track: {
              trackName: t.name || "Recent Track",
              artistName: (t.artists || []).map((a) => a.name).filter(Boolean).join(", ") || "Spotify",
              albumArt: t.album?.images?.[0]?.url || "",
              spotifyUrl: t.external_urls?.spotify || "https://open.spotify.com"
            }
          });
          return;
        }
      }

      res.json({ connected: true, isPlaying: false, track: null });
    } catch {
      res.json({ connected: true, isPlaying: false, track: null });
    }
  });

  app.post("/api/spotify/disconnect", (_req, res) => {
    res.clearCookie("spotify_token", { httpOnly: true, secure: true, sameSite: "none", path: "/" });
    res.clearCookie("spotify_refresh_token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/"
    });
    res.json({ ok: true });
  });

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
