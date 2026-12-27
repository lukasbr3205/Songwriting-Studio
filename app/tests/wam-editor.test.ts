import assert from "node:assert/strict";
import { test } from "node:test";
import { WamGuiMountController, renderWamSuiteHtml } from "../src/studio/wamUi.ts";
import { renderDeviceChainSection, toggleTrackDeviceBypass } from "../src/studio/deviceChainUi.ts";
import type { Track } from "../src/storage/project.ts";

function host() {
  const children: Element[] = [];
  const element = {
    appendChild(child: Element) { children.push(child); },
    addEventListener() {},
    removeEventListener() {},
    focus() {},
  } as unknown as HTMLElement;
  return { children, element };
}

test("a stale GUI cannot overwrite a reopened editor with the same instance ID", async () => {
  const controller = new WamGuiMountController();
  const first = host(), second = host();
  const stale = {} as Element, current = {} as Element;
  const disposed: Element[] = [];
  const destroyGui = (el: Element) => { disposed.push(el); };
  let resolve!: (el: Element) => void;
  const pending = new Promise<Element>(done => { resolve = done; });
  const old = controller.openGui("fx", first.element, { createGui: () => pending, destroyGui });
  controller.closeAll();
  const next = controller.openGui("fx", first.element, { createGui: () => current, destroyGui });
  controller.reattach("fx", second.element);
  assert.equal((await next).ok, true);
  resolve(stale);
  assert.equal((await old).ok, false);
  assert.equal(first.children.length, 0);
  assert.equal(second.children[0], current);
  assert.equal(disposed[0], stale);
  assert.deepEqual(controller.getMountedIds(), ["fx"]);
  controller.closeAll();
  controller.closeAll();
  assert.equal(disposed.length, 2);
  assert.equal(disposed[1], current);
});

test("a rejected GUI leaves its generic controls available and project text escaped", async () => {
  const controller = new WamGuiMountController();
  const result = await controller.openGui("fx", host().element, {
    createGui: async () => { throw Error("<script>"); },
  });
  assert.equal(result.ok, false);
  assert.deepEqual(controller.getMountedIds(), []);
  const html = renderWamSuiteHtml({
    trackId: "t", catalog: [], activeGuiInstanceId: "fx", guiError: result.error,
    effectSlots: [{ name: "Template", instanceId: "fx", typeId: "wam.example.fx", status: "ready", bypass: false,
      parameters: [{ id: "gain", type: "number", label: "Gain", value: 1.25, max: 2 }] }],
  });
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /value="1.25" aria-label="Gain" data-wam-param="gain"/);
});

test("unsupported browsers disable insertions and preserve missing effects for explicit bypass", () => {
  const html = renderWamSuiteHtml({
    trackId: "t", runtimeSupported: false, effectSlots: [],
    catalog: [{ typeId: "wam.example.fx", name: "FX", vendor: "Example", version: "1", license: "MIT",
      capabilities: ["effect"], supportsEffect: true, supportsInstrument: false, supportsMidi: false, hasGui: true, offlineCapable: false }],
  });
  assert.match(html, /disabled data-wam-action="add-effect"/);
  assert.match(html, /data-wam-runtime-unsupported/);
  const params = { gain: 0.2 };
  const track: Track = {
    id: "t", name: "Keys", kind: "midi", instrument: "piano", clips: [], color: "#eee",
    gainDb: 0, pan: 0, mute: false, solo: false, plugins: [{ typeId: "wam.example.missing", instanceId: "missing", stateVersion: 5, bypass: false, params }],
  };
  assert.match(renderDeviceChainSection("t", track.plugins), /data-plugin-bypass="missing"/);
  assert.ok(toggleTrackDeviceBypass(track, "missing"));
  assert.deepEqual(track.plugins![0].params, params);
  assert.equal(track.plugins![0].stateVersion, 5);
  assert.equal(track.plugins![0].bypass, true);
});
