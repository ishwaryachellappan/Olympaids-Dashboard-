"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { login } from "@/lib/auth-actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="mt-6 space-y-4">
      {state?.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {state.error}
        </div>
      )}
      <div>
        <label htmlFor="username" className="mb-1 block text-sm font-medium">Username</label>
        <input id="username" name="username" autoComplete="username" required
          className="w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2.5 text-sm" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"}
            autoComplete="current-password" required
            className="w-full rounded-lg border border-gray-200 bg-[#F5F7FB] px-3 py-2.5 pr-16 text-sm" />
          <button type="button" onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#64748B]">
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <button disabled={pending}
        className="w-full rounded-lg bg-[#0B1530] py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <Link href="/" className="block border-t border-gray-100 pt-4 text-center text-sm font-medium text-[#64748B]">
        ← Back to public website
      </Link>
    </form>
  );
}