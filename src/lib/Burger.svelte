<script>
  let { open = $bindable(false) } = $props();
</script>

<!-- defines a CSS class `.open` when `open == true` -->
<button
  class:open
  onclick={() => {
    open = !open;
  }}
>
  <!-- svg with 3 lines -->
  <svg height="20px">
    <line id="top" x1="0" y1="2" x2="32" y2="2" />
    <line id="middle" x1="0" y1="12" x2="24" y2="12" />
    <line id="bottom" x1="0" y1="22" x2="32" y2="22" />
  </svg>
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    z-index: 20;
    color: inherit;
    background: transparent;
    border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
    border-radius: var(--radius);
    cursor: pointer;
  }

  button:hover,
  button:focus-visible {
    background: color-mix(in srgb, currentColor 10%, transparent);
    outline: none;
  }
  svg {
    margin: 0;
    min-height: 24px;
    transition: transform 0.3s ease-in-out;
  }

  svg line {
    /* `currentColor` means inherit color from the text color */
    stroke: currentColor;
    stroke-width: 3;
    transition: transform 0.3s ease-in-out;
  }

  /* adjust the Z-index, so that the icon is on top of the sidebar */
  .open svg {
    transform: scale(0.7);
  }

  /* rotate the top line */
  .open #top {
    transform: translate(6px, 0px) rotate(45deg);
  }

  /* hide the middle */
  .open #middle {
    opacity: 0;
  }

  /* rotate the bottom line */
  .open #bottom {
    transform: translate(-12px, 9px) rotate(-45deg);
  }
</style>
