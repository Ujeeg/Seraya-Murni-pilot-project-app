"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { brand } from "@/lib/brand";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@origimilk.local");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api<{ access_token: string }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(res.access_token);
      router.push("/dashboard");
    } catch {
      setError("Email atau password salah");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden">
      <div
        className="seraya-blob -left-24 top-20 h-72 w-72"
        aria-hidden
      />
      <div
        className="seraya-blob -right-16 bottom-32 h-56 w-56 opacity-60"
        aria-hidden
      />

      <div
        className="relative hidden w-1/2 flex-col justify-between p-10 text-white lg:flex"
        style={{
          background: `linear-gradient(165deg, ${brand.colors.primaryDark} 0%, ${brand.colors.primary} 55%, ${brand.colors.terracotta} 100%)`,
        }}
      >
        <div className="flex items-center gap-3">
          <Image src="/logo.svg" alt={brand.name} width={48} height={48} />
          <span className="font-display text-2xl font-bold lowercase tracking-tight">
            {brand.name}
          </span>
        </div>
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-white/60">
            {brand.tagline}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight">
            Susu Murni Pasteurisasi
          </h2>
          <p className="mt-3 max-w-md text-white/80">
            Kami jaga segarnya, dari awal sampai akhir tanpa kehilangan esensi.
          </p>
        </div>
        <p className="text-xs text-white/50">© Seraya · Bandung</p>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-6">
        <form onSubmit={onSubmit} className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image src="/logo.svg" alt={brand.name} width={40} height={40} />
            <span className="font-display text-xl font-bold lowercase text-primary-dark">
              {brand.name}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-primary-dark">Masuk Admin</h1>
          <p className="mt-1 text-sm text-muted">Panel operasional Seraya</p>

          <label htmlFor="login-email" className="mt-6 block text-sm font-medium">
            Email
          </label>
          <input
            id="login-email"
            className="input-field mt-1"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="login-password" className="mt-4 block text-sm font-medium">
            Password
          </label>
          <input
            id="login-password"
            className="input-field mt-1"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="mt-3 text-sm text-danger">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full disabled:opacity-60">
            {loading ? "Masuk..." : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
