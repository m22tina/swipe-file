import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!env().password) redirect("/setup");
  const { next } = await searchParams;
  // Only allow redirects within this site.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="panel section" style={{ width: "100%", maxWidth: 420 }}>
        <div className="brand">
          The Swipe File<small>Your marketing news, every Wednesday</small>
        </div>
        <LoginForm next={safeNext} />
      </div>
    </main>
  );
}
