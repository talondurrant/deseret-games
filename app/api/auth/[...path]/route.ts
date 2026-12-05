import { auth } from "@/lib/auth/server";

/** Proxies the auth client's requests to Neon Auth and manages the session cookies. */
export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
