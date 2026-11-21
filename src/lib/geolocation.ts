export interface GpsReading {
  latitude: number;
  longitude: number;
  accuracyM: number;
}

export type GeoErrorCode = "denied" | "unavailable" | "timeout" | "unsupported";

export class GeoError extends Error {
  constructor(public code: GeoErrorCode) {
    super(code);
  }
}

/** One fresh, high-accuracy reading. Call only from an event handler (browser only). */
export function readGps(timeoutMs = 20_000): Promise<GpsReading> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new GeoError("unsupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
        }),
      (err) =>
        reject(
          new GeoError(
            err.code === err.PERMISSION_DENIED
              ? "denied"
              : err.code === err.TIMEOUT
                ? "timeout"
                : "unavailable",
          ),
        ),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

export function geoMessage(
  code: GeoErrorCode,
  t: { geoDenied: string; geoUnavailable: string; geoTimeout: string; geoUnsupported: string },
): string {
  return {
    denied: t.geoDenied,
    unavailable: t.geoUnavailable,
    timeout: t.geoTimeout,
    unsupported: t.geoUnsupported,
  }[code];
}
