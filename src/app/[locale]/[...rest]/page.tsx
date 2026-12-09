import { notFound } from "next/navigation";

// Any unknown path renders the localized 404 page (the legacy site fell back to the home page).
export function generateStaticParams() {
  return [{ rest: ["__not_found__"] }];
}

// Always 404s, so there is no shell to validate for instant navigation.
export const instant = false;

export default function CatchAll() {
  notFound();
}
