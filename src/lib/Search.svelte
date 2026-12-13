<script>
  import { link } from "$lib/i18n";
  import { onMount } from "svelte";
  import enc from "$lib/store/enc.json";
  import { buildCategoryHref } from "$lib/h808";
  import { headerSearchQuery } from "$lib/stores";

  const MAX_RESULTS = 8;
  let root;
  let isOpen = $state(false);

  function normalize(value = "") {
    return value
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function buildSearchText(entry) {
    return normalize(
      [
        entry.code,
        entry.area_cz,
        entry.area_en,
        entry.kw_cz,
        entry.kw_en,
        entry.folder,
        entry.query,
        entry.header,
      ]
        .filter(Boolean)
        .join(" ")
    );
  }

  let query = $derived($headerSearchQuery?.trim() ?? "");
  let normalizedQuery = $derived(normalize(query));
  let results = $derived(normalizedQuery
    ? enc
        .filter((entry) => buildSearchText(entry).includes(normalizedQuery))
        .slice(0, MAX_RESULTS)
        .map((entry) => ({
          code: entry.code,
          title: entry.area_cz,
          summary: entry.header || entry.kw_cz || entry.area_en || "",
          href: buildCategoryHref(entry.code),
        }))
    : []);
  let showResults = $derived(isOpen && normalizedQuery && results.length > 0);

  function handleFocus() {
    isOpen = true;
  }

  function handleSelect() {
    isOpen = false;
    headerSearchQuery.set("");
  }

  function handleKeydown(event) {
    if (event.key === "Escape") {
      isOpen = false;
    }
  }

  onMount(() => {
    function handlePointerDown(event) {
      if (!root?.contains(event.target)) {
        isOpen = false;
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  });
</script>

<div class="search-stack" bind:this={root}>
  <div class="search-shell">
    <input
      bind:value={$headerSearchQuery}
      class="search-input"
      type="search"
      placeholder="Search H808E"
      autocomplete="off"
      spellcheck="false"
      aria-label="Search H808E taxonomy and current list"
      onfocus={handleFocus}
      oninput={handleFocus}
      onkeydown={handleKeydown}
    />

    {#if showResults}
      <div class="search-results">
        {#each results as result}
          <a class="search-result" href={$link(result.href)} onclick={handleSelect}>
            <span class="result-code">{result.code}</span>
            <span class="result-copy">
              <strong>{result.title}</strong>
              {#if result.summary}
                <small>{result.summary}</small>
              {/if}
            </span>
          </a>
        {/each}
      </div>
    {/if}
  </div>

</div>

<style>
  .search-stack {
    position: relative;
    display: block;
    width: min(100%, 22rem);
    background: transparent;
  }

  .search-shell {
    position: relative;
    width: 100%;
    background: transparent;
  }

  .search-input {
    display: block;
    width: 100%;
    border-radius: var(--radius);
    border: 1px solid color-mix(in srgb, var(--menu-foreground) 38%, transparent);
    padding: 0.7rem 1rem;
    font-size: var(--font-size-2);
    font-family: var(--font-sans);
    color: var(--menu-foreground);
    background: color-mix(in srgb, var(--menu-background) 72%, black);
    box-shadow: 0 8px 18px rgba(3, 8, 18, 0.16);
    box-sizing: border-box;
    appearance: none;
    -webkit-appearance: none;
    outline: none;
  }

  .search-input:focus,
  .search-input:focus-visible {
    border-color: color-mix(in srgb, var(--menu-foreground) 58%, transparent);
    background: color-mix(in srgb, var(--menu-background) 82%, black);
    box-shadow: 0 8px 18px rgba(3, 8, 18, 0.2);
  }

  .search-input::placeholder {
    color: color-mix(in srgb, var(--menu-foreground) 68%, transparent);
  }

  .search-input::-webkit-search-decoration,
  .search-input::-webkit-search-cancel-button,
  .search-input::-webkit-search-results-button,
  .search-input::-webkit-search-results-decoration {
    -webkit-appearance: none;
    appearance: none;
    display: none;
  }

  .search-input::-ms-clear,
  .search-input::-ms-reveal {
    display: none;
    width: 0;
    height: 0;
  }

  .search-results {
    position: absolute;
    top: calc(100% + 0.45rem);
    left: 0;
    right: 0;
    z-index: 12;
    display: grid;
    gap: 0.35rem;
    padding: 0.5rem;
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow:
      0 18px 36px rgba(15, 23, 42, 0.2),
      inset 0 0 0 1px var(--border-subtle);
  }

  .search-result {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.8rem;
    align-items: start;
    padding: 0.7rem 0.8rem;
    border-radius: calc(var(--radius) - 0.125rem);
    color: inherit;
    text-decoration: none;
  }

  .search-result:hover,
  .search-result:focus {
    background: color-mix(in srgb, var(--menu-background) 10%, transparent);
  }

  .result-code {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 3rem;
    padding: 0.2rem 0.5rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--menu-background) 12%, transparent);
    font-size: var(--font-size-0);
    letter-spacing: 0;
  }

  .result-copy {
    display: grid;
    gap: 0.2rem;
    min-width: 0;
  }

  .result-copy strong,
  .result-copy small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .result-copy small {
    opacity: 0.68;
  }
</style>
