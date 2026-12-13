<script>
  import { link } from "$lib/i18n";
  import CategoryBackground from "$lib/CategoryBackground.svelte";

  let { items = [], compact = false } = $props();
</script>

<section class="catalog" class:compact>
  {#each items as item}
    <a class="card" href={$link(item.href)}>
      <div class="visual">
        <CategoryBackground
          code={item.code}
          title={item.area_cz}
          subtitle={item.folder}
          compact
        />
      </div>

      <div class="content">
        <div class="meta">
          <span>{item.code}</span>
          <span>{item.theme.label}</span>
        </div>
        <h2>{item.area_cz}</h2>
        <p>{item.summary}</p>
      </div>
    </a>
  {/each}
</section>

<style>
  .catalog {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .catalog.compact {
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.625rem;
    padding: 0;
  }

  .card {
    display: flex;
    flex-direction: column;
    min-height: 22rem;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    overflow: hidden;
    text-decoration: none;
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow: 0 20px 45px rgba(15, 23, 42, 0.28);
    transition:
      transform 180ms ease,
      box-shadow 180ms ease,
      border-color 180ms ease;
  }

  .compact .card {
    min-height: 13.5rem;
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.2);
  }

  .card:hover,
  .card:focus-visible {
    transform: translateY(-4px);
    box-shadow: 0 28px 60px rgba(15, 23, 42, 0.34);
    border-color: color-mix(in srgb, var(--menu-background) 36%, var(--border-subtle));
  }

  .visual {
    position: relative;
    min-height: 14rem;
  }

  .compact .visual {
    min-height: 7.5rem;
  }

  .content {
    display: grid;
    gap: 0.9rem;
    padding: 1.15rem 1.15rem 1.35rem;
    background: var(--component-background);
  }

  .compact .content {
    gap: 0.45rem;
    padding: 0.7rem;
  }

  .meta {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    font-size: 0.74rem;
    letter-spacing: 0;
    text-transform: uppercase;
    opacity: 0.72;
  }

  h2,
  p {
    margin: 0;
  }

  h2 {
    font-size: 1.3rem;
  }

  .compact h2 {
    font-size: 1rem;
    line-height: 1.15;
  }

  p {
    line-height: 1.55;
    opacity: 0.84;
  }

  .compact p {
    display: -webkit-box;
    overflow: hidden;
    font-size: var(--font-size-1);
    line-height: 1.35;
    line-clamp: 2;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
</style>
