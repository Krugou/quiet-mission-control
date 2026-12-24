import type { SystemInformation, Track } from './lively';

const TOTAL_RAM = 32768;

/** Mostly idle load, with a six second spike every 24 seconds. */
export function demoSystem(seconds: number): SystemInformation {
  const drift = (rate: number, phase: number) => 0.5 + 0.5 * Math.sin(seconds * rate + phase);
  const phase = seconds % 24;
  const spike = phase > 8 && phase < 14 ? 1 : 0;
  const ram = 0.41 + 0.05 * drift(0.07, 1) + 0.09 * spike;
  return {
    CurrentCpu: 5 + 8 * drift(0.5, 0) + spike * (58 + 14 * drift(2.1, 2)),
    CurrentGpu3D: 3 + 6 * drift(0.37, 4) + spike * (74 + 12 * drift(1.7, 1)),
    CurrentRamAvail: TOTAL_RAM * (1 - ram),
    TotalRam: TOTAL_RAM,
  };
}

export const demoTrack: Track = { Title: 'Sample track', Artist: 'Demo artist' };
