<script>
  /** One labelled value (a reading of a tool): label above, value below, optional note. */
  let { label = "", value = "", note = "", children, class: className = "", ...rest } = $props();
</script>

<div {...rest} class={["ui-stat", className].filter(Boolean).join(" ")}>
  {#if label}<span class="ui-stat-label">{label}</span>{/if}
  <strong class="ui-stat-value">{#if children}{@render children()}{:else}{value}{/if}</strong>
  {#if note}<span class="ui-stat-note">{note}</span>{/if}
</div>

<style>
  .ui-stat {
    display: grid;
    gap: 0.25rem;
    min-width: 0;
    padding: 0.75rem 0.85rem;
    border-radius: calc(var(--radius) - 0.15rem);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
  }

  .ui-stat-label {
    color: color-mix(in srgb, var(--component-foreground) 62%, transparent);
    font-size: var(--font-size-0);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .ui-stat-value {
    overflow-wrap: anywhere;
    font-size: var(--font-size-3);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .ui-stat-note {
    font-size: var(--font-size-1);
    opacity: 0.72;
  }
</style>
