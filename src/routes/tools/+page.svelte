<script>
  import Ribbon from "$lib/Ribbon.svelte";

  const tools = [
    {
      href: "/tools/calc",
      title: "Calculator",
      summary: "Basic expression calculator for quick arithmetic.",
    },
    {
      href: "/tools/color",
      title: "Color Picker",
      summary: "Hex code selector with a native color picker and reusable swatches.",
    },
    {
      href: "/tools/qr-code",
      title: "QR Code Generator",
      summary: "Generate QR codes for text, URLs, email, phone, SMS, and WiFi.",
    },
    {
      href: "/tools/whiteboard",
      title: "Whiteboard",
      summary: "Multi-board sketching canvas with drawing tools and local persistence.",
    },
    {
      href: "/tools/astro",
      title: "Astronomy",
      summary: "Historical planet longitude charts from precomputed long-range datasets.",
    },
    {
      href: "/tools/planets",
      title: "Planets",
      summary: "Live-computed planet and moon positions for right now.",
    },
    {
      href: "/tools/map",
      title: "Maps",
      summary: "Mapping experiments and geographic views.",
    },
    {
      href: "/tools/time",
      title: "Time",
      summary: "Interactive time zone map with clickable overlays.",
    },
  ];
</script>

<svelte:head>
  <title>Tools</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Tools"
    back={{ href: "/", label: "Overview" }}
  />

  <section class="tools">
    {#each tools as tool}
      <a class="tool" href={tool.href}>
        <h2>{tool.title}</h2>
        <p>{tool.summary}</p>
      </a>
    {/each}
  </section>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .tools {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 1.5rem;
  }

  .tool {
    display: grid;
    gap: 0.75rem;
    padding: 1.25rem;
    border-radius: var(--radius);
    text-decoration: none;
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow: inset 0 0 0 1px var(--border-subtle);
  }

  .tool h2,
  .tool p {
    margin: 0;
  }
</style>
