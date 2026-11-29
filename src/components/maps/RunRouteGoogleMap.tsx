import {
  AdvancedMarker,
  ColorScheme,
  Map as GoogleMap,
  Pin,
  Polyline,
  useMap
} from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";

import { MapsProviderWrapper } from "@/components/maps/MapsProviderWrapper";
import { RoutePoint } from "@/types";

interface RunRouteGoogleMapProps {
  points: RoutePoint[];
  height?: number;
  liveMode?: boolean;
  centerOverride?: { lat: number; lng: number } | null;
}

const MapViewportController = ({
  points,
  liveMode,
  centerOverride
}: {
  points: RoutePoint[];
  liveMode: boolean;
  centerOverride?: { lat: number; lng: number } | null;
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    if (liveMode) {
      const target = centerOverride ?? points[points.length - 1];
      if (target) {
        map.panTo({ lat: target.lat, lng: target.lng });
      }
      return;
    }

    if (points.length >= 2 && typeof google !== "undefined" && google.maps?.LatLngBounds) {
      const bounds = new google.maps.LatLngBounds();
      points.forEach((pt) => bounds.extend({ lat: pt.lat, lng: pt.lng }));
      map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
    } else if (points.length === 1) {
      map.panTo({ lat: points[0].lat, lng: points[0].lng });
      map.setZoom(15);
    }
  }, [map, points, liveMode, centerOverride]);

  return null;
};

const RunRouteGoogleMapInner = ({
  points,
  height = 340,
  liveMode = false,
  centerOverride = null
}: RunRouteGoogleMapProps) => {
  const path = useMemo(
    () => points.map((pt) => ({ lat: pt.lat, lng: pt.lng })),
    [points]
  );

  const startPoint = path[0] ?? centerOverride ?? { lat: 37.7955, lng: -122.465 };
  const endPoint = path.length > 1 ? path[path.length - 1] : null;
  const defaultCenter = endPoint && liveMode ? endPoint : startPoint;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height,
        borderRadius: 18,
        overflow: "hidden",
        border: "1px solid var(--border-strong)",
        backgroundColor: "#0a0d14"
      }}
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        colorScheme={ColorScheme.DARK}
        defaultCenter={defaultCenter}
        defaultZoom={liveMode ? 16 : 14}
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={true}
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        style={{ width: "100%", height: "100%" }}
      >
        <MapViewportController
          points={points}
          liveMode={liveMode}
          centerOverride={centerOverride}
        />

        {path.length >= 2 ? (
          <>
            <Polyline
              path={path}
              strokeColor="#07080B"
              strokeOpacity={0.75}
              strokeWeight={8}
              geodesic
            />
            <Polyline
              path={path}
              strokeColor={liveMode ? "#38BDF8" : "#D8F255"}
              strokeOpacity={0.96}
              strokeWeight={4.5}
              geodesic
            />
          </>
        ) : null}

        <AdvancedMarker position={startPoint} title="Start Point">
          <Pin
            background="#D8F255"
            borderColor="#07080B"
            glyphColor="#07080B"
            glyphText="A"
            scale={1.05}
          />
        </AdvancedMarker>

        {endPoint ? (
          <AdvancedMarker
            position={endPoint}
            title={liveMode ? "Current Location" : "Finish Point"}
          >
            {liveMode ? (
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 999,
                  backgroundColor: "#38BDF8",
                  border: "3px solid #FFFFFF",
                  boxShadow: "0 0 18px rgba(56, 189, 248, 0.9)"
                }}
              />
            ) : (
              <Pin
                background="#C5B4FB"
                borderColor="#07080B"
                glyphColor="#07080B"
                glyphText="B"
                scale={1.05}
              />
            )}
          </AdvancedMarker>
        ) : null}
      </GoogleMap>
    </div>
  );
};

export const RunRouteGoogleMap = (props: RunRouteGoogleMapProps) => (
  <MapsProviderWrapper fallbackHeight={props.height ?? 340}>
    <RunRouteGoogleMapInner {...props} />
  </MapsProviderWrapper>
);
