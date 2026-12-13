<script>
  let {
    children,
    href = "",
    target = undefined,
    rel = undefined,
    type = "button",
    variant = "default",
    size = "md",
    /** toggle button: sets aria-pressed and the pressed look */
    pressed = undefined,
    class: className = "",
    ...rest
  } = $props();

  let classes = $derived(
    ["ui-button", variant, size, pressed ? "pressed" : "", className].filter(Boolean).join(" ")
  );

  let linkRel = $derived(rel || (target === "_blank" ? "noreferrer" : undefined));
</script>

{#if href}
  <a {...rest} class={classes} href={href} target={target} rel={linkRel}>
    {@render children?.()}
  </a>
{:else}
  <button {...rest} class={classes} type={type} aria-pressed={pressed}>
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
    outline: 3px solid var(--ui-ring);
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
    color: var(--ui-action-foreground);
    background: var(--ui-action);
  }

  .ui-button.default:hover {
    background: color-mix(in srgb, var(--ui-action) 86%, black);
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

  /* after the variants: a pressed toggle of any variant looks selected */
  .ui-button.pressed,
  .ui-button.pressed:hover {
    color: var(--ui-action-foreground);
    background: var(--ui-action);
    border-color: var(--ui-highlight);
  }

  .ui-button.sm.icon,
  .ui-button.md.icon {
    padding: 0;
    aspect-ratio: 1;
  }

  .ui-button:disabled,
  .ui-button[aria-disabled="true"] {
    opacity: 0.48;
    cursor: not-allowed;
  }
</style>
