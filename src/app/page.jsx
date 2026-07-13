import { redirect } from "next/navigation";
import { getCurrentUserFromBackend } from "@/lib/backendClient";

export default async function RootPage() {
  const user = await getCurrentUserFromBackend();
  redirect(user ? "/dashboard" : "/login");
}
