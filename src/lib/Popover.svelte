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
    all: unset;
    display: inline-block;
    cursor: pointer;
  }

  .popover-content {
    position-try-fallbacks: flip-block, flip-inline;
    margin: 0.4rem;
    padding: 0;
    border: none;
    background: none;
    overflow: visible;
  }
</style>
