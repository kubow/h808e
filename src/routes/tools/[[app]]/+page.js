import { redirect } from "@sveltejs/kit";
import { toolHref } from "$lib/tools";

// The tools moved into their 72x topics (/724/planets/); old addresses keep working.
export const prerender = true;

export function load({ params }) {
  throw redirect(308, params.app ? toolHref(params.app) : "/720/");
}
