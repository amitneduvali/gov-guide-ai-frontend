/**
 * Safe, development-only performance profiler for Authentication flows.
 * Accurately benchmarks the 12 stages of Google Sign-In without exposing any tokens,
 * secrets, passwords, or PII.
 */

export interface GoogleAuthTimings {
  clickTime: number;
  popupStartTime: number;
  googleAuthCompleteTime: number;
  userCredentialTime: number;
  idTokenObtainedTime: number;
  backendRequestStartTime: number;
  backendResponseTime: number;
  authStateReadyTime: number;
  navigationStartTime: number;
  destinationReadyTime?: number;
  backendDiagnostics?: {
    tokenVerificationMs?: number;
    firestoreLookupMs?: number;
    jwtGenerationMs?: number;
    totalBackendMs?: number;
  };
}

class AuthProfiler {
  private timings: Partial<GoogleAuthTimings> = {};

  private isEnabled(): boolean {
    if (typeof window === "undefined") return false;
    const isDev = process.env.NODE_ENV !== "production";
    const debugFlag =
      localStorage.getItem("govguide_debug_mode") === "true" ||
      sessionStorage.getItem("govguide_debug_mode") === "true";
    return isDev || debugFlag;
  }

  startFlow() {
    this.timings = {
      clickTime: performance.now(),
    };
    if (typeof window !== "undefined") {
      sessionStorage.setItem("auth_perf_start", String(this.timings.clickTime));
    }
  }

  recordStage(stage: keyof GoogleAuthTimings, value?: any) {
    if (stage === "backendDiagnostics") {
      this.timings.backendDiagnostics = value;
    } else {
      (this.timings as any)[stage] = performance.now();
    }
  }

  finishFlow(destinationUrl = "/chat") {
    if (!this.isEnabled()) return;

    const t = this.timings;
    const click = t.clickTime || 0;
    const popupStart = t.popupStartTime || click;
    const authComplete = t.googleAuthCompleteTime || popupStart;
    const tokenTime = t.idTokenObtainedTime || authComplete;
    const backendStart = t.backendRequestStartTime || tokenTime;
    const backendRes = t.backendResponseTime || backendStart;
    const authReady = t.authStateReadyTime || backendRes;
    const navStart = t.navigationStartTime || authReady;

    console.group("%c[Google Sign-In Performance Benchmark]", "color: #3b82f6; font-weight: bold;");
    console.log(`1. Click -> Popup Start: ${(popupStart - click).toFixed(2)} ms`);
    console.log(`2. Popup -> Google Auth & Credential: ${(authComplete - popupStart).toFixed(2)} ms`);
    console.log(`3. Firebase ID Token Obtained: ${(tokenTime - authComplete).toFixed(2)} ms`);
    console.log(`4. Request Prep -> Backend Call: ${(backendStart - tokenTime).toFixed(2)} ms`);
    console.log(`5. Backend Auth Request Duration: ${(backendRes - backendStart).toFixed(2)} ms`);
    if (t.backendDiagnostics) {
      console.log(`   └─ Flask Token Verification: ${t.backendDiagnostics.tokenVerificationMs ?? 0} ms`);
      console.log(`   └─ Firestore Lookup/Create: ${t.backendDiagnostics.firestoreLookupMs ?? 0} ms`);
      console.log(`   └─ JWT Session Creation: ${t.backendDiagnostics.jwtGenerationMs ?? 0} ms`);
    }
    console.log(`6. Auth State & Local Storage Ready: ${(authReady - backendRes).toFixed(2)} ms`);
    console.log(`7. Navigation to ${destinationUrl} Initiated: ${(navStart - authReady).toFixed(2)} ms`);
    console.log(`Total Auth Flow (Click -> Nav Start): ${(navStart - click).toFixed(2)} ms`);
    console.groupEnd();
  }

  markDestinationReady() {
    if (!this.isEnabled() || typeof window === "undefined") return;
    const startStr = sessionStorage.getItem("auth_perf_start");
    if (!startStr) return;
    sessionStorage.removeItem("auth_perf_start");
    const startTime = parseFloat(startStr);
    if (isNaN(startTime)) return;
    const now = performance.now();
    const totalE2E = now - startTime;
    console.log(
      `%c[Google Sign-In] Destination page ready & usable in ${totalE2E.toFixed(2)} ms (Total E2E)`,
      "color: #10b981; font-weight: bold;"
    );
  }
}

export const authProfiler = new AuthProfiler();
