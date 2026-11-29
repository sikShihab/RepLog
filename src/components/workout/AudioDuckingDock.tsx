import { ExternalLink, Music2, Pause, Play, Upload, Volume2 } from "lucide-react";
import { ChangeEvent, useEffect, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { audioCoach, MusicSourceMode } from "@/utils/audioCoach";
import { hapticPresets } from "@/utils/haptics";

export const AudioDuckingDock = () => {
  const { spotifyStatus, connectSpotify } = useApp();
  const [state, setState] = useState(() => audioCoach.getState());
  const [spotifyNote, setSpotifyNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = audioCoach.subscribe(() => {
      setState(audioCoach.getState());
    });
    return unsub;
  }, []);

  const handleUploadTrack = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    audioCoach.loadCustomAudio(file);
  };

  const modes: Array<{ id: MusicSourceMode; label: string }> = [
    { id: "workout_mix", label: "128 BPM Mix" },
    { id: "spotify", label: spotifyStatus.connected ? "Spotify · Live" : "Spotify" },
    { id: "apple_music", label: "Apple Music" }
  ];

  const subtitleText =
    state.mode === "spotify" && spotifyStatus.connected && spotifyStatus.nowPlaying?.track
      ? `${spotifyStatus.nowPlaying.track.trackName} — ${spotifyStatus.nowPlaying.track.artistName}`
      : state.mode === "spotify" && spotifyStatus.connected
        ? `Spotify Connected (${spotifyStatus.displayName || "Athlete"})`
        : state.trackTitle;

  return (
    <Card
      style={{
        padding: 16,
        gap: 12,
        borderColor: state.isDucked
          ? "rgba(197, 180, 251, 0.55)"
          : "rgba(255, 255, 255, 0.1)"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: state.isDucked ? "var(--lavender-soft)" : "var(--accent-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}
          >
            <Music2 size={18} color={state.isDucked ? "var(--lavender)" : "var(--accent)"} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <AppText variant="label" weight="bold">
                Smart Music Ducking
              </AppText>
              <span
                style={{
                  padding: "2px 8px",
                  borderRadius: 999,
                  backgroundColor: state.isDucked
                    ? "var(--lavender-soft)"
                    : "rgba(255,255,255,0.08)",
                  color: state.isDucked ? "var(--lavender)" : "var(--text-muted)",
                  fontSize: 11,
                  fontWeight: 700
                }}
              >
                {state.isDucked ? "Ducked 20% · Coach Speaking" : "Auto-Duck Ready"}
              </span>
            </div>
            <AppText variant="caption" color="var(--text-muted)">
              {subtitleText}
            </AppText>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Button
            label={state.isPlaying ? "Pause Music" : "Play Music"}
            onPress={() => {
              hapticPresets.tap();
              audioCoach.togglePlayback();
            }}
            variant={state.isPlaying ? "secondary" : "primary"}
            compact
            icon={
              state.isPlaying ? (
                <Pause size={14} color="var(--ink-dark)" />
              ) : (
                <Play size={14} color="var(--ink-dark)" />
              )
            }
          />
          <Button
            label="Test Coach Duck"
            onPress={() => {
              hapticPresets.tap();
              audioCoach.speakCoach(
                "Drive through your heels, keep your chest tall, two clean reps left."
              );
            }}
            variant="ghost"
            compact
            icon={<Volume2 size={14} color="var(--lavender)" />}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <div className="sl-filter-row">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => audioCoach.setMode(m.id)}
              className={`sl-filter-chip ${state.mode === m.id ? "sl-filter-chip--active" : ""}`}
            >
              {m.label}
            </button>
          ))}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleUploadTrack}
            style={{ display: "none" }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`sl-filter-chip ${state.mode === "custom_file" ? "sl-filter-chip--active" : ""}`}
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <Upload size={12} />
            <span>Own Track</span>
          </button>

          {state.mode === "spotify" && !spotifyStatus.connected ? (
            <button
              type="button"
              onClick={async () => {
                setSpotifyNote(null);
                const res = await connectSpotify();
                if (!res.ok && res.message) setSpotifyNote(res.message);
              }}
              className="sl-filter-chip"
              style={{ color: "#1ED760", borderColor: "rgba(30, 215, 96, 0.45)" }}
            >
              Connect Spotify Account
            </button>
          ) : null}

          {state.mode === "spotify" ? (
            <a
              href="https://open.spotify.com"
              target="_blank"
              rel="noopener noreferrer"
              className="sl-filter-chip"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                textDecoration: "none",
                color: "var(--accent)"
              }}
            >
              <span>Open Spotify</span>
              <ExternalLink size={12} />
            </a>
          ) : null}

          {state.mode === "apple_music" ? (
            <a
              href="https://music.apple.com"
              target="_blank"
              rel="noopener noreferrer"
              className="sl-filter-chip"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                textDecoration: "none",
                color: "var(--lavender)"
              }}
            >
              <span>Open Apple Music</span>
              <ExternalLink size={12} />
            </a>
          ) : null}
        </div>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Volume2 size={14} color="var(--text-faint)" />
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={state.volume}
            onChange={(e) => audioCoach.setVolume(Number(e.target.value))}
            aria-label="Music playback volume"
            style={{ width: 96, accentColor: "var(--accent)" }}
          />
        </label>
      </div>

      {spotifyNote ? (
        <AppText variant="caption" color="var(--warning)">
          {spotifyNote}
        </AppText>
      ) : null}
    </Card>
  );
};
