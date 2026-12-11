<script>
  import AreaScrolly from "$lib/AreaScrolly.svelte";

  let { data } = $props();
</script>

<svelte:head>
  <title>{data.code ? `${data.code} | ${data.title}` : "H808E"}</title>
</svelte:head>

<AreaScrolly areas={data.areas} code={data.code} tool={data.tool} areaCode={data.areaCode} section={data.section} topic={data.topic} />
