<script>
  import { onMount } from "svelte";
  import { STORAGE_KEY } from "$lib/i18n";

  /**
   * `/` has no language of its own: it sends the reader to /cz/ or /en/ — the one they
   * used last, else the browser's (Czech for cs/sk, English otherwise). Without
   * JavaScript (or before it runs) both are offered as plain links.
   */
  onMount(() => {
    let lang = null;
    try {
      lang = localStorage.getItem(STORAGE_KEY);
    } catch {
      // blocked storage: decide by the browser language
    }
    if (lang !== "cz" && lang !== "en") {
      const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
      lang = preferred.some((tag) => /^(cs|sk)\b/i.test(tag ?? "")) ? "cz" : "en";
    }
    location.replace(`/${lang}/${location.hash}`);
  });
</script>

<svelte:head>
  <title>H808E</title>
  <link rel="alternate" hreflang="cs" href="/cz/" />
  <link rel="alternate" hreflang="en" href="/en/" />
</svelte:head>

<main class="chooser">
  <a href="/cz/" lang="cs">Hvězdná encyklopedie <span>Česky</span></a>
  <a href="/en/" lang="en">Star Encyclopedia <span>English</span></a>
</main>

<style>
  .chooser {
    display: grid;
    place-content: center;
    gap: 1rem;
    min-height: calc(100dvh - var(--header-height));
    padding: 1rem;
  }

  a {
    display: grid;
    gap: 0.2rem;
    min-width: min(20rem, 100%);
    padding: 1rem 1.25rem;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    font-size: var(--font-size-3);
    font-weight: 700;
    text-decoration: none;
  }

  a:hover,
  a:focus-visible {
    border-color: var(--ui-action);
  }

  span {
    font-size: var(--font-size-1);
    font-weight: 400;
    opacity: 0.7;
  }
</style>
