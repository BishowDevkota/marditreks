import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: `Admin sign in | ${SITE_NAME}` },
  robots: { index: false, follow: false },
};

// Session-sensitive: never cache.
export const dynamic = "force-dynamic";

/**
 * The only sign-in on the site. It sits outside app/admin/(protected), whose
 * layout sends anyone who is not an admin here.
 */
export default async function AdminLoginPage() {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role === "admin") redirect("/admin");

  return (
    <AuthShell>
      <div className="mb-8 text-center lg:hidden">
        <ShieldCheck className="mx-auto h-9 w-9 text-primary" />
      </div>

      <h1 className="text-2xl font-bold text-foreground">Admin sign in</h1>
      <p className="mt-2 text-sm text-text-muted">Sign in to manage {SITE_NAME}.</p>

      <LoginForm />
    </AuthShell>
  );
}
