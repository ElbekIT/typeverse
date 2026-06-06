import { redirect } from "next/navigation"

export default function Page() {
  // The actual app is a static multi-page site served from /public.
  redirect("/register.html")
}
