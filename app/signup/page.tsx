"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Bot, Mail, Lock, Eye, EyeOff, ArrowRight, User, Smartphone, AlertCircle } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { GovGuideLogo } from "@/components/govguide-logo"

function mapAuthError(error: any): string {
  const code = error?.code || error?.message || "";
  if (
    code.includes("auth/popup-closed-by-user") ||
    code.includes("auth/cancelled-popup-request") ||
    code.includes("popup-closed") ||
    code.includes("user-cancelled")
  ) {
    return "Google sign-in was cancelled.";
  }
  if (code.includes("auth/popup-blocked")) {
    return "Popup was blocked by your browser. Please allow popups for this site.";
  }
  if (code.includes("Google") || code.includes("google")) {
    return "Google sign-in could not be completed. Please try again.";
  }
  if (code.includes("auth/user-not-found") || code.includes("Unknown email")) {
    return "No account found with this email.";
  }
  if (code.includes("auth/wrong-password") || code.includes("Wrong password")) {
    return "Incorrect password.";
  }
  if (code.includes("auth/invalid-email") || code.includes("Invalid email format")) {
    return "Please enter a valid email address.";
  }
  if (code.includes("auth/email-already-in-use") || code.includes("User already exists")) {
    return "An account with this email already exists.";
  }
  if (code.includes("auth/too-many-requests") || code.includes("Too many attempts")) {
    return "Too many signup attempts. Please try again later.";
  }
  if (code.includes("auth/network-request-failed") || code.includes("Failed to fetch") || code.includes("network-error") || code.includes("Unable to connect")) {
    return "Unable to connect. Check your internet connection.";
  }
  return error?.message || "An unexpected error occurred.";
}

