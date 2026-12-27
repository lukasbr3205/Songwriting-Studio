// Adapted from WamExampleTemplate (MIT). Keep the module's custom element and
// use labelled native controls without a second MIDI manager or global widgets.
export default class WamExampleTemplateHTMLElement extends HTMLElement {
  constructor(plugin) {
    super();
    this.node = plugin.audioNode;
    this.events = new AbortController();
    const { signal } = this.events;
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; color: #f8f5ef; font: 14px/1.6 system-ui; }
        section { display: grid; gap: 12px; padding: 12px; max-width: 32rem; margin: auto; }
        label, div { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
        input { accent-color: #efb78e; min-width: 0; margin: 0; }
        input[type=range] { flex: 1; min-width: 60px; }
        output { font-variant-numeric: tabular-nums; }
        div { justify-content: space-between; }
        button { padding: 8px 12px; border: 0; background: #efb78e; color: #231916; border-radius: 6px; }
        :focus-visible { outline: 2px solid white; outline-offset: 3px; }
      </style>
      <section aria-label="WamExampleTemplate">
        <label>Gain <input id="gain-control" type="range" min="0" max="2" step="0.01"><output for="gain-control"></output></label>
        <div><label><input id="bypass-control" type="checkbox"> Bypass</label>
        <button id="trigger-control" type="button">Test note</button></div>
      </section>`;
    const gain = root.querySelector('#gain-control');
    const display = root.querySelector('output');
    const bypass = root.querySelector('#bypass-control');
    const sync = ({ id, value }) => {
      if (id === 'gain') {
        gain.value = String(value);
        display.value = Number(value).toFixed(2);
      } else if (id === 'bypass') bypass.checked = Boolean(value);
    };
    this.node.gui = this;
    this.node.addEventListener('wam-automation', e => sync(e.detail.data), { signal });
    this.node.getParameterValues().then(values => {
      if (!signal.aborted) Object.values(values).forEach(sync);
    });
    const set = (id, value) => this.node.setParameterValues({ [id]: { id, value, normalized: false } });
    gain.addEventListener('input', () => {
      display.value = gain.valueAsNumber.toFixed(2);
      set('gain', gain.valueAsNumber);
    }, { signal });
    bypass.addEventListener('change', () => set('bypass', Number(bypass.checked)), { signal });
    root.querySelector('button').addEventListener('click', () => {
      const time = plugin.audioContext.currentTime;
      this.node.scheduleEvents(
        { type: 'wam-midi', time, data: { bytes: [0x9f, 69, 48] } },
        { type: 'wam-midi', time: time + 0.25, data: { bytes: [0x8f, 69, 0] } },
      );
    }, { signal });
  }

  destroy() {
    if (this.events.signal.aborted) return;
    this.events.abort();
    if (this.node._gui === this) this.node.gui = null;
    this.remove();
  }
}

if (!customElements.get('wam-example-template')) {
  customElements.define('wam-example-template', WamExampleTemplateHTMLElement);
}
