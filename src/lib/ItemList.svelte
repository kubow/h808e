<script>
  import { link } from "$lib/i18n";
  import Badge from "$lib/ui/Badge.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";

  let { data_set = [] } = $props();

  let activeKey = $state("");
  let activeEntry = $derived(
    data_set
      .map((item, index) => ({ item, index, key: getItemKey(item, index) }))
      .find((entry) => entry.key === activeKey)
  );

  /** internal links (/724/planets/) get the reader language, external ones stay */
  function getHref(item) {
    return $link(item.href || item.ref || "");
  }

  function isExternal(href) {
    return /^(https?:)?\/\//i.test(href);
  }

  function getItemKey(item, index) {
    return item.key || [item.title, item.href, item.ref, index].filter(Boolean).join("::");
  }

  function getDetails(item) {
    return Array.isArray(item.details) ? item.details : [];
  }

  function getDetailHref(detail) {
    return detail.href || (isExternal(detail.value) ? detail.value : "");
  }

  function toggleDetails(key) {
    activeKey = activeKey === key ? "" : key;
  }

  function closeDetails() {
    activeKey = "";
  }

  function handleCardKeydown(event, key) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleDetails(key);
      return;
    }

    if (event.key === "Escape") {
      closeDetails();
    }
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (event.key === "Escape") closeDetails();
  }}
/>

<svelte:body class:item-detail-open={Boolean(activeEntry)} />

