import { useSyncExternalStore } from 'react';

/** Minimal observable store: the only bridge between the engine and React. */
export class Store<T extends object> {
  private subs = new Set<() => void>();
  constructor(private value: T) {}
  get = () => this.value;
  set = (patch: Partial<T>) => {
    let changed = false;
    for (const k in patch) if (!Object.is(this.value[k], patch[k])) { changed = true; break; }
    if (!changed) return;
    this.value = { ...this.value, ...patch };
    this.subs.forEach((f) => f());
  };
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
}
export const useStore = <T extends object, R>(s: Store<T>, pick: (v: T) => R): R =>
  useSyncExternalStore(s.subscribe, () => pick(s.get()));
