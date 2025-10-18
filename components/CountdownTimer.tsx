import {useEffect, useState} from "react";
import {formatTimeUntil} from "@/services/utils";

export function CountdownTimer({ aos, los }: { aos: string; los: string }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    formatTimeUntil(aos, los)
  );
}
