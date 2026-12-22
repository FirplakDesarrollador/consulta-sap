"use server";

import { signIn, signOut } from "@/auth";
import { safeCallbackPath } from "@/lib/firplakIdentity";

export async function loginWithMicrosoft(formData: FormData) {
  const callbackUrl = safeCallbackPath(String(formData.get("callbackUrl") ?? "/"));
  await signIn("microsoft", { redirectTo: callbackUrl });
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
