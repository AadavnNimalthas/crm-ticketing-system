"use client";

import { Suspense } from "react";
import Reveal from "@/components/Reveal";
import AuthForms from "./AuthForms";
import Settings from "./Settings";
import { useUser } from "@/lib/useUser";

/* One route, two faces: the unified auth experience when signed out,
   the full settings hub when signed in. */

export default function AccountGate() {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <div className="panel panel--graphite" style={{ padding: "3rem" }}>
        <p className="mono label--dim">CHECKING SESSION…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="split--rev split">
        <Reveal>
          <div className="meta">
            <div>
              <span>Used for</span>
              <span>Support · Beta access</span>
            </div>
            <div>
              <span>Takes</span>
              <span>Under a minute</span>
            </div>
            <div>
              <span>Your images</span>
              <span style={{ color: "var(--green)" }}>Stay on your device</span>
            </div>
            <div>
              <span>Security</span>
              <span>Managed auth · Optional 2FA</span>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <AuthForms />
        </Reveal>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="panel panel--graphite" style={{ padding: "3rem" }}>
          <p className="mono label--dim">LOADING SETTINGS…</p>
        </div>
      }
    >
      <Settings user={user} />
    </Suspense>
  );
}
