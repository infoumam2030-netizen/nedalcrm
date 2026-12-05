"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllRead, markRead } from "./actions";

export function MarkAll() {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => { await markAllRead(); })} className="min-h-11 rounded-full border border-line-strong px-5 text-sm hover:border-accent hover:text-accent disabled:opacity-60">
      تعليم الكل كمقروء
    </button>
  );
}

export function NotifLink({ id, href, unread, children }: { id: string; href: string; unread: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <a
      href={href}
      onClick={(e) => {
        if (!unread) return;
        e.preventDefault();
        void markRead(id).finally(() => router.push(href));
      }}
      className={`block px-5 py-4 transition-colors hover:bg-graphite-soft ${unread ? "" : "opacity-60"}`}
    >
      {children}
    </a>
  );
}
