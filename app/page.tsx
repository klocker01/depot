import { auth, signOut } from "@/auth";
import LinksBay from "@/components/LinksBay";
import FilesBay from "@/components/FilesBay";

export default async function Home() {
  const session = await auth();

  return (
    <>
      <header className="topbar">
        <div className="wordmark">
          De<span>pot</span>
        </div>
        <div className="topbar-meta">Holding bay · est. 2026</div>
        <div className="spacer" />
        <div className="user-chip">{session?.user?.email}</div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button type="submit" className="signout">
            Sign out
          </button>
        </form>
        <div className="stripe" />
      </header>

      <main className="shell">
        <div className="bay-grid">
          <LinksBay />
          <FilesBay />
        </div>
      </main>
    </>
  );
}
