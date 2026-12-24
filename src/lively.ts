/** Bindings for the callbacks Lively Wallpaper invokes on `window`. */

export interface SystemInformation {
  CurrentCpu: number;
  CurrentGpu3D: number;
  /** Free memory, MB */
  CurrentRamAvail: number;
  /** Installed memory, MB */
  TotalRam: number;
}

/** Lively sends no playback position or duration. */
export interface Track {
  Title: string | null;
  Artist: string | null;
}

export type PropertyValue = string | number | boolean;

export interface Handlers {
  system(info: SystemInformation): void;
  track(track: Track | null): void;
  property(name: string, value: PropertyValue): void;
  paused(paused: boolean): void;
}

declare global {
  interface Window {
    livelySystemInformation(data: string): void;
    livelyCurrentTrack(data: string): void;
    livelyPropertyListener(name: string, val: PropertyValue): void;
    livelyWallpaperPlaybackChanged(data: string): void;
    chrome?: { webview?: unknown };
  }
}

function parse<T>(data: string): T | null {
  try {
    return JSON.parse(data) as T | null;
  } catch {
    return null;
  }
}

export function bindLively(on: Handlers): void {
  window.livelySystemInformation = (data) => {
    const info = parse<SystemInformation>(data);
    if (info) on.system(info);
  };
  window.livelyCurrentTrack = (data) => on.track(parse<Track>(data));
  window.livelyPropertyListener = (name, val) => on.property(name, val);
  window.livelyWallpaperPlaybackChanged = (data) => {
    const state = parse<{ IsPaused: boolean }>(data);
    if (state) on.paused(state.IsPaused);
  };
}

/** True inside any WebView2 host, before Lively has called anything. */
export const inWebView2 = (): boolean => Boolean(window.chrome?.webview);