<div class="cards-list">
  {#each data_set as item, index}
    {@const href = getHref(item)}
    {@const external = isExternal(href)}
    {@const key = getItemKey(item, index)}
    {@const isActive = activeKey === key}
    {@const detailId = `item-detail-${index}`}

    <Card
      as="article"
      variant="tile"
      padding="none"
      interactive
      active={isActive}
      role="button"
      tabindex="0"
      aria-expanded={isActive}
      aria-controls={isActive ? detailId : undefined}
      onclick={() => toggleDetails(key)}
      onkeydown={(event) => handleCardKeydown(event, key)}
    >
      <div class="card_image">
        {#if item.image}
          <img src={item.image} alt={item.title || "card preview"} loading="lazy" />
        {:else}
          <div class="card_placeholder" aria-hidden="true"></div>
        {/if}
      </div>
      <div class="card_overlay"></div>
      <div class="card_title">
        <p>{item.title}</p>
        {#if item.content}
          <span>{item.content}</span>
        {/if}
      </div>
    </Card>

  {/each}
</div>

{#if activeEntry}
  {@const item = activeEntry.item}
  {@const href = getHref(item)}
  {@const external = isExternal(href)}
  {@const details = getDetails(item)}
  {@const detailId = `item-detail-${activeEntry.index}`}

  <div class="detail-layer">
    <button class="detail-backdrop" type="button" aria-label="Close details" onclick={closeDetails}></button>
    <Card
      as="section"
      variant="panel"
      padding="md"
      class="detail-card"
      id={detailId}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} details`}
      tabindex="-1"
    >
      <div class="detail-head">
        <div>
          <Badge variant="outline">Selected record</Badge>
          <h3>{item.title}</h3>
        </div>
        <Button variant="outline" size="sm" aria-label="Close details" onclick={closeDetails}>
          Close
        </Button>
      </div>

      <div class={`detail-body${item.image ? "" : " no-image"}`}>
        {#if item.image}
          <img class="detail-image" src={item.image} alt={item.title || "record preview"} loading="lazy" />
        {/if}

        <div class="detail-copy">
          {#if item.content}
            <p>{item.content}</p>
          {/if}

          {#if href}
            <Button
              href={href}
              target={external ? "_blank" : undefined}
              size="sm"
            >
              Open source
            </Button>
          {/if}

          {#if details.length > 0}
            <dl class="detail-grid">
              {#each details as detail}
                {@const detailHref = getDetailHref(detail)}
                {@const detailExternal = isExternal(detailHref)}
                <div>
                  <dt>{detail.label}</dt>
                  <dd>
                    {#if detailHref}
                      <a
                        href={detailHref}
                        target={detailExternal ? "_blank" : undefined}
                        rel={detailExternal ? "noreferrer" : undefined}
                      >
                        {detail.value}
                      </a>
                    {:else}
                      {detail.value}
                    {/if}
                  </dd>
                </div>
              {/each}
            </dl>
          {:else}
            <p class="empty-detail">No extra fields stored for this record.</p>
          {/if}
        </div>
      </div>
    </Card>
  </div>
{/if}

<style>
  .cards-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1.5rem;
    width: 100%;
  }

  .card_image,
  .card_image img,
  .card_placeholder {
    width: 100%;
    height: 100%;
  }

  .card_image img,
  .card_placeholder {
    object-fit: cover;
  }

  .card_placeholder {
    position: relative;
    background:
      radial-gradient(circle at 52% 20%, hsl(var(--accent) / 0.92), transparent 18%),
      linear-gradient(
        180deg,
        hsl(var(--primary)) 0%,
        hsl(var(--secondary)) 46%,
        hsl(var(--accent)) 100%
      );
  }

  .card_placeholder::before,
  .card_placeholder::after {
    content: "";
    position: absolute;
    inset: auto 0 0 0;
  }

  .card_placeholder::before {
    height: 58%;
    background: linear-gradient(
      180deg,
      hsl(var(--primary) / 0.08),
      hsl(var(--primary) / 0.82)
    );
    clip-path: polygon(0 100%, 0 52%, 10% 44%, 20% 50%, 31% 33%, 42% 47%, 55% 30%, 70% 45%, 84% 31%, 100% 42%, 100% 100%);
  }

  .card_placeholder::after {
    height: 44%;
    background: linear-gradient(
      180deg,
      hsl(var(--secondary) / 0.12),
      hsl(var(--secondary) / 0.78)
    );
    clip-path: polygon(0 100%, 0 68%, 16% 57%, 26% 63%, 37% 54%, 48% 71%, 61% 52%, 75% 61%, 88% 56%, 100% 48%, 100% 100%);
  }

  .card_overlay {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(180deg, rgb(10 14 30 / 0.03) 28%, rgb(10 14 30 / 0.76) 100%),
      radial-gradient(circle at top right, rgb(255 255 255 / 0.14), transparent 30%);
  }

  .card_title {
    position: absolute;
    inset: auto 0 0 0;
    display: grid;
    gap: 0.45rem;
    padding: 1.2rem 1.25rem 1.3rem;
    color: var(--ribbon-foreground);
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.55);
  }

  .card_title p,
  .card_title span {
    margin: 0;
  }

  .card_title p {
    font-size: clamp(1.4rem, 2vw, 2.15rem);
    line-height: 0.98;
    font-weight: 700;
  }

  .card_title span {
    display: -webkit-box;
    overflow: hidden;
    max-width: 28ch;
    font-size: var(--font-size-1);
    line-height: 1.45;
    opacity: 0.92;
    line-clamp: 3;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
  }

  .detail-layer {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: grid;
    place-items: center;
    padding: clamp(1rem, 3vw, 2rem);
    background: rgb(8 12 24 / 0.54);
    backdrop-filter: blur(8px);
  }

  .detail-backdrop {
    appearance: none;
    position: absolute;
    inset: 0;
    border: 0;
    padding: 0;
    cursor: default;
    background: transparent;
  }

  :global(.detail-card) {
    position: relative;
    z-index: 1;
    width: min(64rem, 100%);
    max-height: min(42rem, calc(100dvh - 2rem));
    display: grid;
    gap: 1rem;
    overflow: auto;
    overscroll-behavior: contain;
  }

  :global(body.item-detail-open) {
    overflow: hidden;
  }

  .detail-head {
    display: flex;
    align-items: start;
    justify-content: space-between;
    gap: 1rem;
  }

  .detail-head h3,
  .detail-copy p,
  .empty-detail {
    margin: 0;
  }

  .detail-head h3 {
    margin-top: 0.5rem;
    font-size: 1.25rem;
  }

  .detail-body {
    display: grid;
    grid-template-columns: minmax(12rem, 18rem) minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
  }

  .detail-body.no-image {
    grid-template-columns: 1fr;
  }

  .detail-image {
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: calc(var(--radius) - 0.15rem);
    object-fit: cover;
  }

  .detail-copy {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: 0.6rem;
    margin: 0;
  }

  .detail-grid div {
    min-width: 0;
    padding: 0.75rem;
    border-radius: calc(var(--radius) - 0.15rem);
    background: color-mix(in srgb, var(--component-foreground) 6%, transparent);
  }

  .detail-grid dt {
    margin: 0 0 0.3rem;
    font-size: var(--font-size-0);
    text-transform: uppercase;
    letter-spacing: 0;
    opacity: 0.62;
  }

  .detail-grid dd {
    margin: 0;
    overflow-wrap: anywhere;
    line-height: 1.45;
  }

  .detail-grid a {
    color: inherit;
  }

  .empty-detail {
    opacity: 0.72;
  }

  @media (max-width: 700px) {
    .cards-list {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    :global(.ui-card.tile) {
      aspect-ratio: 1.08 / 1;
    }

    .detail-body {
      grid-template-columns: 1fr;
    }

    .detail-layer {
      place-items: end stretch;
      padding: 0.75rem;
    }

    :global(.detail-card) {
      width: 100%;
      max-height: calc(100dvh - 1.5rem);
    }
  }
</style>
