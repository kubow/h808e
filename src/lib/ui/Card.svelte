<script>
  let {
    children,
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
      0 18px 40px rgba(15, 23, 42, 0.14);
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
    outline: 3px solid hsl(var(--ring) / 0.48);
    outline-offset: 3px;
  }
</style>