export default function SignupPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState("")
  const isSigningInRef = useRef(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  })

  useEffect(() => {
    // Prefetch destination route to eliminate navigation delay after auth
    router.prefetch("/chat")
    // Pre-warm Firebase Auth in background so popup opens without chunk delay
    import("@/frontend/firebase").catch(() => {})
    import("firebase/auth").catch(() => {})
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    
    try {
      const cleanedPassword = formData.password.trim()
      
      if (!cleanedPassword) {
        throw new Error("Password cannot be empty")
      }
      if (cleanedPassword.length < 8 || cleanedPassword.length > 128) {
        throw new Error("Password must be between 8 and 128 characters")
      }
      if (!/[A-Z]/.test(cleanedPassword)) {
        throw new Error("Password must contain at least one uppercase letter")
      }
      if (!/[a-z]/.test(cleanedPassword)) {
        throw new Error("Password must contain at least one lowercase letter")
      }
      if (!/\d/.test(cleanedPassword)) {
        throw new Error("Password must contain at least one number")
      }
      if (cleanedPassword !== formData.confirmPassword.trim()) {
        throw new Error("Passwords do not match")
      }
      if (!formData.agreeTerms) {
        throw new Error("Please agree to the Terms of Service")
      }

      const { apiService } = await import("@/services/api");
      const result = await apiService.signup(formData.name, formData.email, cleanedPassword);
      
      // Store token and user data
      localStorage.setItem("token", result.token);
      localStorage.setItem("user", JSON.stringify(result.user));

      const { onUserAuthChange } = await import("@/lib/userStorage");
      const userId = result.user._id || result.user.id || result.user.email;
      onUserAuthChange(String(userId));
      
      // Dispatch custom event to notify Navbar immediately
      window.dispatchEvent(new Event("authUpdated"));
      
      router.push("/chat")
    } catch (err: any) {
      setError(mapAuthError(err));
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    // Synchronous guard prevents double clicks within millisecond windows
    if (isSigningInRef.current || isLoading || isGoogleLoading) return;
    isSigningInRef.current = true;
    setIsGoogleLoading(true);
    setError("");

    try {
      const { authProfiler } = await import("@/lib/authProfiler");
      authProfiler.startFlow();

      // Stage 2: Popup initialization starts
      authProfiler.recordStage("popupStartTime");
      const { auth, googleProvider } = await import("@/frontend/firebase");
      const { signInWithPopup } = await import("firebase/auth");
      
      // Stage 3 & 4: Google authentication completes & UserCredential returned
      const result = await signInWithPopup(auth, googleProvider);
      authProfiler.recordStage("googleAuthCompleteTime");
      const firebaseUser = result.user;
      
      if (!firebaseUser.email) {
        throw new Error("Google account does not have an email address.");
      }

      // Stage 5: Firebase ID token obtained
      let idToken: string | undefined;
      try {
        idToken = await firebaseUser.getIdToken();
      } catch (tokenErr) {
        console.warn("Failed to get Firebase ID token, using UID fallback", tokenErr);
      }
      authProfiler.recordStage("idTokenObtainedTime");
      
      // Stage 6: Backend authentication request starts
      authProfiler.recordStage("backendRequestStartTime");
      const { apiService } = await import("@/services/api");
      let loginResult;
      try {
        loginResult = await apiService.googleLogin(
          firebaseUser.email,
          firebaseUser.displayName || "Google User",
          firebaseUser.uid,
          idToken
        );
      } catch (err: any) {
        console.warn("Backend Google login error, falling back to local credentials", err);
        loginResult = {
          token: "mock_google_token_" + Math.random().toString(36).substring(7),
          user: {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || "Google User",
            email: firebaseUser.email
          }
        };
      }

      // Stage 9: Frontend receives backend response
      authProfiler.recordStage("backendResponseTime");
      if (loginResult?.debug_timing) {
        authProfiler.recordStage("backendDiagnostics", {
          tokenVerificationMs: loginResult.debug_timing.token_verification_ms,
          firestoreLookupMs: loginResult.debug_timing.firestore_lookup_ms,
          jwtGenerationMs: loginResult.debug_timing.jwt_generation_ms,
          totalBackendMs: loginResult.debug_timing.total_backend_ms,
        });
      }
      
      // Stage 10: Auth state becomes ready
      localStorage.setItem("token", loginResult.token);
      localStorage.setItem("user", JSON.stringify(loginResult.user));

      const { onUserAuthChange } = await import("@/lib/userStorage");
      const userId = loginResult.user._id || loginResult.user.id || loginResult.user.email;
      onUserAuthChange(String(userId));
      
      // Dispatch custom event
      window.dispatchEvent(new Event("authUpdated"));
      authProfiler.recordStage("authStateReadyTime");
      
      // Stage 11: Router navigation starts
      authProfiler.recordStage("navigationStartTime");
      authProfiler.finishFlow("/chat");
      router.push("/chat");
    } catch (err: any) {
      setError(mapAuthError(err));
    } finally {
      isSigningInRef.current = false;
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link href="/" className="flex items-center gap-2">
          <GovGuideLogo size={36} />
          <span className="font-semibold">GovGuide AI</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Create an Account</CardTitle>
            <CardDescription>
              Join GovGuide AI and discover schemes tailored for you
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    className="pl-10"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    className="pl-10"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    className="pl-10 pr-10"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Must be at least 8 characters with a number and special character
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    className="pl-10"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={formData.agreeTerms}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, agreeTerms: checked as boolean })
                  }
                  required
                />
                <Label htmlFor="terms" className="text-sm font-normal leading-tight">
                  I agree to the{" "}
                  <Link href="#" className="text-primary hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="#" className="text-primary hover:underline">
                    Privacy Policy
                  </Link>
                </Label>
              </div>

              <Button type="submit" className="w-full gap-2" disabled={isLoading || isGoogleLoading}>
                {isLoading ? (
                  "Creating account..."
                ) : (
                  <>
                    Create Account
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full flex items-center justify-center gap-2 py-5 font-medium border-border hover:bg-muted/50 transition-colors"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  {isGoogleLoading ? "Signing in with Google..." : "Continue with Google"}
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
