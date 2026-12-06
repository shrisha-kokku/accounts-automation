"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { modules } from "./modules";
import { receivablesPages, receivablesPath } from "./receivables/navigation";
import { plannedSubmodules } from "./submodules";

export default function Sidebar() {
  const pathname = usePathname();
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  return (
    <aside className="sidebar">
      <Link href="/receivables" className="brand">
        <span aria-hidden="true" className="brand-mark">A</span>
        <span>Amaavigo <small>Finance workspace</small></span>
      </Link>
      <nav aria-label="Main navigation">
        {modules.map((item) => {
          const path = "/" + item.slug;
          const active = pathname === path || pathname.startsWith(path + "/");
          const expanded = expandedModules[item.slug] ?? active;
          const listId = `sidebar-pages-${item.slug}`;
          const pages = item.slug === "receivables"
            ? receivablesPages.map(({ slug, title }) => ({ href: receivablesPath(slug), title }))
            : plannedSubmodules[item.slug].map(({ slug, title }) => ({ href: path + "/" + slug, title }));
          return (
            <div key={item.slug} className="sidebar-group">
              <div className="sidebar-module" data-active={active}>
                <Link href={path}
                  aria-current={pathname === path && (item.slug !== "receivables" || !expanded) ? "page" : undefined}
                  onClick={() => setExpandedModules((current) => ({ ...current, [item.slug]: true }))}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={item.icon} />
                  </svg>
                  {item.title}
                </Link>
                <button type="button" className="sidebar-chevron" aria-expanded={expanded}
                  aria-controls={listId} aria-label={`${expanded ? "Collapse" : "Expand"} ${item.title}`}
                  onClick={() => setExpandedModules((current) => ({
                    ...current, [item.slug]: !(current[item.slug] ?? active),
                  }))}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              </div>
              <ul id={listId} hidden={!expanded} className="sidebar-submodules" aria-label={item.title + " pages"}>
                {pages.map(({ href, title }) => (
                  <li key={href}><Link href={href} aria-current={pathname === href ? "page" : undefined}>{title}</Link></li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
