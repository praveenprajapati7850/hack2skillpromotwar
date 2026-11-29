/** Shares one in-flight Promise across concurrent callers with the same key. */
export class InFlightCoalescer<K, V> {
  // Map prevents duplicate upstream requests when identical calls arrive concurrently.
  private readonly inflight = new Map<K, Promise<V>>();

  /** Current number of active in-flight promises. */
  get activeCount(): number {
    return this.inflight.size;
  }

  /** Runs factory once per concurrent key and cleans up when settled. */
  run(key: K, factory: () => Promise<V>): Promise<V> {
    const existing = this.inflight.get(key);
    if (existing !== undefined) return existing;
    const promise = Promise.resolve()
      .then(factory)
      .finally(() => {
        this.inflight.delete(key);
      });
    this.inflight.set(key, promise);
    return promise;
  }
}
