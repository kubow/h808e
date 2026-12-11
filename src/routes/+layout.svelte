<script>
  // atempt to pre-render not good
  import "../app.css";
  import { onMount } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { onNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { findLocaleMatch } from "$lib/stores"; // localization will be once the layout done
  import language from "$lib/store/language.json";
  // Menu items components
  import Clock from "$lib/Clock.svelte"; //TODO: Clock na small zobrazit jako ikonu hodin
  import Burger from "$lib/Burger.svelte"; //Burger zustane porad stejny
  import Search from "$lib/Search.svelte";
  import Logo from "$lib/Logo.svelte";
  import Moon from "$lib/Moon.svelte";

  let { children } = $props();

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
  let lang = $state({});
  /**
   * @type {{ href: string; name: any; }[]}
   */
  let routes = $state();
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
  /**
   * @param {any} dataset
   */
  function translate(dataset, change = "") {
    let result = {};
    let lang = "";
    if (change) {
      lang = change;
    } else {
      lang = findLocaleMatch();
    }
    if (lang == "cz") {
      for (let entry of dataset) {
        result[entry["field_name"]] = entry["val_cz"];
      }
    } else if (lang == "en") {
      for (let entry of dataset) {
        result[entry["field_name"]] = entry["val_en"];
      }
    } else {
      console.log("no other language: " + lang);
    }
    return result;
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

  onMount(async () => {
    lang = await translate(language, "cz");
    // this will be transferred from enc.json
    // console.log(lang);
    routes = [
      { href: "/", name: lang.home },
      { href: "/400", name: "400 Příroda" },
      { href: "/500", name: "500 Člověk" },
      { href: "/600", name: "600 Vědy" },
      { href: "/700", name: "700 Technologie" },
      { href: "/720", name: "720 Nástroje" },
    ];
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
      {#await lang}
        <p>waiting for content...</p>
      {:then lang}
        <!-- Main menu items aka routes list -->
        <nav>
          <a class="menu-logo" href="/" onclick={close_menu} aria-label="H808E home">
            <Logo />
          </a>
          {#each routes as route}
            <a
              href={route.href}
              class:text-blue-300={route.href !== page.route.id}
              class:active={route.href === page.route.id}
              onclick={close_menu}
            >
              {route.name}
            </a>
          {/each}
          <div class="theme-panel" aria-label="Theme controls">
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
      {:catch error}
        <p>oooo</p>
      {/await}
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
