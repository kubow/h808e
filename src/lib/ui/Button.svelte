<script>
  let {
    children,
    href = "",
    target = undefined,
    rel = undefined,
    type = "button",
    variant = "default",
    size = "md",
    class: className = "",
    ...rest
  } = $props();

  let classes = $derived(
    ["ui-button", variant, size, className].filter(Boolean).join(" ")
  );

  let linkRel = $derived(rel || (target === "_blank" ? "noreferrer" : undefined));
</script>

{#if href}
  <a {...rest} class={classes} href={href} target={target} rel={linkRel}>
    {@render children?.()}
  </a>
{:else}
  <button {...rest} class={classes} type={type}>
    {@render children?.()}
  </button>
{/if}

<style>
  .ui-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-width: 0;
    border: 1px solid transparent;
    border-radius: calc(var(--radius) - 0.15rem);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    font: inherit;
    font-weight: 650;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease,
      box-shadow 160ms ease;
  }

  .ui-button:focus-visible {
    outline: 3px solid hsl(var(--ring) / 0.45);
    outline-offset: 2px;
  }

  .ui-button.sm {
    min-height: 2.35rem;
    padding: 0 0.75rem;
    font-size: var(--font-size-1);
  }

  .ui-button.md {
    min-height: 2.85rem;
    padding: 0 1rem;
    font-size: var(--font-size-2);
  }

  .ui-button.default {
    color: hsl(var(--primary-foreground));
    background: hsl(var(--primary));
  }

  .ui-button.default:hover {
    background: color-mix(in srgb, hsl(var(--primary)) 86%, black);
  }

  .ui-button.secondary {
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 8%, transparent);
  }

  .ui-button.secondary:hover {
    background: color-mix(in srgb, var(--component-foreground) 14%, transparent);
  }

  .ui-button.outline {
    color: var(--component-foreground);
    background: transparent;
    border-color: var(--border-subtle);
  }

  .ui-button.outline:hover {
    background: color-mix(in srgb, var(--component-foreground) 6%, transparent);
  }

  .ui-button.ghost {
    color: var(--component-foreground);
    background: transparent;
  }

  .ui-button.ghost:hover {
    background: color-mix(in srgb, var(--component-foreground) 8%, transparent);
  }

  .ui-button:disabled,
  .ui-button[aria-disabled="true"] {
    opacity: 0.48;
    cursor: not-allowed;
  }
</style>
