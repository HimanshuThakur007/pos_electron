import { useState, useEffect } from "react";

export function useAutoUpdateNotifier() {
  const [updateReady, setUpdateReady] = useState<boolean>(() => {
    if (import.meta.env.DEV) {
      return (
        localStorage.getItem("preview_update_banner") === "true" ||
        window.location.search.includes("previewUpdate")
      );
    }
    return false;
  });
  const [updateVersion, setUpdateVersion] = useState<string>(() => {
    if (import.meta.env.DEV) {
      return localStorage.getItem("preview_update_version") || "1.0.47";
    }
    return "";
  });

  useEffect(() => {
    // Dev Mode Helpers for easy preview
    if (import.meta.env.DEV) {
      (window as any).__SIMULATE_UPDATE = (ver = "1.0.47") => {
        setUpdateReady(true);
        setUpdateVersion(ver);
        localStorage.setItem("preview_update_banner", "true");
        localStorage.setItem("preview_update_version", ver);
        console.log(`✨ [Dev Simulation] Update banner activated (v${ver})`);
      };

      (window as any).__HIDE_UPDATE_SIMULATION = () => {
        setUpdateReady(false);
        localStorage.removeItem("preview_update_banner");
        localStorage.removeItem("preview_update_version");
        console.log("🙈 [Dev Simulation] Update banner hidden");
      };
    }

    if ((window as any).posApi?.onUpdateStatus) {
      const cleanup = (window as any).posApi.onUpdateStatus((payload: any) => {
        if (!payload) return;
        if (payload.event === "update-downloaded") {
          setUpdateReady(true);
          if (payload.version) {
            setUpdateVersion(payload.version);
          }
        }
      });
      return cleanup;
    }
  }, []);

  const installUpdate = () => {
    if (import.meta.env.DEV && !(window as any).posApi?.installUpdate) {
      alert("Simulated Restart & Install Update triggered in Dev Mode!");
      return;
    }
    if ((window as any).posApi?.installUpdate) {
      (window as any).posApi.installUpdate();
    }
  };

  return { updateReady, updateVersion, installUpdate };
}
