import { useEffect, useState } from "react";

export default function App() {
  const [status, setStatus] = useState<string>("Checking server...");

  useEffect(() => {
    let active = true;

    const fetchStatus = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/health`);
        if (!active) return;

        setStatus(
          res.ok ? "Healthy" : `Degraded (HTTP ${res.status})`
        );
      } catch {
        if (!active) return;
        setStatus("Offline");
      }
    };

    console.log(import.meta.env.VITE_API_URL);

    void fetchStatus();

    return () => {
      active = false;
    };
  }, []);

  return <>API status: {status}</>;
}
