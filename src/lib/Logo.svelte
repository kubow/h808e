<script>
  let { compact = false } = $props();
</script>

<svg class:compact>
  <g>
    <title>Hvezdna encyklopedie</title>
    <path
      stroke="currentColor"
      id="svg_1"
      d="m5.265594,19.37892l9.499847,0l2.935526,-8.767054l2.935527,8.767054l9.499845,0l-7.685523,5.418275l2.935678,8.767054l-7.685527,-5.418423l-7.685525,5.418423l2.935678,-8.767054l-7.685526,-5.418275z"
      stroke-width="1.5"
      fill="var(--component-background)"
    />
    <text
      xml:space="preserve"
      text-anchor="start"
      font-family="Segoe UI, Helvetica Neue, Helvetica, Arial, sans-serif"
      font-size="24"
      id="svg_3"
      y="32.423461"
      x="38.633121"
      fill-opacity="null"
      stroke-opacity="null"
      stroke-width="0"
      stroke="none"
      fill="currentColor">H808E</text
    >
    <path
      stroke="currentColor"
      id="svg_7"
      d="m120.794799,17.921836l6.973613,-6.575118l9.862301,0l6.973613,6.575118l0,9.298738l-6.973613,6.575119l-9.862301,0l-6.973613,-6.575119l0,-9.298738z"
      fill-opacity="null"
      stroke-opacity="null"
      stroke-width="1.5"
      fill="var(--component-background)"
    />
  </g>
  <!-- <text x=10 y=15>H808E</text>
	<text x=1 y=27>(c) Kubow</text> -->
</svg>

<style>
  svg {
    flex: 0 1 auto;
    justify-content: center;
    align-items: center;
    height: 34px;
    color: var(--component-foreground);
  }

  .compact {
    height: 28px;
  }

  text {
    fill: currentColor;
  }
</style>
