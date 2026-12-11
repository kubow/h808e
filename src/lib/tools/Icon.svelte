<script>
  /** Line icons for the popup's view switch (text, list and the tools). */
  let { name, size = 18 } = $props();

  const PATHS = {
    text: "M5 6h14M5 10h14M5 14h14M5 18h9",
    list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    time: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2",
    calc: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01",
    planets: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M3 12c0-2.5 4-4.5 9-4.5s9 2 9 4.5s-4 4.5-9 4.5s-9-2-9-4.5",
    astro: "M3 20h18M4 16l4-5l4 3l4-7l4 4",
    map: "M3 6l6-2l6 2l6-2v14l-6 2l-6-2l-6 2zM9 4v14M15 6v14",
    "qr-code": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
    color: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6c0-.9-.7-1.3-.7-2.1c0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.8-9-8.8M7.5 11h.01M10 7h.01M15 7.5h.01",
    whiteboard: "M4 20l4-1l10-10l-3-3L5 16zM14 7l3 3",
  };
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
><path d={PATHS[name] ?? PATHS.text} /></svg>
