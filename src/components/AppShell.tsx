import { Link, useLocation } from "@tanstack/react-router";
import { Compass, MessageCircle, Heart, User } from "lucide-react";
import type { ReactNode } from "react";

export function AppShell({ children, hideNav = false }: { children: ReactNode; hideNav?: boolean }) {
  const { pathname } = useLocation();
  const items = [
    { to: "/grid", icon: Compass, label: "Cruise" },
    { to: "/chats", icon: MessageCircle, label: "Chats" },
    { to: "/match", icon: Heart, label: "Match" },
    { to: "/profile", icon: User, label: "Me" },
  ];
  return (
    <div className="relative mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <main className="flex-1 pb-24">{children}</main>
      {!hideNav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-border bg-popover/95 backdrop-blur">
          <ul className="flex items-center justify-around px-2 py-2">
            {items.map(({ to, icon: Icon, label }) => {
              const active = pathname.startsWith(to);
              return (
                <li key={to}>
                  <Link
                    to={to}
                    className="flex flex-col items-center gap-1 px-3 py-1.5 text-[11px]"
                  >
                    <Icon
                      size={22}
                      className={active ? "text-primary" : "text-muted-foreground"}
                      strokeWidth={active ? 2.4 : 1.8}
                    />
                    <span className={active ? "font-semibold text-foreground" : "text-muted-foreground"}>
                      {label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
