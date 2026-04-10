import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef } from 'react';

const THRESHOLD = 1.8;   // g-force delta to classify as a shake
const COOLDOWN_MS = 1500; // ignore subsequent shakes within this window

/**
 * Fires `onShake` when the device is shaken.
 * Uses the accelerometer at 100ms intervals; compares magnitude against a
 * threshold and enforces a cooldown to avoid multiple triggers per gesture.
 */
export function useShakeDetector(onShake) {
  const lastShakeRef = useRef(0);
  const lastRef = useRef({ x: 0, y: 0, z: 0 });

  useEffect(() => {
    Accelerometer.setUpdateInterval(100);

    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const prev = lastRef.current;
      const delta = Math.sqrt(
        Math.pow(x - prev.x, 2) +
        Math.pow(y - prev.y, 2) +
        Math.pow(z - prev.z, 2)
      );
      lastRef.current = { x, y, z };

      const now = Date.now();
      if (delta > THRESHOLD && now - lastShakeRef.current > COOLDOWN_MS) {
        lastShakeRef.current = now;
        onShake();
      }
    });

    return () => sub.remove();
  }, [onShake]);
}
