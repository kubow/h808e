<script>
  let {
    children,
    variant = "muted",
    class: className = "",
    ...rest
  } = $props();

  let classes = $derived(
    ["ui-badge", variant, className].filter(Boolean).join(" ")
  );
</script>

<span {...rest} class={classes}>
  {@render children?.()}
</span>

<style>
  .ui-badge {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    min-height: 1.65rem;
    border-radius: 999px;
    padding: 0 0.65rem;
    font-size: var(--font-size-0);
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .ui-badge.muted {
    color: color-mix(in srgb, var(--component-foreground) 78%, transparent);
    background: color-mix(in srgb, var(--component-foreground) 8%, transparent);
  }

  .ui-badge.primary {
    color: hsl(var(--primary-foreground));
    background: hsl(var(--primary));
  }

  .ui-badge.outline {
    color: var(--component-foreground);
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--border-subtle);
  }
</style>
