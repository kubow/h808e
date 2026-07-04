<script>
  // Built on the native Popover API + CSS anchor positioning instead of
  // hand-rolled getBoundingClientRect math: the browser handles top-layer
  // rendering, light-dismiss on outside click, and focus management for free.
  const uid = $props.id();

  let {
    target,
    content,
    placement = "bottom",
    open = $bindable(false),
    onOpen,
    onClose,
  } = $props();

  function handleToggle(event) {
    open = event.newState === "open";
    if (open) {
      onOpen?.();
    } else {
      onClose?.();
    }
  }
</script>

<button
  type="button"
  class="popover-target"
  style={`anchor-name: --popover-anchor-${uid};`}
  popovertarget={`popover-content-${uid}`}
>
  {@render target?.(open)}
</button>

<div
  id={`popover-content-${uid}`}
  class="popover-content"
  popover="auto"
  style={`position-anchor: --popover-anchor-${uid}; position-area: ${placement};`}
  ontoggle={handleToggle}
>
  {@render content?.(open)}
</div>

<style>
  .popover-target {
    display: inline-flex;
    border: 0;
    border-radius: var(--radius);
    padding: 0;
    color: inherit;
    background: transparent;
    cursor: pointer;
  }

  .popover-target:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .popover-content {
    position-try-fallbacks: flip-block, flip-inline;
    margin: 0.4rem;
    padding: 0;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    color: hsl(var(--popover-foreground));
    background: hsl(var(--popover));
    box-shadow: 0 18px 36px rgb(15 23 42 / 0.18);
    overflow: visible;
  }
</style>
