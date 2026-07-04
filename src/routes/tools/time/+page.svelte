<script>
  import Ribbon from "$lib/Ribbon.svelte";
  import TimeZoneMap from "$lib/TimeZoneMap.svelte";
  import Clock from "$lib/Clock.svelte";
</script>

<svelte:head>
  <title>Tools | Time</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Time"
    back={{ href: "/tools", label: "Tools" }}
  >
    <Clock />
  </Ribbon>

  <TimeZoneMap />
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }
</style>
