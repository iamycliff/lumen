import { redirect } from "next/navigation";

/** Goals live on the Journey map now — keep this route as a friendly redirect. */
export default function GoalsRedirectPage() {
  redirect("/journey");
}
