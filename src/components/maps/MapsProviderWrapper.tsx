import { APIProvider } from "@vis.gl/react-google-maps";
import { MapPin } from "lucide-react";
import { PropsWithChildren, useEffect, useState } from "react";

import { AppText } from "@/components/ui/AppText";

interface MapsProviderWrapperProps extends PropsWithChildren {
  fallbackHeight?: number;
}

let cachedServerKey: string | null = null;

export const MapsProviderWrapper = ({
  children,
  fallbackHeight = 300
}: MapsProviderWrapperProps) => {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || "";
  const [apiKey, setApiKey] = useState<string>(envKey || cachedServerKey || "");
  const [loading, setLoading] = useState<boolean>(!envKey && cachedServerKey === null);

  useEffect(() => {
    if (envKey) {
      setApiKey(envKey);
      setLoading(false);
      return;
    }
    if (cachedServerKey !== null) {
      setApiKey(cachedServerKey);
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetch("/api/maps-config")
      .then((res) => (res.ok ? res.json() : { apiKey: "" }))
      .then((data: { apiKey?: string }) => {
        const resolved = (data.apiKey || "").trim();
        cachedServerKey = resolved;
        if (!cancelled) {
          setApiKey(resolved);
          setLoading(false);
        }
      })
      .catch(() => {
        cachedServerKey = "";
        if (!cancelled) {
          setApiKey("");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [envKey]);

  if (loading) {
    return (
      <div
        style={{
          height: fallbackHeight,
          borderRadius: 18,
          backgroundColor: "var(--surface-interactive)",
          border: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <AppText variant="caption" color="var(--text-muted)">
          Loading Google Maps...
        </AppText>
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div
        style={{
          height: fallbackHeight,
          borderRadius: 18,
          backgroundColor: "var(--surface-interactive)",
          border: "1px solid var(--border-strong)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          padding: 20,
          textAlign: "center"
        }}
      >
        <MapPin size={24} color="var(--accent)" />
        <AppText variant="label" weight="bold">
          Google Maps Preview Pending Runtime Key
        </AppText>
        <AppText variant="caption" color="var(--text-muted)" style={{ maxWidth: 380 }}>
          GPS tracking and route recording continue locally. Restart the app preview after
          provisioning so the Google Maps key is active.
        </AppText>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={["marker", "geometry"]}
      language="en"
      onError={() => {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }}
    >
      {children}
    </APIProvider>
  );
};
