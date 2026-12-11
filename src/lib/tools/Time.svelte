<script>
  import TimeZoneMap from "$lib/TimeZoneMap.svelte";
  import Clock from "$lib/Clock.svelte";
</script>


<section class="tool-root">
  <div class="tool-meta">
    <Clock />
  </div>

  <TimeZoneMap />
</section>

<style>
  .tool-root {
    display: grid;
    gap: 1rem;
  }

  .tool-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
</style>
