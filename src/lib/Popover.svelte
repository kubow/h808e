<script>
  const DEFAULT_ZINDEX = 1000;
  import { onMount } from "svelte";
  import Content from "./PopoverContent.svelte";
  let targetRef = $state();

  let {
    target,
    content,
    action = "click",
    zIndex = DEFAULT_ZINDEX,
    arrow = true,
    placement = "auto",
    arrowColor = "",
    overlayColor,
    preventDefault = false,
    stopPropagation = false,
    open = $bindable(false),
    onOpen,
    onClose,
  } = $props();

  const onContentOpen = () => {
    onOpen?.();
  };

  const setOpen = () => {
    open = !open;
    if (!open) {
      onClose?.();
    }
  };
  const eventClick = (
    /** @type {{ preventDefault: () => void; stopPropagation: () => void; }} */ e
  ) => {
    if (preventDefault) e.preventDefault();
    if (stopPropagation) e.stopPropagation();
    setOpen();
  };
  const eventMouseOut = ({ relatedTarget }) => {
    if (relatedTarget.id === "overlay" && !open) {
      setOpen();
    }
  };

  let onTouchEnd = $derived(action === "click" ? eventClick : null);
  let onClick = $derived(action === "click" ? eventClick : null);

  const setOpenTrue = () => (open = true);

  let onMouseOver = $derived(action === "hover" ? setOpenTrue : null);
  let onMouseOut = $derived(action === "hover" ? eventMouseOut : null);
</script>

<div class="popover">
  <div
    bind:this={targetRef}
    class="target"
    style={open ? `z-index: ${zIndex + 10}` : ""}
    onclick={onClick}
    ontouchend={onTouchEnd}
    onmouseover={onMouseOver}
    onmouseout={onMouseOut}
  >
    {@render target?.(open)}
  </div>
  {#if open}
    <Content
      onOpen={onContentOpen}
      onSetOpen={setOpen}
      {placement}
      {targetRef}
      {zIndex}
      {arrow}
      {action}
      {overlayColor}
      {arrowColor}
      {preventDefault}
      {stopPropagation}
    >
      {@render content?.(open)}
    </Content>
  {/if}
</div>

<style>
  .target {
    display: inline-block;
    position: relative;
  }
  .popover {
    position: relative;
  }
</style>
