import { redirect } from "next/navigation";
import { setupChecks, setupComplete } from "@/lib/env";

/** Shown before the owner has set their keys. Reveals which are set, never their values. */
export default function SetupPage() {
  if (setupComplete()) redirect("/");
  const checks = setupChecks();
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="panel section" style={{ width: "100%", maxWidth: 620 }}>
        <div className="brand">
          The Swipe File<small>Almost there</small>
        </div>
        <p>
          Your copy needs a few settings before it can run. Add them in Netlify under <strong>Site configuration → Environment
          variables</strong>, then redeploy the site. The setup guide in the repository explains where to get each one.
        </p>
        <table className="table">
          <tbody>
            {checks.map((c) => (
              <tr key={c.key}>
                <td>
                  <strong>{c.label}</strong>
                  <div className="muted"><code>{c.key}</code>{c.required ? "" : " · optional"}</div>
                </td>
                <td className={c.ok ? "ok" : c.required ? "bad" : "muted"}>{c.ok ? "Set" : c.required ? "Missing" : "Not set"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ margin: 0 }}>The password must be at least eight characters long.</p>
      </div>
    </main>
  );
}
