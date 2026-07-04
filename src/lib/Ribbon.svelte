<script>
  // kicker: registry of badges shown left - for categories this accumulates
  // every ancestor code down to the current one (e.g. 410 -> ["400", "410"]).
  // Each item is { label, href? } - items with an href are clickable links
  // to that category; the current one is plain text (no href).
  // back: { href, label } - link to the category/section above; paired with
  // title as "label > title". null back means there's nothing above (root).
  // children: rendered docked to the far right - the text/list switcher on
  // category pages, or auxiliary widgets (a clock, a timestamp) on tools.
  let { kicker = [], back = null, title, children } = $props();
</script>

<header class="hero">
  <div class="hero-copy">
    <div class="kicker">
      {#each kicker as item}
        {#if item.href}
          <a href={item.href}>{item.label}</a>
        {:else}
          <span>{item.label}</span>
        {/if}
      {/each}
    </div>

    <div class="crumb">
      {#if back}
        <a href={back.href}>{back.label}</a>
        <span class="chevron">&rsaquo;</span>
      {/if}
      <span class="current">{title}</span>
    </div>

    <div class="controls">
      {@render children?.()}
    </div>
  </div>
</header>

<style>
  .hero {
    position: relative;
    border-radius: var(--radius);
    overflow: clip;
    border: 1px solid color-mix(in srgb, var(--ribbon-foreground) 14%, transparent);
    box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);
    background: color-mix(in srgb, var(--ribbon-background) 68%, transparent);
    backdrop-filter: blur(14px);
  }

  .hero-copy {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: center;
    min-height: calc(var(--header-height) + 1rem);
    padding: 0.75rem 1.1rem;
    color: var(--ribbon-foreground);
    background: color-mix(in srgb, var(--ribbon-background) 26%, transparent);
  }

  .kicker {
    display: flex;
    gap: 0.45rem;
    flex-wrap: nowrap;
    font-size: 0.72rem;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  .kicker span,
  .kicker a {
    display: inline-flex;
    width: fit-content;
    padding: 0.45rem 0.8rem;
    border-radius: var(--radius);
    border: 1px solid color-mix(in srgb, var(--ribbon-foreground) 20%, transparent);
    background: color-mix(in srgb, var(--ribbon-foreground) 8%, transparent);
    backdrop-filter: blur(8px);
  }

  .kicker a {
    color: inherit;
    text-decoration: none;
  }

  .kicker a:hover,
  .kicker a:focus {
    background: color-mix(in srgb, var(--ribbon-foreground) 16%, transparent);
    border-color: color-mix(in srgb, var(--ribbon-foreground) 36%, transparent);
  }

  .crumb {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    font-size: clamp(1.1rem, 2vw, 1.7rem);
    line-height: 1;
  }

  .crumb a {
    color: inherit;
    text-decoration: none;
    opacity: 0.72;
    border-bottom: 1px solid color-mix(in srgb, var(--ribbon-foreground) 28%, transparent);
  }

  .crumb a:hover,
  .crumb a:focus {
    opacity: 1;
    border-bottom-color: color-mix(in srgb, var(--ribbon-foreground) 80%, transparent);
  }

  .chevron {
    opacity: 0.5;
  }

  .current {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .controls {
    display: flex;
    gap: 0.75rem;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-end;
    padding-left: 1rem;
  }

  .controls:not(:empty) {
    border-left: 1px solid color-mix(in srgb, var(--ribbon-foreground) 18%, transparent);
  }

  @media (max-width: 640px) {
    .hero-copy {
      grid-template-columns: 1fr;
      align-items: start;
      padding: 1rem;
    }

    .kicker {
      flex-wrap: wrap;
    }

    .crumb {
      white-space: normal;
    }

    .controls {
      flex-wrap: wrap;
      justify-content: flex-start;
      padding-left: 0;
      border-left: 0;
    }
  }
</style>
