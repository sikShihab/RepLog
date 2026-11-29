import { BarChart3, Dumbbell, Home, User } from "lucide-react";
import { PropsWithChildren } from "react";

import { AppText } from "@/components/ui/AppText";

export type AppTab = "home" | "workout" | "progress" | "profile";

interface TabShellProps extends PropsWithChildren {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const tabs: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
  { id: "home", label: "Home", Icon: Home },
  { id: "workout", label: "Workout", Icon: Dumbbell },
  { id: "progress", label: "Progress", Icon: BarChart3 },
  { id: "profile", label: "Profile", Icon: User }
];

export const TabShell = ({ activeTab, onSelectTab, children }: TabShellProps) => (
  <>
    {children}
    <nav className="sl-tabbar" aria-label="Main navigation">
      {tabs.map(({ id, label, Icon }) => {
        const focused = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className="sl-tab-item"
            aria-current={focused ? "page" : undefined}
          >
            <div className={focused ? "sl-tab-active" : "sl-tab-inactive"}>
              <Icon size={20} color={focused ? "var(--accent)" : "var(--text-faint)"} />
              <AppText
                variant="caption"
                weight="bold"
                color={focused ? "var(--accent)" : "var(--text-faint)"}
              >
                {label}
              </AppText>
            </div>
          </button>
        );
      })}
    </nav>
  </>
);
