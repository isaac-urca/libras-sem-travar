import { Outlet } from "react-router-dom";
import { BottomNav } from "@/components/layout/bottom-nav";
import { TopBar } from "@/components/layout/top-bar";

/**
 * Shell mobile-first: centralizado em telas desktop com largura de app.
 */
export function AppShell() {
  return (
    <div className="flex min-h-screen justify-center bg-surface">
      <div className="relative flex min-h-screen w-full max-w-md flex-col border-x border-line bg-surface shadow-shell">
        <TopBar />
        <main className="flex-1 px-4 pb-6 pt-4">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
