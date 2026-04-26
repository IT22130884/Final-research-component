import { useEffect, useState } from "react";
import { getHealth } from "../services/api";

/**
 * Poll backend health status for UI connectivity indicators.
 * @param {number} pollMs Poll interval in milliseconds.
 * @returns {"checking" | "connected" | "disconnected"}
 */
export default function useBackendHealth(pollMs = 15000) {
  const [healthStatus, setHealthStatus] = useState("checking");

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      try {
        await getHealth();
        if (mounted) {
          setHealthStatus("connected");
        }
      } catch {
        if (mounted) {
          setHealthStatus("disconnected");
        }
      }
    };

    checkHealth();
    const timer = window.setInterval(checkHealth, pollMs);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [pollMs]);

  return healthStatus;
}
