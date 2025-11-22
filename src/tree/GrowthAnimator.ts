import { easeInOutCubic } from '@/utils/math';
import type { GrowthState } from '@/types';

/**
 * Manages the growth animation of the tree.
 */
export class GrowthAnimator {
  private state: GrowthState;
  private duration: number;
  private startTime: number | null = null;
  private isPlaying = false;
  private onProgressCallback: ((progress: number) => void) | null = null;
  private onCompleteCallback: (() => void) | null = null;

  constructor(duration = 5.0) {
    this.duration = duration;
    this.state = {
      progress: 0,
      phase: 'trunk',
      branchProgress: new Map(),
    };
  }

  /**
   * Start the growth animation.
   */
  start(): void {
    this.startTime = null; // Will be set on first update
    this.isPlaying = true;
    this.state.progress = 0;
    this.state.phase = 'trunk';
  }

  /**
   * Stop the animation.
   */
  stop(): void {
    this.isPlaying = false;
  }

  /**
   * Reset to beginning.
   */
  reset(): void {
    this.state.progress = 0;
    this.state.phase = 'trunk';
    this.startTime = null;
    this.isPlaying = false;
    this.state.branchProgress.clear();
  }

  /**
   * Skip to fully grown state.
   */
  skipToEnd(): void {
    this.state.progress = 1;
    this.state.phase = 'details';
    this.isPlaying = false;
    if (this.onProgressCallback) {
      this.onProgressCallback(1);
    }
    if (this.onCompleteCallback) {
      this.onCompleteCallback();
    }
  }

  /**
   * Update animation state.
   */
  update(currentTime: number): void {
    if (!this.isPlaying) return;

    if (this.startTime === null) {
      this.startTime = currentTime;
    }

    const elapsed = currentTime - this.startTime;
    const linearProgress = Math.min(elapsed / this.duration, 1);
    const easedProgress = easeInOutCubic(linearProgress);

    this.state.progress = easedProgress;

    // Update phase based on progress
    if (easedProgress < 0.2) {
      this.state.phase = 'trunk';
    } else if (easedProgress < 0.5) {
      this.state.phase = 'primary';
    } else if (easedProgress < 0.8) {
      this.state.phase = 'secondary';
    } else {
      this.state.phase = 'details';
    }

    // Call progress callback
    if (this.onProgressCallback) {
      this.onProgressCallback(easedProgress);
    }

    // Check for completion
    if (linearProgress >= 1) {
      this.isPlaying = false;
      if (this.onCompleteCallback) {
        this.onCompleteCallback();
      }
    }
  }

  /**
   * Get current progress (0-1).
   */
  getProgress(): number {
    return this.state.progress;
  }

  /**
   * Get current growth phase.
   */
  getPhase(): GrowthState['phase'] {
    return this.state.phase;
  }

  /**
   * Check if animation is playing.
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Set duration in seconds.
   */
  setDuration(duration: number): void {
    this.duration = duration;
  }

  /**
   * Set progress callback.
   */
  onProgress(callback: (progress: number) => void): void {
    this.onProgressCallback = callback;
  }

  /**
   * Set completion callback.
   */
  onComplete(callback: () => void): void {
    this.onCompleteCallback = callback;
  }

  /**
   * Set progress manually (for scrubbing).
   */
  setProgress(progress: number): void {
    this.state.progress = Math.max(0, Math.min(1, progress));
    this.isPlaying = false;

    if (this.onProgressCallback) {
      this.onProgressCallback(this.state.progress);
    }
  }
}
