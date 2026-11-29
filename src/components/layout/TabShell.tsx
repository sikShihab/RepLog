import { BarChart3, Camera, Dumbbell, Home, User } from "lucide-react";
import { PropsWithChildren, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { goalLabels } from "@/constants/copy";
import { brandLogoSrc } from "@/constants/media";
import { useApp } from "@/hooks/useApp";

export type AppTab = "home" | "workout" | "meals" | "progress" | "profile";

interface TabShellProps extends PropsWithChildren {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const tabs: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
  { id: "home", label: "Activity", Icon: Home },
  { id: "workout", label: "Workout", Icon: Dumbbell },
  { id: "meals", label: "Meals AI", Icon: Camera },
  { id: "progress", label: "Progress", Icon: BarChart3 },
  { id: "profile", label: "Profile", Icon: User }
];

export const TabShell = ({ activeTab, onSelectTab, children }: TabShellProps) => {
  const { profile, activeWorkout } = useApp();
  const [logoFailed, setLogoFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials =
    profile?.name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SL";

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Primary sidebar navigation">
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 6px" }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                overflow: "hidden",
                border: "1px solid rgba(216, 242, 85, 0.35)",
                backgroundColor: "#0D0E12",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}
            >
              {!logoFailed ? (
                <img
                  src={brandLogoSrc}
                  alt="SetLog"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <AppText variant="section" weight="bold" color="var(--accent)">
                  S
                </AppText>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <AppText variant="section" weight="bold">
                SetLog
              </AppText>
              <AppText variant="caption" color="var(--text-faint)" style={{ fontSize: 11 }}>
                Strength &amp; Nutrition
              </AppText>
            </div>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {tabs.map(({ id, label, Icon }) => {
              const focused = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`sl-sidebar-btn ${focused ? "sl-sidebar-btn--active" : ""}`}
                  aria-current={focused ? "page" : undefined}
                >
                  <Icon
                    size={18}
                    color={focused ? "var(--ink-dark)" : "var(--text-muted)"}
                    strokeWidth={focused ? 2.4 : 2}
                  />
                  <span>{label}</span>
                  {id === "workout" && activeWorkout ? (
                    <span
                      style={{
                        marginLeft: "auto",
                        padding: "2px 8px",
                        borderRadius: 999,
                        backgroundColor: focused ? "var(--ink-dark)" : "var(--accent)",
                        color: focused ? "var(--accent)" : "var(--ink-dark)",
                        fontSize: 11,
                        fontWeight: 700
                      }}
                    >
                      Live
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {profile ? (
          <button
            type="button"
            onClick={() => onSelectTab("profile")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 16,
              border: "1px solid var(--border)",
              backgroundColor: "var(--surface-default)",
              textAlign: "left"
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 999,
                backgroundColor: "var(--lavender-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
                border: "1px solid rgba(197, 180, 251, 0.35)"
              }}
            >
              {profile.photoURL && !avatarFailed ? (
                <img
                  src={profile.photoURL}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <AppText variant="label" weight="bold" color="var(--lavender)">
                  {initials}
                </AppText>
              )}
            </div>
            <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
              <AppText
                variant="label"
                weight="bold"
                style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              >
                {profile.name}
              </AppText>
              <AppText variant="caption" color="var(--text-faint)">
                {goalLabels[profile.goal]}
              </AppText>
            </div>
          </button>
        ) : null}
      </aside>

      <main className="app-main">{children}</main>

      <div className="sl-tabbar-wrap">
        <nav className="sl-tabbar" aria-label="Bottom navigation">
          {tabs.map(({ id, label, Icon }) => {
            const focused = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`sl-tab-btn ${focused ? "sl-tab-btn--active" : ""}`}
                aria-label={label}
                aria-current={focused ? "page" : undefined}
              >
                <Icon
                  size={20}
                  color={focused ? "var(--ink-dark)" : "#5b6070"}
                  strokeWidth={focused ? 2.4 : 2}
                />
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
