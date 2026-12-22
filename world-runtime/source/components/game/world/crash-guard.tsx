"use client";
/** If a panel or scene breaks, only that part goes: the game explains, keeps the save, and carries on. */
import { Component, type ReactNode } from "react";
const known = new Set<string>();
/** Notes a fault once, on this device only, so it can be fixed without flooding anything. */
export function stumble(where: string, error: unknown) {
  const what = String((error as Error)?.message ?? error).slice(0, 200); if (known.has(where + what)) return; known.add(where + what); console.error(`Kairos: ${where} stumbled`, error);
  try { const log = JSON.parse(localStorage.getItem("kairos-crash-log") ?? "[]"); localStorage.setItem("kairos-crash-log", JSON.stringify([...log.slice(-9), { at: Date.now(), where, what }])); } catch { /* optional */ }
}
export class CrashGuard extends Component<{ children: ReactNode; quiet?: boolean; name: string; onReset?: () => void }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error: unknown) { stumble(this.props.name, error); if (this.props.quiet) queueMicrotask(() => this.props.onReset?.()); }
  render() {
    if (!this.state.broken) return this.props.children; if (this.props.quiet) return null;
    return <div className="crash" role="alert"><h1>That part stopped working</h1><p>Your progress is safe on this device. Carry on and Kairos will open again where you left it.</p><button type="button" onClick={() => { this.props.onReset?.(); location.reload(); }}>Carry on</button></div>;
  }
}
