<script>
  import { onMount } from "svelte";
  import { base } from "$app/paths";

  const PAGE_SIZE = 50;
  let records = $state.raw([]);
  let query = $state("");
  let page = $state(0);
  let status = $state("loading");

  function normalize(value) {
    return value.toLocaleLowerCase("cs").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  onMount(() => {
    const controller = new AbortController();
    fetch(`${base}/query/n547_cz_location.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Locality data unavailable");
        return response.json();
      })
      .then((localities) => {
        records = localities.map((item) => ({
          ...item,
          search: normalize([item.NAZOBCE, item.NAZCOBCE, item.NAZOKRESU, item.NAZPOST, item.PSC].join(" ")),
        }));
        status = "ready";
      })
      .catch(() => {
        if (!controller.signal.aborted) status = "error";
      });
    return () => controller.abort();
  });

  let terms = $derived(normalize(query.trim().replace(/(\d{3})\s+(\d{2})\b/g, "$1$2")).split(/\s+/));
  let filtered = $derived(records.filter((item) => terms.every((term) => item.search.includes(term))));
  let visible = $derived(filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));

  function postalCode(value) {
    return String(value).padStart(5, "0").replace(/^(\d{3})(\d{2})$/, "$1 $2");
  }
</script>

<section class="directory" aria-labelledby="localities-heading">
  <h2 id="localities-heading">České obce a jejich části</h2>

  {#if status === "loading"}
    <p role="status">Načítám seznam lokalit…</p>
  {:else if status === "error"}
    <p role="status">Seznam lokalit se nepodařilo načíst. Zkuste stránku znovu načíst.</p>
  {:else}
    <label>
      Název obce, okres, pošta nebo PSČ
      <input type="search" bind:value={query} oninput={() => (page = 0)} />
    </label>

    {#if visible.length}
      <p aria-live="polite">
        {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + visible.length} z {filtered.length}
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Obec</th><th>Část obce</th><th>Okres</th><th>Pošta</th><th>PSČ</th></tr>
          </thead>
          <tbody>
            {#each visible as item}
              <tr>
                <td>{item.NAZOBCE}</td><td>{item.NAZCOBCE}</td><td>{item.NAZOKRESU}</td>
                <td>{item.NAZPOST}</td><td>{postalCode(item.PSC)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <nav aria-label="Stránky seznamu lokalit">
        <button type="button" disabled={page === 0} onclick={() => page--}>Předchozí</button>
        <button type="button" disabled={(page + 1) * PAGE_SIZE >= filtered.length} onclick={() => page++}>Další</button>
      </nav>
    {:else}
      <p role="status">Žádná odpovídající lokalita.</p>
    {/if}
  {/if}
</section>

<style>
  .directory { margin-block-end: 1.5rem; }
  label { display: grid; gap: 0.4rem; max-width: 32rem; }
  input, button { font: inherit; padding: 0.45rem 0.7rem; }
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 0.45rem 0.7rem; text-align: left; border-bottom: 1px solid currentColor; }
  td:last-child { white-space: nowrap; }
  nav { display: flex; gap: 0.6rem; margin-top: 0.7rem; }
</style>
