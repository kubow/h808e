<script>
  import { onMount } from "svelte";
  import ItemList from "$lib/ItemList.svelte";
  import LocalityDirectory from "$lib/LocalityDirectory.svelte";
  import { headerSearchQuery } from "$lib/stores";
  import { TOOLS, toolsForCode } from "$lib/tools";
  import Icon from "$lib/tools/Icon.svelte";
  import { link, locale, nameOf, t } from "$lib/i18n";

  /**
   * The one popup over the area tour, showing a 2nd level section or a
   * 3rd level topic (data from loadCategory in $lib/categoryPage).
   * The header is a breadcrumb: Příroda | Život a biologie | 411 Archea,
   * only the active (last) item carries its code.
   * @type {{
   *   data: any,
   *   crumbs: Array<{ code: string, name: string, href: string, tool?: string }>,
   *   theme: any,
   *   tool?: string,
   *   loading?: string,
   *   onopen: (code: string, event?: MouseEvent, app?: string) => void,
   *   onclose: () => void,
   * }}
   */
  let { data, crumbs = [], theme, tool = "", loading = "", onopen, onclose } = $props();

  let view = $state("text");
  /** @type {HTMLButtonElement | undefined} */
  let closeButton = $state();

  let hasList = $derived(data.datasets?.length > 0);
  let tools = $derived(toolsForCode(data.code));
  let activeTool = $derived(tool ? TOOLS[tool] : null);
  /** what the body shows: the tool of the URL, else the local text/list choice */
  let shown = $derived(activeTool ? "tool" : view);
  let switchable = $derived(tools.length > 0 || (Boolean(data.html) && hasList));

  /** text or list; with a tool open this also leaves the tool (like closing it) */
  function showLocal(next) {
    view = next;
    if (activeTool) onclose();
  }
  let items = $derived(hasList ? data.datasets.flatMap((d) => d.items) : []);
  let localitiesOpen = $state(false);

  const normalize = (value = "") =>
    value.toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let searchTerm = $derived(normalize($headerSearchQuery));
  let shownItems = $derived(
    searchTerm
      ? items.filter((item) =>
          normalize([item.title, item.content, item.summary, item.href, item.ref].filter(Boolean).join(" ")).includes(searchTerm)
        )
      : items
  );

  // reset the view only when another category is shown, not when the same
  // code reloads (leaving a tool for the list keeps the list)
  let shownCode = "";
  $effect(() => {
    if (data.code === shownCode) return;
    shownCode = data.code;
    view = !data.html && hasList ? "list" : "text";
    localitiesOpen = false;
  });

  onMount(() => closeButton?.focus({ preventScroll: true }));

  /** the article with its internal links (/NNN, /NNN/app/) in the reader language */
  let html = $derived(
    (data.html ?? "").replace(/href="(\/\d{3}(?:[/#][^"]*)?)"/g, (_, path) => `href="${$link(path)}"`)
  );

  /** Internal /NNN links inside the markdown open in the popups too. */
  function onBodyClick(event) {
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    // /cz/NNN, /cz/NNN#anchor or a tool address /cz/NNN/app/ (see `html` above)
    const match = anchor?.getAttribute("href")?.match(/^\/(?:cz|en)\/(\d{3})(?:\/([a-z-]+))?\/?(?:#.*)?$/);
    if (!match || (match[2] && !TOOLS[match[2]])) return;
    onopen(match[1], event, match[2] ?? "");
  }
</script>

<div
  class="panel"
  role="dialog"
  aria-modal="true"
  aria-labelledby="panel-title"
  style={`--area-surface:${theme.surface}; --area-primary:${theme.primary}; --area-accent:${theme.accent}; --area-glow:${theme.glow};`}
>
  <header class="panel-head">
    <h3 id="panel-title" class="crumbs">
      {#each crumbs as crumb, index (crumb.code)}
        {#if index > 0}<span class="sep" aria-hidden="true">|</span>{/if}
        {#if index < crumbs.length - 1}
          <a href={crumb.href} onclick={(event) => onopen(crumb.code, event)}>{#if crumb.code === data.code && activeTool}<span class="code">{crumb.code}</span>&nbsp;{/if}{crumb.name}</a>
        {:else if crumb.tool}
          <span class="current" aria-current="page"><span class="code crumb-icon"><Icon name={crumb.tool} size={20} /></span> {$t(TOOLS[crumb.tool]?.key ?? "", null, crumb.name)}</span>
        {:else}
          <span class="current" aria-current="page"><span class="code">{crumb.code}</span> {crumb.name}</span>
        {/if}
      {/each}
    </h3>
    <div class="actions">
      {#if switchable}
        <div class="views" role="toolbar" aria-label={$t("view_switch", null, "Zobrazení")}>
          {#if data.html || data.children.length}
            <button type="button" class:on={shown === "text"} aria-pressed={shown === "text"} title={$t("view_text", null, "Text")} aria-label={$t("view_text", null, "Text")} onclick={() => showLocal("text")}><Icon name="text" /></button>
          {/if}
          {#if hasList}
            <button type="button" class="wide" class:on={shown === "list"} aria-pressed={shown === "list"} title={`${$t("view_list", null, "Seznam")} (${items.length})`} onclick={() => showLocal("list")}>
              <Icon name="list" /> <small>{items.length}</small>
            </button>
          {/if}
          {#each tools as item (item.app)}
            <a
              href={$link(`/${data.code}/${item.app}/`)}
              class:on={tool === item.app}
              aria-current={tool === item.app ? "page" : undefined}
              title={$t(item.key, null, item.name)}
              aria-label={$t(item.key, null, item.name)}
              onclick={(event) => onopen(data.code, event, item.app)}
            ><Icon name={item.app} /></a>
          {/each}
        </div>
      {/if}
      <button type="button" class="close" bind:this={closeButton} onclick={onclose} aria-label={$t("close", null, "Zavřít")} title={$t("close", null, "Zavřít")}>×</button>
    </div>
  </header>

  <div class="panel-body">
    {#if activeTool}
      <!-- the tool's name is the last crumb of the header; the tool itself fills the body -->
      <div class="tool-stage">
        {#await activeTool.load()}
          <p class="empty">{$t("tool_loading", null, "Načítám nástroj…")}</p>
        {:then module}
          {#key activeTool.app}
            <module.default />
          {/key}
        {/await}
      </div>
    {:else}
    {#if data.children.length}
      <nav class="topics" aria-label={$t("topics")}>
        {#each data.children as child (child.code)}
          <a
            href={$link(child.href)}
            class:loading={loading === child.code}
            onclick={(event) => onopen(child.code, event)}
          >
            <span class="t-code">{child.code}{#each toolsForCode(child.code) as item (item.app)}<span class="t-tool" title={$t(item.key, null, item.name)}><Icon name={item.app} size={14} /></span>{/each}</span>
            <span class="t-name">{$nameOf(child)}</span>
          </a>
        {/each}
      </nav>
    {/if}

    {#if shown === "text" && data.html}
      {#if $locale !== "cz" && data.htmlLang === "cz"}<p class="list-meta">{$t("article_czech_only")}</p>{/if}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <article class="markdown" lang={data.htmlLang === "en" ? "en" : "cs"} onclick={onBodyClick}>{@html html}</article>
    {:else if hasList}
      {#if data.code === "547"}
        <div class="tabs inline" aria-label={$t("places_overviews")}>
          <button type="button" class:on={!localitiesOpen} aria-pressed={!localitiesOpen} onclick={() => (localitiesOpen = false)}>{$t("places_countries")}</button>
          <button type="button" class:on={localitiesOpen} aria-pressed={localitiesOpen} onclick={() => (localitiesOpen = true)}>{$t("places_cz_municipalities")}</button>
        </div>
      {/if}
      {#if data.code === "547" && localitiesOpen}
        <div class="list"><LocalityDirectory /></div>
      {:else}
        <p class="list-meta">
          {data.datasets.map((d) => d.title).join(" / ")} · {$t("records_count", { n: shownItems.length })}
          {#if searchTerm}· {$t("filter_by", { q: $headerSearchQuery })}{/if}
        </p>
        {#if shownItems.length}
          <div class="list"><ItemList data_set={shownItems} /></div>
        {:else}
          <p class="empty">{$t("no_match")}</p>
        {/if}
      {/if}
    {:else if !data.children.length}
      <p class="empty">{$t("no_content")}</p>
    {/if}
    {/if}
  </div>
</div>

<style>
  .panel {
    position: absolute;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: white;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--area-glow) 60%, transparent), transparent 55%),
      color-mix(in srgb, var(--area-surface) 62%, rgb(0 0 0 / 0.35));
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--area-accent) 35%, transparent),
      0 24px 60px rgb(0 0 0 / 0.45);
    backdrop-filter: blur(10px);
    transition:
      transform 350ms ease,
      filter 350ms ease,
      opacity 350ms ease;
  }

  /* Centred over the tour and filling most of it; the app header stays above and a
     margin of the tour stays visible around the panel, so the place is never lost. */
  .panel {
    inset: 0;
    width: min(84rem, 100% - 4rem);
    height: calc(100% - 2.5rem);
    margin: auto;
    border-radius: 1.25rem;
  }

  .views {
    display: flex;
    gap: 0.25rem;
    padding: 0.2rem;
    border: 1px solid rgb(255 255 255 / 0.18);
    border-radius: 999px;
    background: rgb(0 0 0 / 0.18);
  }

  .views button,
  .views a {
    display: grid;
    place-items: center;
    min-width: 2rem;
    height: 2rem;
    padding: 0 0.4rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: rgb(255 255 255 / 0.75);
    font: inherit;
    font-size: 1.05rem;
    line-height: 1;
    text-decoration: none;
    cursor: pointer;
  }

  .views .wide {
    display: flex;
    gap: 0.25rem;
  }

  .views small {
    font-size: 0.7rem;
  }

  .views button:hover,
  .views a:hover {
    color: white;
    background: rgb(255 255 255 / 0.12);
  }

  .views .on {
    color: white;
    background: color-mix(in srgb, var(--area-primary) 75%, transparent);
    box-shadow: 0 0 0 1px var(--area-accent);
  }


  .crumb-icon {
    display: inline-flex;
    vertical-align: -3px;
  }

  .t-tool {
    display: inline-flex;
    vertical-align: -2px;
    margin-left: 0.35rem;
    color: color-mix(in srgb, var(--area-accent) 70%, white);
  }

  /* Tools sit right on the themed glass of the popup: the ui/ components and the
     tools read these roles (src/app.css), so nothing inside needs its own colours. */
  .tool-stage {
    --component-background: rgb(255 255 255 / 0.07);
    --component-foreground: white;
    --border-subtle: rgb(255 255 255 / 0.16);
    --menu-background: var(--area-primary);
    --menu-foreground: white;
    --link-color: color-mix(in srgb, var(--area-accent) 55%, white);
    --link-hover-color: white;
    --ui-action: color-mix(in srgb, var(--area-primary) 80%, white 20%);
    --ui-action-foreground: white;
    --ui-highlight: var(--area-accent);
    --ui-highlight-foreground: rgb(15 23 42);
    --ui-field: rgb(0 0 0 / 0.24);
    --ui-ring: color-mix(in srgb, var(--area-accent) 70%, transparent);
    --ui-danger: #fca5a5;
    --ui-eyebrow: color-mix(in srgb, var(--area-accent) 70%, white);
    --ui-shadow: 0 0 0 transparent;
    display: grid;
    min-height: 100%;
    color: var(--component-foreground);
  }

  .tabs.inline {
    padding: 0 0 0.75rem;
  }

  .panel-head {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.1rem 1.25rem 0.75rem;
    border-bottom: 1px solid rgb(255 255 255 / 0.12);
  }

  .crumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.2rem 0.6rem;
    margin: 0;
    font-size: clamp(1.05rem, 1.8vw, 1.35rem);
    font-weight: 400;
    line-height: 1.3;
  }

  .crumbs a {
    color: rgb(255 255 255 / 0.7);
    text-decoration: none;
  }

  .crumbs a:hover {
    color: white;
    text-decoration: underline;
  }

  .sep {
    opacity: 0.35;
  }

  .current {
    font-size: 1.25em;
    font-weight: 700;
  }

  .code {
    color: color-mix(in srgb, var(--area-accent) 65%, white);
    font-variant-numeric: tabular-nums;
  }

  .actions {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }

  .actions > button {
    display: grid;
    place-items: center;
    width: 2.1rem;
    height: 2.1rem;
    border: 1px solid rgb(255 255 255 / 0.25);
    border-radius: 50%;
    background: rgb(0 0 0 / 0.2);
    color: white;
    font: inherit;
    font-size: 1.15rem;
    line-height: 1;
    text-decoration: none;
    cursor: pointer;
  }

  .actions > button:hover {
    background: color-mix(in srgb, var(--area-primary) 70%, transparent);
  }

  .tabs {
    display: flex;
    gap: 0.25rem;
    padding: 0.6rem 1.25rem 0;
  }

  .tabs button {
    padding: 0.3rem 0.8rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: rgb(255 255 255 / 0.75);
    font: inherit;
    font-size: var(--font-size-1);
    cursor: pointer;
  }

  .tabs button.on {
    background: rgb(255 255 255 / 0.18);
    color: white;
  }

  .panel-body {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1rem 1.25rem 1.5rem;
  }

  .topics {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
    gap: 0.5rem;
    margin-bottom: 1.25rem;
  }

  .topics a {
    display: grid;
    gap: 0.05rem;
    padding: 0.55rem 0.7rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    border-radius: 0.8rem;
    background: rgb(255 255 255 / 0.07);
    color: white;
    text-decoration: none;
    transition:
      background 200ms ease,
      border-color 200ms ease;
  }

  .topics a:hover,
  .topics a:focus-visible {
    border-color: var(--area-accent);
    background: color-mix(in srgb, var(--area-primary) 45%, transparent);
  }

  .topics a.loading {
    animation: pulse 0.9s ease-in-out infinite alternate;
  }

  @keyframes pulse {
    to {
      background: color-mix(in srgb, var(--area-primary) 60%, transparent);
    }
  }

  .t-code {
    font-size: var(--font-size-0);
    opacity: 0.65;
  }

  .t-name {
    font-weight: 700;
  }

  .markdown {
    line-height: 1.7;
  }

  .markdown :global(h1) {
    display: none; /* the panel header already shows the title */
  }

  .markdown :global(h2),
  .markdown :global(h3) {
    margin: 1.4em 0 0.4em;
    font-size: 1.1rem;
  }

  .markdown :global(:first-child) {
    margin-top: 0;
  }

  .markdown :global(a) {
    color: color-mix(in srgb, var(--area-accent) 55%, white);
  }

  .markdown :global(table) {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-1);
  }

  .markdown :global(th),
  .markdown :global(td) {
    padding: 0.45rem 0.55rem;
    border: 1px solid rgb(255 255 255 / 0.15);
    text-align: left;
  }

  .markdown :global(code) {
    padding: 0.05rem 0.3rem;
    border-radius: 0.3rem;
    background: rgb(0 0 0 / 0.25);
  }

  .markdown :global(img) {
    max-width: 100%;
  }

  .list-meta,
  .empty {
    margin: 0 0 0.75rem;
    font-size: var(--font-size-1);
    opacity: 0.7;
  }

  .list {
    color: var(--component-foreground);
  }

  /* mobile: bottom sheet */
  :global(.mobile) .panel {
    inset: auto 0 0;
    width: auto;
    height: calc(100% - 1rem);
    margin: 0;
    border-radius: 1.25rem 1.25rem 0 0;
  }
</style>
