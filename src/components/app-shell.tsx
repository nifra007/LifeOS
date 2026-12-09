"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { LogOutIcon, MenuIcon, SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { CommandSearch } from "@/components/command-search";
import { MorningModal } from "@/components/morning-modal";
import { MOBILE_TABS, NAV_SECTIONS, SETTINGS_ITEM, type NavItem } from "@/components/nav";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "group flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground",
        active && "bg-accent text-foreground",
      )}
    >
      <item.icon className={cn("size-4 shrink-0", active ? "text-primary" : "opacity-80")} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarContent({ onNavigate, onSearch }: { onNavigate?: () => void; onSearch: () => void }) {
  return (
    <div className="flex h-full flex-col gap-4 px-3 py-4">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2 px-2">
        <div className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-violet-500 text-[13px] font-bold text-white shadow-sm">
          L
        </div>
        <span className="text-[15px] font-semibold tracking-tight">Life OS</span>
      </Link>

      <button
        onClick={onSearch}
        className="flex h-8 items-center gap-2 rounded-md border bg-card px-2.5 text-[13px] text-muted-foreground shadow-xs transition-colors hover:text-foreground"
      >
        <SearchIcon className="size-3.5" />
        <span className="flex-1 text-left">Suchen…</span>
        <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">⌘K</kbd>
      </button>

      <nav className="-mx-1 flex flex-1 flex-col gap-4 overflow-y-auto px-1">
        {NAV_SECTIONS.map((section, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            {section.title && (
              <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground/70 uppercase">
                {section.title}
              </div>
            )}
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-0.5 border-t pt-3">
        <NavLink item={SETTINGS_ITEM} onNavigate={onNavigate} />
        <div className="flex items-center justify-between pl-1">
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex h-8 items-center gap-2.5 rounded-md px-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <LogOutIcon className="size-4" /> Abmelden
          </button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Tastaturkürzel: ⌘K Suche, "g" + Taste Navigation
  useEffect(() => {
    let gPressed = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || e.metaKey || e.ctrlKey) return;
      if (e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === "g") {
        gPressed = Date.now();
        return;
      }
      if (Date.now() - gPressed < 800) {
        const map: Record<string, string> = { d: "/", t: "/today", k: "/calendar", r: "/review", z: "/goals", a: "/analytics" };
        const href = map[e.key.toLowerCase()];
        if (href) router.push(href);
        gPressed = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r bg-sidebar lg:block">
        <SidebarContent onSearch={() => setSearchOpen(true)} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile-Topbar */}
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md lg:hidden">
          <Button variant="ghost" size="icon-sm" onClick={() => setMobileOpen(true)} aria-label="Menü">
            <MenuIcon />
          </Button>
          <span className="flex-1 text-sm font-semibold">Life OS</span>
          <Button variant="ghost" size="icon-sm" onClick={() => setSearchOpen(true)} aria-label="Suche">
            <SearchIcon />
          </Button>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">{children}</main>

        {/* Mobile-Tabbar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
          {MOBILE_TABS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground",
                  active && "text-primary",
                )}
              >
                <item.icon className="size-5" />
                {item.label.replace("Abend-", "")}
              </Link>
            );
          })}
          <button
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground"
          >
            <MenuIcon className="size-5" />
            Mehr
          </button>
        </nav>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent
            onNavigate={() => setMobileOpen(false)}
            onSearch={() => {
              setMobileOpen(false);
              setSearchOpen(true);
            }}
          />
        </SheetContent>
      </Sheet>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <Suspense fallback={null}>
        <MorningModal />
      </Suspense>
    </div>
  );
}
