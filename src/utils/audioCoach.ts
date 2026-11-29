export type MusicSourceMode = "workout_mix" | "spotify" | "apple_music" | "custom_file";

class AudioCoachEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private mediaEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private beatTimer: number | null = null;
  private beatStep = 0;

  private isPlaying = false;
  private isDucked = false;
  private targetVolume = 0.72;
  private mode: MusicSourceMode = "workout_mix";
  private customObjectUrl: string | null = null;
  private trackTitle = "128 BPM Strength Drive";
  private listeners = new Set<() => void>();

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      isDucked: this.isDucked,
      volume: this.targetVolume,
      mode: this.mode,
      trackTitle: this.trackTitle
    };
  }

  private ensureAudioContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.targetVolume;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private scheduleSynthStep() {
    if (!this.ctx || !this.musicGain || !this.isPlaying || this.mode === "custom_file") return;
    const now = this.ctx.currentTime;
    const step = this.beatStep % 8;
    this.beatStep += 1;

    // Kick on 0, 2, 4, 6
    if (step % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    // Crisp offbeat hi-hat / bass pulse on 1, 3, 5, 7
    if (step % 2 === 1) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(step === 3 ? 98 : 82, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }
  }

  private startSynthLoop() {
    this.stopSynthLoop();
    this.scheduleSynthStep();
    this.beatTimer = window.setInterval(() => this.scheduleSynthStep(), 234); // ~128 BPM 8th-notes
  }

  private stopSynthLoop() {
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }

  setMode(nextMode: MusicSourceMode) {
    this.mode = nextMode;
    if (nextMode === "spotify") {
      this.trackTitle = "Spotify Companion · Auto-Duck Active";
    } else if (nextMode === "apple_music") {
      this.trackTitle = "Apple Music Companion · Auto-Duck Active";
    } else if (nextMode === "workout_mix") {
      this.trackTitle = "128 BPM Strength Drive";
    }
    if (this.isPlaying) {
      this.stopPlayback();
      this.startPlayback();
    } else {
      this.emit();
    }
  }

  loadCustomAudio(file: File) {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
    this.mode = "custom_file";
    this.trackTitle = file.name.replace(/\.[^.]+$/, "").slice(0, 40);

    const ctx = this.ensureAudioContext();
    if (!this.mediaEl) {
      this.mediaEl = new Audio();
      this.mediaEl.loop = true;
      this.mediaEl.crossOrigin = "anonymous";
      if (ctx && this.musicGain) {
        this.mediaSource = ctx.createMediaElementSource(this.mediaEl);
        this.mediaSource.connect(this.musicGain);
      }
    }
    this.mediaEl.src = this.customObjectUrl;
    this.startPlayback();
  }

  setVolume(vol: number) {
    this.targetVolume = Math.max(0.05, Math.min(1, vol));
    if (this.ctx && this.musicGain && !this.isDucked) {
      this.musicGain.gain.setTargetAtTime(this.targetVolume, this.ctx.currentTime, 0.08);
    }
    this.emit();
  }

  startPlayback() {
    this.ensureAudioContext();
    this.isPlaying = true;
    if (this.mode === "custom_file" && this.mediaEl) {
      this.stopSynthLoop();
      void this.mediaEl.play().catch(() => {});
    } else {
      if (this.mediaEl) this.mediaEl.pause();
      this.startSynthLoop();
    }
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.trackTitle,
          artist: "SetLog Audio Coach",
          album: "Training Session"
        });
      } catch {
        // Ignore unsupported mediaSession metadata
      }
    }
    this.emit();
  }

  stopPlayback() {
    this.isPlaying = false;
    this.stopSynthLoop();
    if (this.mediaEl) {
      this.mediaEl.pause();
    }
    this.emit();
  }

  togglePlayback() {
    if (this.isPlaying) {
      this.stopPlayback();
    } else {
      this.startPlayback();
    }
  }

  private duckMusic(duck: boolean) {
    this.isDucked = duck;
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      const target = duck ? Math.max(0.06, this.targetVolume * 0.2) : this.targetVolume;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(target, now, duck ? 0.06 : 0.18);
    }
    this.emit();
  }

  speakCoach(text: string, options?: { duckMusic?: boolean }) {
    const shouldDuck = options?.duckMusic ?? true;
    if (shouldDuck) {
      this.duckMusic(true);
    }

    const synth =
      typeof window !== "undefined"
        ? (window as unknown as { speechSynthesis?: SpeechSynthesis }).speechSynthesis
        : undefined;

    if (!synth) {
      globalThis.setTimeout(() => this.duckMusic(false), 1600);
      return;
    }

    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.04;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      let settled = false;
      const restore = () => {
        if (settled) return;
        settled = true;
        this.duckMusic(false);
      };
      utterance.onend = restore;
      utterance.onerror = restore;
      globalThis.setTimeout(restore, 6000);
      synth.speak(utterance);
    } catch {
      this.duckMusic(false);
    }
  }
}

export const audioCoach = new AudioCoachEngine();
