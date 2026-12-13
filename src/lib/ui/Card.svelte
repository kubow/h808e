<script>
  let {
    children,
    /** optional heading of the card; `eyebrow` is the small line above it */
    title = "",
    eyebrow = "",
    as = "section",
    variant = "surface",
    padding = "md",
    interactive = false,
    active = false,
    class: className = "",
    ...rest
  } = $props();

  let classes = $derived(
    [
      "ui-card",
      variant,
      `padding-${padding}`,
      interactive ? "interactive" : "",
      active ? "active" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ")
  );
</script>

<svelte:element this={as} {...rest} class={classes}>
  {#if title || eyebrow}
    <header class="ui-card-head">
      {#if eyebrow}<p class="ui-eyebrow">{eyebrow}</p>{/if}
      {#if title}<h4>{title}</h4>{/if}
    </header>
  {/if}
  {@render children?.()}
</svelte:element>

<style>
  .ui-card {
    min-width: 0;
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow: inset 0 0 0 1px var(--border-subtle);
  }

  .ui-card-head {
    display: grid;
    gap: 0.15rem;
    margin-bottom: 0.75rem;
  }

  .ui-card-head h4 {
    margin: 0;
  }

  .ui-card-head h4 {
    font-size: var(--font-size-3);
    line-height: 1.25;
  }

  .ui-card.padding-none {
    padding: 0;
  }

  .ui-card.padding-sm {
    padding: 0.75rem;
  }

  .ui-card.padding-md {
    padding: 1rem;
  }

  .ui-card.surface {
    box-shadow:
      inset 0 0 0 1px var(--border-subtle),
      var(--ui-shadow);
  }

  .ui-card.panel {
    backdrop-filter: blur(16px);
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--menu-background) 24%, var(--border-subtle)),
      0 24px 48px rgba(15, 23, 42, 0.28);
  }

  .ui-card.tile {
    position: relative;
    overflow: hidden;
    width: 100%;
    aspect-ratio: 1 / 1;
    box-shadow:
      0 18px 36px rgba(15, 23, 42, 0.24),
      inset 0 0 0 1px var(--border-subtle);
    transition:
      transform 0.32s ease,
      box-shadow 0.32s ease,
      filter 0.32s ease;
  }

  .ui-card.interactive {
    border: 0;
    color: inherit;
    text-align: inherit;
    cursor: pointer;
  }

  .ui-card.interactive:hover,
  .ui-card.interactive:focus-visible,
  .ui-card.active {
    transform: translateY(-8px);
    box-shadow:
      0 24px 48px rgba(15, 23, 42, 0.3),
      inset 0 0 0 1px color-mix(in srgb, var(--menu-background) 28%, var(--border-subtle));
    filter: saturate(1.08);
  }

  .ui-card.interactive:focus-visible {
    outline: 3px solid var(--ui-ring);
    outline-offset: 3px;
  }
</style>
