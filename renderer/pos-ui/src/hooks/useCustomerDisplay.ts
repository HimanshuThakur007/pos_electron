import { useState, useEffect, useCallback } from "react";

export function useCustomerDisplay(autoOpen: boolean = false) {
  const [customerWindow, setCustomerWindow] = useState<Window | null>(null);

  const closeCustomerDisplay = useCallback(() => {
    sessionStorage.setItem("customer_display_cancelled", "true");
    if (customerWindow && !customerWindow.closed) {
      customerWindow.close();
    }
    setCustomerWindow(null);
  }, [customerWindow]);

  const openCustomerDisplay = useCallback(() => {
    sessionStorage.removeItem("customer_display_cancelled");
    if (customerWindow && !customerWindow.closed) {
      customerWindow.focus();
      return;
    }
    const width = 1024;
    const height = 768;
    const left = window.screen.width;
    const top = 0;

    const win = window.open(
      "",
      "CustomerDisplay",
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`,
    );

    if (win) {
      // Copy all style & link elements directly from main document head to customer window
      const headNodes = document.head.querySelectorAll(
        "style, link[rel='stylesheet']",
      );
      headNodes.forEach((node) => {
        try {
          win.document.head.appendChild(node.cloneNode(true));
        } catch (e) {
          console.warn("Could not copy stylesheet node to customer window", e);
        }
      });

      win.document.title = "Customer Display - Market99";
      win.document.body.style.margin = "0";
      win.document.body.style.padding = "0";
      win.document.body.style.backgroundColor = "#020617";
      win.document.body.style.overflow = "hidden";

      setCustomerWindow(win);
      win.onbeforeunload = () => {
        setCustomerWindow(null);
      };
    }
  }, [customerWindow]);

  const toggleCustomerDisplay = useCallback(() => {
    if (customerWindow && !customerWindow.closed) {
      closeCustomerDisplay();
    } else {
      openCustomerDisplay();
    }
  }, [customerWindow, closeCustomerDisplay, openCustomerDisplay]);

  // Auto-open on mount unless user explicitly cancelled it in this session
  useEffect(() => {
    const isCancelled =
      sessionStorage.getItem("customer_display_cancelled") === "true";
    if (autoOpen && !isCancelled) {
      const timer = setTimeout(() => {
        openCustomerDisplay();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoOpen, openCustomerDisplay]);

  useEffect(() => {
    return () => {
      if (customerWindow) {
        customerWindow.close();
      }
    };
  }, [customerWindow]);

  return {
    customerWindow,
    openCustomerDisplay,
    closeCustomerDisplay,
    toggleCustomerDisplay,
  };
}
