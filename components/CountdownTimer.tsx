import { formatTimeUntil } from "@/services/utils";
import { useEffect, useState } from "react";


// In your CountdownTimer component
interface CountdownTimerProps {
  aos: string;
  los: string;
  currentTime?: Date; // Optional synchronized time
}

export const CountdownTimer = ({ aos, los, currentTime: externalTime }: CountdownTimerProps) => {
  const [internalTime, setInternalTime] = useState(new Date());

  // Use external time if provided, otherwise use internal timer
  const currentTime = externalTime || internalTime;

  useEffect(() => {
    // Only set up internal timer if no external time is provided
    if (externalTime) return;

    const interval = setInterval(() => {
      setInternalTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, [externalTime]);

  return (
      formatTimeUntil(aos, los)
  )
};

