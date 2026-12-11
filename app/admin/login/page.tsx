import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAdmin } from "@/lib/session";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Administrator Login",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin/dashboard");

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col justify-between bg-[#0B1530] p-10 text-white">
        <div>
  <span className="inline-block rounded-lg bg-white px-3 py-2">
    <img src="/fioneer-logo.png" alt="SAP Fioneer" className="h-8 w-auto" />
  </span>
  <p className="mt-3 text-lg font-bold">OLYMPIADS</p>
</div>
        <div>
          <h1 className="text-4xl font-bold">Administrator Portal</h1>
          <p className="mt-3 text-slate-300">Manage championships, games, teams, fixtures and scores.</p>
        </div>
        <p className="border-t border-white/10 pt-4 text-sm text-slate-400">Authorised administrators only</p>
      </div>
      <div className="flex items-center justify-center bg-[#F5F7FB] p-6">
        <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="text-sm text-[#64748B]">Enter your administrator credentials</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}