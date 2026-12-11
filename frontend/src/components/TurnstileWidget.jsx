import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT_ID = "cloudflare-turnstile-script";

export default function TurnstileWidget({
  onTokenChange,
  onError,
  resetKey = 0,
  size = "flexible",
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  // Keep the latest callbacks without re-rendering the widget.
  const callbacksRef = useRef({ onTokenChange, onError });
  useEffect(() => {
    callbacksRef.current = { onTokenChange, onError };
  }, [onTokenChange, onError]);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;

    function renderWidget() {
      if (
        cancelled ||
        !container ||
        !window.turnstile ||
        widgetIdRef.current !== null
      ) {
        return;
      }

      if (!SITE_KEY) {
        callbacksRef.current.onError?.(
          "Turnstile site key is missing. Check VITE_TURNSTILE_SITE_KEY.",
        );
        return;
      }

      // Clear any leftover Turnstile DOM nodes before rendering a fresh widget.
      container.innerHTML = "";

      widgetIdRef.current = window.turnstile.render(container, {
        sitekey: SITE_KEY,
        theme: "light",
        size,

        callback: (token) => {
          callbacksRef.current.onTokenChange?.(token || "");
          callbacksRef.current.onError?.("");
        },

        "expired-callback": () => {
          callbacksRef.current.onTokenChange?.("");
          callbacksRef.current.onError?.(
            "Your security verification expired. Please verify again.",
          );
        },

        "timeout-callback": () => {
          callbacksRef.current.onTokenChange?.("");
          callbacksRef.current.onError?.(
            "Security verification timed out. Please try again.",
          );
        },

        "error-callback": () => {
          callbacksRef.current.onTokenChange?.("");
          callbacksRef.current.onError?.(
            "Unable to load security verification. Please try again.",
          );
          return true;
        },
      });
    }

    let script = document.getElementById(SCRIPT_ID);

    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
    }

    function handleScriptError() {
      callbacksRef.current.onError?.(
        "Security verification could not be loaded. Please refresh and try again.",
      );
    }

    script.addEventListener("load", renderWidget);
    script.addEventListener("error", handleScriptError);

    // The script may already be loaded from an earlier render.
    if (window.turnstile) {
      renderWidget();
    } else if (!script.parentNode) {
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      script.removeEventListener("load", renderWidget);
      script.removeEventListener("error", handleScriptError);

      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore removal errors if the iframe was already torn down.
        }
        widgetIdRef.current = null;
      }

      if (container) {
        container.innerHTML = "";
      }
    };
  }, [size]);

  useEffect(() => {
    if (resetKey > 0 && widgetIdRef.current !== null && window.turnstile) {
      callbacksRef.current.onTokenChange?.("");
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey]);

  return (
    <div className={size === "flexible" ? "w-full" : "inline-block max-w-full"}>
      <div
        ref={containerRef}
        className={size === "flexible" ? "w-full" : "inline-block max-w-full"}
      />
    </div>
  );
}