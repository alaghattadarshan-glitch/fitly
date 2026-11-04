import React from "react";
import { ClerkProvider } from "@clerk/nextjs";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const clerkPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const isClerkEnabled = Boolean(
    clerkPubKey &&
    !clerkPubKey.includes("placeholder") &&
    !clerkPubKey.includes("your-") &&
    (clerkPubKey.startsWith("pk_live_") || clerkPubKey.startsWith("pk_test_"))
  );

  if (isClerkEnabled && clerkPubKey) {
    return <ClerkProvider publishableKey={clerkPubKey}>{children}</ClerkProvider>;
  }

  return <>{children}</>;
}

