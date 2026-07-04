<script>
  function toggle() {
    document.documentElement.classList.toggle("dark");
  }
</script>

<button type="button" onclick={toggle}>Mode</button>

<style>
  button {
    background-color: var(--menu-background);
    color: var(--menu-foreground);
    border: 1px solid color-mix(in srgb, var(--menu-foreground) 18%, transparent);
    border-radius: var(--radius);
    padding: 0.55rem 0.75rem;
    font-family: var(--font-sans);
    font-size: var(--font-size-1);
    cursor: pointer;
  }

  button:hover,
  button:focus-visible {
    background-color: color-mix(in srgb, var(--menu-background) 86%, black);
  }
</style>
