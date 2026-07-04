<script>
  import CategoryCardGrid from "$lib/CategoryCardGrid.svelte";
  import CategoryBackground from "$lib/CategoryBackground.svelte";
  import ItemList from "$lib/ItemList.svelte";
  import Ribbon from "$lib/Ribbon.svelte";
  import { headerSearchQuery } from "$lib/stores";

  let { data } = $props();

  let activeView = $state("text");
  let currentCode = $state("");

  function normalize(value = "") {
    return value
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  let hasListView = $derived(data.datasets.length > 0);
  let listItems = $derived(data.datasets.flatMap((dataset) => dataset.items));
  let searchTerm = $derived(normalize($headerSearchQuery));
  let filteredListItems = $derived(searchTerm
    ? listItems.filter((item) =>
        normalize(
          [item.title, item.content, item.summary, item.href, item.ref]
            .filter(Boolean)
            .join(" ")
        ).includes(searchTerm)
      )
    : listItems);
  let isFilteringList = $derived(activeView === "list" && Boolean(searchTerm));
  let listCount = $derived(filteredListItems.length);
  $effect(() => {
    if (data.code !== currentCode) {
      currentCode = data.code;
      activeView = !data.html && hasListView ? "list" : "text";
      return;
    }

    if (!data.html && hasListView && activeView !== "list") {
      activeView = "list";
    }

    if (activeView === "list" && !hasListView) {
      activeView = "text";
    }
  });

  let backTarget = $derived(
    data.parent
      ? { href: data.parent.href, label: data.parent.entry.area_cz }
      : { href: "/", label: "Overview" }
  );

  let kickerItems = $derived(
    data.ancestorCodes.map((code, index) => ({
      label: code,
      href: index < data.ancestorCodes.length - 1 ? `/${code}` : undefined,
    }))
  );
</script>

<svelte:head>
  <title>{data.code} | {data.entry.area_cz}</title>
</svelte:head>

<div class="page-shell">
  <div class="page-bg">
    <CategoryBackground
      code={data.code}
      showLegend={false}
    />
  </div>

  <section class="page">
  <Ribbon
    kicker={kickerItems}
    title={data.entry.area_cz}
    back={backTarget}
  >
    {#if hasListView}
      <div class="tabs" role="tablist" aria-label="Category view switcher">
        <button
          type="button"
          class:active={activeView === "text"}
          onclick={() => (activeView = "text")}
        >
          Text
        </button>
        <button
          type="button"
          class:active={activeView === "list"}
          onclick={() => (activeView = "list")}
        >
          List
        </button>
      </div>
    {/if}
  </Ribbon>

  {#if data.html || hasListView}
  {#if data.html && activeView === "text"}
    <article class="markdown panel">
      {@html data.html}
    </article>
  {:else if hasListView}
    <section class="list-panel">
      <div class="dataset-head">
        <div>
          <h2>Structured content</h2>
          <p>
            {data.datasets.map((dataset) => dataset.title).join(" / ")}
          </p>
        </div>
        <span>{listCount} records</span>
      </div>
      {#if isFilteringList}
        <div class="filter-state">
          <strong>Filtering current list:</strong>
          <span>"{$headerSearchQuery}"</span>
        </div>
      {/if}
      {#if filteredListItems.length > 0}
      <ItemList data_set={filteredListItems} />
      {:else}
        <div class="empty-state">
          <h3>No matching records</h3>
          <p>Try a broader term or clear the top search bar.</p>
        </div>
      {/if}
    </section>
  {/if}
  {/if}

  {#if data.children.length > 0}
    <section class="children panel">
      <div class="children-head">
        <h2>
          {data.level === "main" ? "Second level categories" : "Subcategories"}
        </h2>
        <p>Generated directly from the H808 taxonomy.</p>
      </div>
      <CategoryCardGrid items={data.children} compact />
    </section>
  {/if}
</section>
</div>

<style>
  .page-shell {
    position: relative;
    min-height: calc(100vh - var(--header-height));
  }

  .page-bg {
    position: absolute;
    inset: 0;
  }

  .page {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 1rem;
    padding: 1.5rem;
  }

  .tabs {
    display: inline-flex;
    padding: 0.25rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--ribbon-foreground) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--ribbon-foreground) 18%, transparent);
    backdrop-filter: blur(8px);
  }

  .tabs button {
    border: 0;
    background: transparent;
    color: color-mix(in srgb, var(--ribbon-foreground) 78%, transparent);
    padding: 0.45rem 0.85rem;
    border-radius: calc(var(--radius) - 0.125rem);
    font: inherit;
    cursor: pointer;
  }

  .tabs button.active {
    background: color-mix(in srgb, var(--ribbon-foreground) 22%, transparent);
    color: var(--ribbon-foreground);
  }

  .panel {
    padding: min(3vw, 1.25rem);
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow:
      inset 0 0 0 1px var(--border-subtle),
      0 18px 40px rgba(15, 23, 42, 0.14);
    backdrop-filter: blur(16px);
  }

  .markdown {
    line-height: 1.75;
  }

  .list-panel,
  .children {
    display: grid;
    gap: 0.75rem;
  }

  .children {
    padding: 0.75rem;
  }

  .list-panel {
    padding: 1rem 0 0;
  }

  .filter-state {
    display: flex;
    gap: 0.45rem;
    align-items: center;
    padding: 0 1rem;
    color: var(--ribbon-foreground);
    font-size: var(--font-size-1);
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.28);
  }

  .filter-state span {
    opacity: 0.88;
  }

  .dataset-head,
  .children-head {
    display: flex;
    justify-content: space-between;
    align-items: end;
    gap: 1rem;
  }

  .children-head {
    align-items: start;
    gap: 0.5rem;
  }

  .children-head h2 {
    font-size: 1rem;
  }

  .children-head p {
    font-size: var(--font-size-1);
  }

  .dataset-head h2,
  .children-head h2,
  .children-head p,
  .dataset-head p {
    margin: 0;
  }

  .dataset-head p,
  .children-head p {
    opacity: 0.72;
  }

  .dataset-head span {
    white-space: nowrap;
    opacity: 0.72;
  }

  .dataset-head {
    padding: 0 1rem;
    color: var(--ribbon-foreground);
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.32);
  }

  .empty-state {
    display: grid;
    gap: 0.4rem;
    margin: 0 1rem;
    padding: 1.2rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--component-background) 16%, transparent);
    color: var(--ribbon-foreground);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ribbon-foreground) 10%, transparent);
  }

  .empty-state h3,
  .empty-state p {
    margin: 0;
  }

  .markdown :global(h2),
  .markdown :global(h3) {
    margin-top: 1.75em;
  }

  .markdown :global(table) {
    width: 100%;
    border-collapse: collapse;
  }

  .markdown :global(th),
  .markdown :global(td) {
    padding: 0.6rem;
    border: 1px solid var(--border-subtle);
    text-align: left;
  }

  @media (max-width: 640px) {
    .page {
      padding: 1rem;
    }

    .dataset-head,
    .children-head {
      align-items: start;
      flex-direction: column;
    }

    .dataset-head {
      padding: 0 0.2rem;
    }
  }
</style>
