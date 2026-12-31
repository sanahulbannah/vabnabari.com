import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";
const baseURL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  apiUrl.replace(/\/api\/?$/, "");

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include",
  },
});