import {
  Activity,
  CheckCircle2,
  ExternalLink,
  Music2,
  RefreshCw,
  Upload,
  Watch
} from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useApp } from "@/hooks/useApp";
import { hapticPresets } from "@/utils/haptics";
import { parseHealthConnectorPayload } from "@/utils/healthConnectors";

interface ConnectedAppsCardProps {
  compact?: boolean;
}

export const ConnectedAppsCard = ({ compact = false }: ConnectedAppsCardProps) => {
  const {
    connectorPrefs,
    setAutoSyncEnabled,
    connectAppleFitness,
    disconnectAppleFitness,
    setHealthProviderConnection,
    spotifyStatus,
    connectSpotify,
    disconnectSpotify,
    triggerAutoSync,
    autoSyncing
  } = useApp();

  const [spotifyMessage, setSpotifyMessage] = useState<string | null>(null);
  const [appleMessage, setAppleMessage] = useState<string | null>(null);
  const appleInputRef = useRef<HTMLInputElement | null>(null);

  const handleSpotifyConnect = async () => {
    setSpotifyMessage(null);
    hapticPresets.tap();
    const res = await connectSpotify();
    if (!res.ok && res.message) {
      setSpotifyMessage(res.message);
    }
  };

  const handleAppleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAppleMessage(null);
    try {
      const text = await file.text();
      const parsed = parseHealthConnectorPayload(text);
      await connectAppleFitness(parsed);
      hapticPresets.swipeComplete();
      setAppleMessage(
        `Imported ${parsed.sourceLabel}: ${parsed.sleepHours}h sleep · HRV ${parsed.hrvMs}ms · RHR ${parsed.restingHr} bpm.`
      );
    } catch (err) {
      setAppleMessage(
        err instanceof Error
          ? err.message
          : "Could not parse file. Upload Apple Health export.xml or Health JSON."
      );
    }
  };

  return (
    <Card style={{ padding: compact ? 18 : 22, gap: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <div>
          <AppText variant="title" weight="bold">
            Connected Apps &amp; Health Connectors
          </AppText>
          <AppText variant="caption" color="var(--text-muted)">
            Link Spotify for workout playback &amp; voice ducking, and Apple Fitness / Health
            Connect for auto-synced sleep readiness.
          </AppText>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticPresets.tap();
            setAutoSyncEnabled(!connectorPrefs.autoSyncEnabled);
          }}
          className={`sl-filter-chip ${connectorPrefs.autoSyncEnabled ? "sl-filter-chip--active" : ""}`}
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <RefreshCw size={13} />
          <span>Auto-Sync Sleep: {connectorPrefs.autoSyncEnabled ? "ON" : "OFF"}</span>
        </button>
      </div>

      <div className="grid-2">
        {/* Spotify Integration Card */}
        <div
          style={{
            padding: 16,
            borderRadius: 18,
            backgroundColor: "var(--surface-interactive)",
            border: spotifyStatus.connected
              ? "1px solid rgba(74, 222, 128, 0.45)"
              : "1px solid var(--border-strong)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 12
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: "rgba(30, 215, 96, 0.16)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Music2 size={18} color="#1ED760" />
                </div>
                <div>
                  <AppText variant="section" weight="bold">
                    Spotify
                  </AppText>
                  <AppText variant="caption" color="var(--text-faint)">
                    {spotifyStatus.connected
                      ? `Connected as ${spotifyStatus.displayName || "Athlete"}`
                      : spotifyStatus.configured
                        ? "Ready to connect via OAuth"
                        : "OAuth setup or Companion mode"}
                  </AppText>
                </div>
              </div>

              {spotifyStatus.connected ? (
                <span
                  style={{
                    padding: "3px 9px",
                    borderRadius: 999,
                    backgroundColor: "rgba(74, 222, 128, 0.16)",
                    color: "var(--success)",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4
                  }}
                >
                  <CheckCircle2 size={12} /> Connected
                </span>
              ) : null}
            </div>

            {spotifyStatus.connected && spotifyStatus.nowPlaying?.track ? (
              <div
                style={{
                  padding: "8px 10px",
                  borderRadius: 12,
                  backgroundColor: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--border)"
                }}
              >
                <AppText variant="caption" weight="bold" color="var(--accent)">
                  {spotifyStatus.nowPlaying.isPlaying ? "Now Playing" : "Recently Played"}
                </AppText>
                <AppText variant="caption" color="var(--text)">
                  {spotifyStatus.nowPlaying.track.trackName} —{" "}
                  {spotifyStatus.nowPlaying.track.artistName}
                </AppText>
              </div>
            ) : (
              <AppText variant="caption" color="var(--text-muted)">
                Connect your Spotify account to sync live workout tracks and duck volume during AI
                voice cues &amp; 1km run splits.
              </AppText>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {spotifyStatus.connected ? (
              <Button
                label="Disconnect Spotify"
                onPress={() => void disconnectSpotify()}
                variant="ghost"
                compact
              />
            ) : (
              <Button label="Connect Spotify" onPress={handleSpotifyConnect} compact />
            )}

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
                color: "var(--text-muted)"
              }}
            >
              <span>Open Spotify</span>
              <ExternalLink size={12} />
            </a>
          </div>

          {spotifyMessage ? (
            <AppText variant="caption" color="var(--warning)">
              {spotifyMessage}
            </AppText>
          ) : null}
        </div>

        {/* Apple Fitness / Apple Health Integration Card */}
        <div
          style={{
            padding: 16,
            borderRadius: 18,
            backgroundColor: "var(--surface-interactive)",
            border: connectorPrefs.appleFitnessConnected
              ? "1px solid rgba(216, 242, 85, 0.42)"
              : "1px solid var(--border-strong)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 12
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: "var(--accent-soft)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Watch size={18} color="var(--accent)" />
                </div>
                <div>
                  <AppText variant="section" weight="bold">
                    Apple Fitness &amp; Health
                  </AppText>
                  <AppText variant="caption" color="var(--text-faint)">
                    {connectorPrefs.appleFitnessConnected
                      ? "Auto-syncing sleep & recovery"
                      : "Connect for sleep readiness"}
                  </AppText>
                </div>
              </div>

              {connectorPrefs.appleFitnessConnected ? (
                <span
                  style={{
                    padding: "3px 9px",
                    borderRadius: 999,
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent)",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4
                  }}
                >
                  <CheckCircle2 size={12} /> Connected
                </span>
              ) : null}
            </div>

            <AppText variant="caption" color="var(--text-muted)">
              Pulls sleep hours, HRV, and resting heart rate into your HomePage Readiness Score, or
              import an Apple Health <code style={{ color: "var(--accent)" }}>export.xml</code> /
              JSON snapshot directly.
            </AppText>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {connectorPrefs.appleFitnessConnected ? (
              <>
                <Button
                  label={autoSyncing ? "Syncing..." : "Sync Now"}
                  onPress={() => void triggerAutoSync(true)}
                  disabled={autoSyncing}
                  compact
                />
                <Button
                  label="Disconnect"
                  onPress={disconnectAppleFitness}
                  variant="ghost"
                  compact
                />
              </>
            ) : (
              <Button
                label="Connect Apple Fitness"
                onPress={() => void connectAppleFitness()}
                compact
              />
            )}

            <input
              ref={appleInputRef}
              type="file"
              accept=".xml,.json,text/xml,application/json"
              onChange={handleAppleFileImport}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => appleInputRef.current?.click()}
              className="sl-filter-chip"
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Upload size={12} />
              <span>Import Apple XML/JSON</span>
            </button>
          </div>

          {appleMessage ? (
            <AppText variant="caption" color="var(--accent)">
              {appleMessage}
            </AppText>
          ) : null}
        </div>
      </div>

      {/* Additional Browser Connectors Row */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginRight: 4 }}>
          <Activity size={13} color="var(--text-faint)" />
          <AppText variant="caption" color="var(--text-faint)">
            Browser Health Connectors:
          </AppText>
        </span>
        <button
          type="button"
          onClick={() =>
            setHealthProviderConnection("health_connect", !connectorPrefs.healthConnectConnected)
          }
          className={`sl-filter-chip ${connectorPrefs.healthConnectConnected ? "sl-filter-chip--active" : ""}`}
        >
          Google Health Connect {connectorPrefs.healthConnectConnected ? "· Linked" : ""}
        </button>
        <button
          type="button"
          onClick={() => setHealthProviderConnection("garmin", !connectorPrefs.garminConnected)}
          className={`sl-filter-chip ${connectorPrefs.garminConnected ? "sl-filter-chip--active" : ""}`}
        >
          Garmin Connect {connectorPrefs.garminConnected ? "· Linked" : ""}
        </button>
      </div>
    </Card>
  );
};
