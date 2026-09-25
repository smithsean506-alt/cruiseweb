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
    <div className="relative mx-auto flex min-h-dvh w-full flex-col bg-background">
      <main className="flex-1 pb-24 md:pb-0 md:pt-16">{children}</main>
      {!hideNav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-popover/95 backdrop-blur md:bottom-auto md:top-0 md:border-b md:border-t-0">
          <ul className="mx-auto flex max-w-7xl items-center justify-around px-2 py-2 md:justify-center md:gap-12">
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
