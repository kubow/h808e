<script>
	// ENUMS
	const TYPE_DOLLAR = 'dollar';
	const TYPE_PERCENT = 'percent';
	const TYPE_YEAR = 'years';
	const TYPE_OPTIONS = 'option';

	// PROPS
	let {
		value = $bindable(0),
		placeholder = '',
		type = '',
		decimals = 0,
		step = '',
		options = [],
		min = 0,
	} = $props();

	function round (n) {
		return Math.round( n * Math.pow(10,decimals) ) / Math.pow(10,decimals); 
	}

	function onKeydown(e) {
		if (e.code === 'ArrowUp') {
			if(e.shiftKey) {
				value = parseFloat(value) + parseFloat(step * 10)
			}else {
				value = parseFloat(value) + parseFloat(step)
			}
			value = round(value)
			e.preventDefault();
		}
		if (e.code === 'ArrowDown') {
			if(e.shiftKey) {
				value = parseFloat(value) - parseFloat(step * 10)
			}else {
				value = parseFloat(value) - parseFloat(step)
			}
			value = Math.max(min, value)
			value = round(value)
			e.preventDefault();
		}
	}
</script>

<style>
  .wrapper {
    width: 35%;
    display: flex;
  }
  input,
  select {
    display: inline-block;
    box-sizing: content-box;
    width: 100%;
    font-size: var(--font-size-2);
    font-family: var(--font-sans);
    padding: 0.55rem 0.65rem;
    border: 1px solid var(--border-subtle);
    background: var(--component-background);
    outline: none;
    border-radius: var(--radius);
    color: var(--component-foreground);
  }
  input:active,
  input:focus,
  select:active,
  select:focus {
    border-color: color-mix(in srgb, var(--menu-background) 42%, var(--border-subtle));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--menu-background) 14%, transparent);
  }
  select option {
    background: var(--component-background);
    color: var(--component-foreground);
  }
  select option:active,
  select option:hover,
  select option:focus {
    background: color-mix(in srgb, var(--menu-background) 16%, var(--component-background));
  }
</style>

<div class="wrapper">
  {#if type !== TYPE_OPTIONS}
    {#if type === TYPE_DOLLAR}
      <span>$</span>
    {/if}
    <input {placeholder} bind:value onkeydown={e => onKeydown(e)} />
    {#if type === TYPE_PERCENT}
      <span>%</span>
    {/if}
    {#if type === TYPE_YEAR}
      <span>Years</span>
    {/if}
  {:else}
    <select bind:value onkeydown={e => onKeydown(e)}>
      {#each options as option}
        <option value={option.value}>{option.title}</option>
      {/each}
    </select>
  {/if}
</div>
