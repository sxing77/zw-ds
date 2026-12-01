'use client';

/**
 * 古籍库搜索框 — client component
 *
 * 输入 → 实时搜索 → 跳转 /library/search?q=xxx
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function LibrarySearch() {
  const [q, setQ] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    const query = q.trim();
    if (!query) return;
    startTransition(() => {
      router.push(`/library/search?q=${encodeURIComponent(query)}`);
    });
  };

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (!isPending) submit();
      }}
      className="flex items-stretch border border-[var(--zw-line)] bg-[var(--zw-panel)] rounded-full p-1 shadow-[var(--zw-shadow)] focus-within:border-[var(--zw-accent)] transition-colors"
    >
      <input
        type="search"
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="搜索原文，如：七杀朝斗"
        aria-label="搜索古籍原文"
        className="flex-1 min-w-0 px-4 py-2 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] bg-transparent border-0 outline-none"
      />
      <button
        type="submit"
        disabled={isPending || !q.trim()}
        className="px-5 py-2 text-xs font-bold tracking-[0.08em] rounded-full transition-all shrink-0 bg-[var(--zw-button)] text-[var(--zw-button-ink)] hover:opacity-90 disabled:bg-[var(--zw-soft)] disabled:text-[var(--zw-muted)] disabled:cursor-not-allowed cursor-pointer"
      >
        {isPending ? '检索中' : '检索'}
      </button>
    </form>
  );
}
