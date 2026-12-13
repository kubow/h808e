<script>
  /**
   * A labelled form control: <Field label="Text"><input ... /></Field>.
   * Inputs, selects and textareas inside get the shared control look;
   * `hint` is a small line under the control.
   */
  let { children, label = "", hint = "", inline = false, class: className = "", ...rest } = $props();
</script>

<label {...rest} class={["ui-field", inline ? "inline" : "", className].filter(Boolean).join(" ")}>
  {#if label}<span class="ui-field-label">{label}</span>{/if}
  {@render children?.()}
  {#if hint}<small class="ui-field-hint">{hint}</small>{/if}
</label>

<style>
  .ui-field {
    display: grid;
    gap: 0.35rem;
    min-width: 0;
    font-size: var(--font-size-1);
  }

  .ui-field.inline {
    grid-auto-flow: column;
    align-items: center;
    justify-content: start;
    gap: 0.5rem;
  }

  .ui-field-label,
  .ui-field-hint {
    color: color-mix(in srgb, var(--component-foreground) 68%, transparent);
  }

  .ui-field-hint {
    font-size: var(--font-size-0);
  }

  .ui-field :global(:is(input, select, textarea)) {
    width: 100%;
    min-height: 2.6rem;
    padding: 0 0.75rem;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    color: var(--component-foreground);
    background: var(--ui-field);
    font: inherit;
  }

  .ui-field :global(textarea) {
    min-height: 5.5rem;
    padding: 0.6rem 0.75rem;
    resize: vertical;
  }

  .ui-field :global(select option) {
    color: initial;
  }

  .ui-field :global(input[type="color"]) {
    width: 3.5rem;
    padding: 0.2rem;
    cursor: pointer;
  }

  .ui-field :global(input[type="range"]) {
    min-height: 0;
    padding: 0;
    border: 0;
    background: none;
    accent-color: var(--ui-action);
  }

  .ui-field :global(:is(input, select, textarea):focus-visible) {
    outline: 3px solid var(--ui-ring);
    outline-offset: 1px;
  }
</style>
