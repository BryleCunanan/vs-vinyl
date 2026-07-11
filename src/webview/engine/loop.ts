export class Loop {
  private handle = 0;
  private last = 0;
  private running = false;

  constructor(private readonly onFrame: (dt: number) => void) {}

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.last = performance.now();
    const step = (now: number) => {
      if (!this.running) {
        return;
      }
      // clamp: a hidden/janky tab must not become a time warp
      const dt = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      this.onFrame(dt);
      this.handle = requestAnimationFrame(step);
    };
    this.handle = requestAnimationFrame(step);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.handle);
  }
}
