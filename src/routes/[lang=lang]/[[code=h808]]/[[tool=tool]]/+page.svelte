<script>
  import AreaScrolly from "$lib/AreaScrolly.svelte";
  import { enc } from "$lib/categoryPage";
  import { findCategoryEntry } from "$lib/h808";
  import { TOOLS } from "$lib/tools";
  import { page } from "$app/state";
  import { LOCALES, nameOf, switchLanguagePath, t } from "$lib/i18n";

  let { data } = $props();
  let title = $derived(
    data.tool ? $t(TOOLS[data.tool].key, null, data.title) : $nameOf(findCategoryEntry(enc, data.code)) || data.title
  );
</script>

<svelte:head>
  <title>{data.code ? `${data.code} | ${title}` : "H808E"}</title>
  <!-- the same page in each language, for search engines and link previews -->
  {#each LOCALES as lang (lang)}
    <link rel="alternate" hreflang={lang === "cz" ? "cs" : lang} href={switchLanguagePath(page.url.pathname, lang)} />
  {/each}
</svelte:head>

<AreaScrolly areas={data.areas} code={data.code} tool={data.tool} areaCode={data.areaCode} section={data.section} topic={data.topic} />
