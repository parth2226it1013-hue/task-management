"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Project, Task } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { InvitationsCard } from "@/components/InvitationsCard";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const projects = await api.projects.list();
    setProjects(projects);
    const taskLists = await Promise.all(
      projects.map((p) => api.tasks.list(p.id).catch(() => [] as Task[])),
    );
    setTasks(taskLists.flat());
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const open = tasks.filter((t) => t.status !== "done");
    const overdue = open.filter(
      (t) => t.due_date && new Date(t.due_date) < today,
    ).length;
    const byStatus = {
      todo: tasks.filter((t) => t.status === "todo").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      in_review: tasks.filter((t) => t.status === "in_review").length,
      done: tasks.filter((t) => t.status === "done").length,
    };
    return { total: tasks.length, open: open.length, overdue, byStatus };
  }, [tasks]);

  return (
    <div className="px-8 py-8 max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Dashboard</h1>
      <p className="text-sm text-ink-dim mb-8">An overview of your projects and tasks.</p>

      <InvitationsCard onChange={load} />

      {loading ? (
        <div className="text-sm text-ink-dim">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <StatCard label="Projects" value={projects.length} accent="accent" />
            <StatCard label="Open tasks" value={stats.open} accent="progress" />
            <StatCard
              label="Overdue"
              value={stats.overdue}
              accent={stats.overdue ? "danger" : "muted"}
            />
            <StatCard label="Total tasks" value={stats.total} accent="muted" />
          </div>

          <section className="mb-10">
            <h2 className="text-sm font-medium text-ink-dim mb-3">By status</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(Object.keys(stats.byStatus) as Array<keyof typeof stats.byStatus>).map((s) => (
                <div key={s} className="card p-4 flex items-start gap-3">
                  <span className={`mt-1 inline-block h-2 w-2 rounded-full ${statusDot(s)}`} />
                  <div className="flex-1">
                    <div className="text-xs text-ink-dim">{STATUS_LABEL[s]}</div>
                    <div className="text-2xl font-semibold mt-0.5 tracking-tight">
                      {stats.byStatus[s]}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-ink-dim">Your projects</h2>
              <Link href="/projects" className="text-sm text-accent hover:text-accent-hover font-medium">
                View all →
              </Link>
            </div>
            {projects.length === 0 ? (
              <div className="card p-6 text-sm text-ink-dim">
                No projects yet.{" "}
                <Link href="/projects" className="text-accent hover:text-accent-hover font-medium">
                  Create one
                </Link>
                .
              </div>
            ) : (
              <ul className="space-y-2">
                {projects.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="card flex items-center justify-between px-4 py-3 hover:border-accent/50 hover:shadow-card-hover transition-all"
                    >
                      <div>
                        <div className="text-sm font-medium">{p.name}</div>
                        {p.description && (
                          <div className="text-xs text-ink-mute mt-0.5 line-clamp-1">
                            {p.description}
                          </div>
                        )}
                      </div>
                      <span
                        className={`text-[10px] uppercase tracking-wide font-medium rounded px-1.5 py-0.5 border ${
                          p.role === "admin"
                            ? "border-accent/30 text-accent bg-accent/5"
                            : "border-line text-ink-dim bg-bg-elev"
                        }`}
                      >
                        {p.role}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function statusDot(s: "todo" | "in_progress" | "in_review" | "done") {
  switch (s) {
    case "todo":
      return "bg-status-todo";
    case "in_progress":
      return "bg-status-progress";
    case "in_review":
      return "bg-status-review";
    case "done":
      return "bg-status-done";
  }
}

function StatCard({
  label,
  value,
  accent = "muted",
}: {
  label: string;
  value: number;
  accent?: "accent" | "progress" | "danger" | "muted";
}) {
  const stripe =
    accent === "accent"
      ? "bg-accent"
      : accent === "progress"
      ? "bg-status-progress"
      : accent === "danger"
      ? "bg-priority-urgent"
      : "bg-line";

  const valueClass =
    accent === "danger" && value > 0 ? "text-priority-urgent" : "text-ink";

  return (
    <div className="card relative overflow-hidden p-4">
      <span className={`absolute inset-y-0 left-0 w-0.5 ${stripe}`} />
      <div className="text-xs text-ink-dim">{label}</div>
      <div className={`text-3xl font-semibold mt-1 tracking-tight ${valueClass}`}>
        {value}
      </div>
    </div>
  );
}
