<script>
  // atempt to pre-render not good
  import "../app.css";
  import { fade, fly } from "svelte/transition";
  import { onNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { untrack } from "svelte";
  import { LOCALES, STORAGE_KEY, link, locale, switchLanguagePath, t } from "$lib/i18n";
  import { TOOLS, toolHref } from "$lib/tools";
  import Icon from "$lib/tools/Icon.svelte";
  // Menu items components
  import Clock from "$lib/Clock.svelte"; //TODO: Clock na small zobrazit jako ikonu hodin
  import Burger from "$lib/Burger.svelte"; //Burger zustane porad stejny
  import Search from "$lib/Search.svelte";
  import Logo from "$lib/Logo.svelte";
  import Moon from "$lib/Moon.svelte";

  let { children, data } = $props();

  // The language is part of the address (/cz/…, /en/…). Set it before anything renders
  // (prerender and first paint), then follow client-side navigation.
  locale.set(untrack(() => data.lang));
  $effect.pre(() => {
    locale.set(data.lang);
  });
  // remember it for the root chooser (/) of the next visit
  $effect(() => {
    if (!page.params.lang) return;
    try {
      localStorage.setItem(STORAGE_KEY, page.params.lang);
    } catch {
      // blocked storage: the chooser falls back to the browser language
    }
  });

  //export const prerender = true;
  // experiment
  let cfg = {
    lang: "",
    logo: true,
    search: "", // active searched value (will be dict with latest searched values)
    side: false, // this will be the open variable
    width: 0,
  };

  let open = $state(false); // side menu
  let pwd = ""; // password protected - not active for now
  let searchQuery = ""; // active searched value (will be dict with latest searched values)
  // every interactive tool, in the order of its 72x topic
  const toolList = Object.values(TOOLS).sort((a, b) => a.code.localeCompare(b.code));
  const FLAG_LABELS = { cz: "Čeština", en: "English" };

  // prerendered files get <html lang> from src/hooks.server.js; this follows client navigation
  $effect(() => {
    document.documentElement.lang = $locale === "cz" ? "cs" : $locale;
  });
  // https://nicobachner.com/sveltekit-theme-switch

  function handleSubmit() {
    if (!searchQuery) return;
    console.log(searchQuery);
  }
  /**
   * @param {any} event
   */
  function tgl(event) {
    open = !open;
    console.log(event);
  }

  function close_menu() {
    open = false;
  }
  /**
   * @param {{ preventDefault: () => void; }} event
   */
  function tgl_pwd(event) {
    if (pwd == "astrolab") {
      open = !open;
      return true;
    } else {
      alert("Prosim zadejte heslo ");
      event.preventDefault();
      return false;
    }
  }
  let themeControls = $state([
    { label: "Menu bg", property: "--menu-background", value: "#1d5f8a" },
    { label: "Menu text", property: "--menu-foreground", value: "#f8fafc" },
    { label: "Ribbon bg", property: "--ribbon-background", value: "#1d2738" },
    { label: "Ribbon text", property: "--ribbon-foreground", value: "#f8fafc" },
    { label: "Panel bg", property: "--component-background", value: "#ffffff" },
    { label: "Panel text", property: "--component-foreground", value: "#111827" },
  ]);

  function switch_mode() {
    document.documentElement.classList.toggle("dark");
  }

  /**
   * @param {{ target: { value: string; }; }} event
   * @param {{ property: string; value: string; }} control
   */
  function select_theme_color(event, control) {
    control.value = event.target.value;
    document.documentElement.style.setProperty(control.property, control.value);
    close_menu();
  }

  onNavigate((navigation) => {
    if (!document.startViewTransition) return;

    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });

</script>

<div class="app-shell">
  <!-- Top menu functions -->
  <header id="menu">
    <div class="menu-left"><Burger bind:open /></div>
    <div class="f-search"><Search /></div>
    <div class="menu-right">
      <div class="f-none"><Moon /></div>
      <div class="f-none"><Clock /></div>
    </div>
  </header>
  {#if open}
    <aside class:open in:fly={{ x: -200, duration: 1000 }} out:fade>
      <nav>
        <a class="menu-logo" href={$link("/")} onclick={close_menu} aria-label="H808E home">
          <Logo />
        </a>
        <p class="menu-heading">{$t("tool_list")}</p>
        <ul class="tool-list">
          {#each toolList as tool (tool.app)}
            {@const href = $link(toolHref(tool.app))}
            <li>
              <a {href} class:active={page.url.pathname === href} onclick={close_menu}>
                <Icon name={tool.app} size={18} />
                <span>{$t(tool.key, null, tool.name)}</span>
              </a>
            </li>
          {/each}
        </ul>
        <div class="theme-panel" aria-label="Theme controls">
          <div class="lang-switch" role="group" aria-label={$t("language_switch")}>
            {#each LOCALES as code (code)}
              <!-- the same page in the other language: a plain link, as the language lives in the address -->
              <a
                href={switchLanguagePath(page.url.pathname, code)}
                class:on={$locale === code}
                aria-current={$locale === code ? "true" : undefined}
                hreflang={code === "cz" ? "cs" : code}
                lang={code === "cz" ? "cs" : code}
                onclick={close_menu}
              >
                <svg class="flag" viewBox="0 0 30 20" aria-hidden="true">
                  {#if code === "cz"}
                    <rect width="30" height="10" fill="#fff" />
                    <rect y="10" width="30" height="10" fill="#d7141a" />
                    <path d="M0 0 15 10 0 20z" fill="#11457e" />
                  {:else}
                    <rect width="30" height="20" fill="#012169" />
                    <path d="M0 0 30 20M30 0 0 20" stroke="#fff" stroke-width="4" />
                    <path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" stroke-width="1.6" />
                    <path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6" />
                    <path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4" />
                  {/if}
                </svg>
                {FLAG_LABELS[code]}
              </a>
            {/each}
          </div>
          <button
            type="button"
            onclick={() => {
              switch_mode();
              close_menu();
            }}
          >
            Mode
          </button>
          <div class="theme-controls">
            {#each themeControls as control}
              <label>
                <span>{control.label}</span>
                <input
                  type="color"
                  bind:value={control.value}
                  onchange={(event) => select_theme_color(event, control)}
                />
              </label>
            {/each}
          </div>
        </div>
      </nav>
    </aside>
  {/if}
  <!-- This is where the page will be rendered -->
  {@render children()}
</div>

<style>
  .app-shell {
    background-color: hsl(var(--background));
    min-height: 100vh;
  }
  .f-search {
    display: flex;
    justify-content: center;
    min-width: 0;
    padding: 0 0.75rem;
  }
  .menu-left {
    display: flex;
    justify-content: flex-start;
  }
  .menu-right {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 0.5rem;
    min-width: 11.5rem;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: min(22rem, calc(100vw - 2rem));
    margin: 0;
    padding: 1rem;
    font-size: var(--font-size-2);
  }
  .menu-logo {
    display: flex;
    justify-content: center;
    width: 100%;
    padding: 1rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--menu-background) 9%, transparent);
  }
  aside {
    position: absolute;
    top: var(--header-height);
    background-color: var(--component-background);
    color: var(--component-foreground);
    border-right: 1px solid var(--border-subtle);
    box-shadow: 0 18px 42px rgb(15 23 42 / 0.18);
    left: -100%;
    z-index: 11;
  }

  a {
    color: inherit;
    background-color: transparent;
    text-decoration: none;
    padding: 0.8rem 0.9rem;
    border-radius: var(--radius);
  }

  a:hover,
  a:focus {
    background-color: hsl(var(--accent) / 0.16);
    cursor: pointer;
  }
  a.active {
    color: var(--menu-foreground);
    background-color: var(--menu-background);
  }
  #menu {
    gap: 0.75rem;
  }
  .open {
    left: 0;
  }
  button {
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    padding: 0.55rem 0.75rem;
    color: var(--component-foreground);
    background: var(--component-background);
    cursor: pointer;
  }
  #menu {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    background: var(--menu-background);
    padding: 0 0.5rem;
    margin: 0;
    min-height: var(--header-height);
    color: var(--menu-foreground);
  }

  .menu-heading {
    margin: 0.25rem 0 0;
    color: color-mix(in srgb, var(--component-foreground) 62%, transparent);
    font-size: var(--font-size-0);
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .tool-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tool-list a {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    padding: 0.6rem 0.7rem;
    font-size: var(--font-size-1);
  }

  .tool-list span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .lang-switch {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .lang-switch a {
    border: 1px solid var(--border-subtle);
    padding: 0.55rem 0.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .lang-switch a.on {
    color: var(--menu-foreground);
    background: var(--menu-background);
    border-color: var(--menu-background);
  }

  .flag {
    width: 1.5rem;
    height: 1rem;
    flex: none;
    border-radius: 2px;
    box-shadow: 0 0 0 1px rgb(0 0 0 / 0.15);
  }

  .theme-panel,
  .theme-controls {
    display: grid;
    gap: 0.75rem;
  }

  .theme-panel {
    padding-top: 0.75rem;
    border-top: 1px solid var(--border-subtle);
  }

  .theme-controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .theme-controls label {
    display: grid;
    gap: 0.35rem;
    font-size: var(--font-size-0);
    color: color-mix(in srgb, var(--component-foreground) 72%, transparent);
  }

  .theme-controls input {
    width: 100%;
    height: 2.25rem;
    padding: 0.2rem;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    background: transparent;
  }

  .f-none {
    flex: none;
    background: transparent;
  }

  @media (max-width: 720px) {
    .menu-right {
      min-width: auto;
      gap: 0.25rem;
    }

    #menu {
      grid-template-columns: auto minmax(0, 1fr) auto;
      padding: 0 0.25rem;
    }
  }
</style>
