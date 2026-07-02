<script>
  /**
   * @type {any}
   */
  let {
    zIndex,
    action,
    overlayColor = "rgba(0,0,0,0.5)",
    preventDefault,
    stopPropagation,
    onSetOpen,
  } = $props();

  const eventClick = (
    /** @type {{ preventDefault: () => void; stopPropagation: () => void; }} */ e
  ) => {
    if (preventDefault) e.preventDefault();
    if (stopPropagation) e.stopPropagation();

    onSetOpen?.();
  };

  let onClick = $derived(action === "click" ? eventClick : null);
  let onTouchEnd = $derived(action === "click" ? eventClick : null);

  let onMouseEnter = $derived(action === "hover" ? eventClick : null);
</script>

<div
  id="overlay"
  class="overlay"
  role="presentation"
  onmouseenter={onMouseEnter}
  onclick={onClick}
  ontouchend={onTouchEnd}
  style="z-index: {zIndex}; background-color: {overlayColor}"
></div>

<style>
  .overlay {
    position: fixed;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
    cursor: pointer;
  }
</style>
