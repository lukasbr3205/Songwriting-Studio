import test from "node:test";
import assert from "node:assert/strict";
import { MAX_TRACK_PLUGINS, type Track } from "../src/storage/project.ts";
import { GAIN_DEVICE_TYPE_ID, LEGACY_CHANNEL_STRIP_TYPE_ID } from "../src/audio/plugin/index.ts";
import { addTrackDevice, removeTrackDevice, renderDeviceChainSection, resetTrackDevice,
  setTrackDeviceParam, toggleTrackDeviceBypass } from "../src/studio/deviceChainUi.ts";
import { renderProFxRack } from "../src/studio/ampRackUi.ts";

const makeTrack = (): Track => ({
  id:"keys", name:"Keys", kind:"midi", instrument:"piano", clips:[],
  gainDb:0, pan:0, mute:false, solo:false,
});

test("unsupported versions and legacy metadata have no editable insert controls", () => {
  const t = makeTrack();
  const gain = addTrackDevice(t, GAIN_DEVICE_TYPE_ID);
  gain.stateVersion += 1;
  gain.params = { future:"custom", gainDb:-2 };
  t.plugins!.push({...gain, instanceId:"metadata", stateVersion:1,
    typeId:LEGACY_CHANNEL_STRIP_TYPE_ID, params:{}});
  const original = structuredClone(t.plugins);
  for (const {instanceId} of original!) {
    assert.equal(setTrackDeviceParam(t,instanceId,"gainDb",3),false);
    assert.equal(toggleTrackDeviceBypass(t,instanceId),false);
    assert.equal(resetTrackDevice(t,instanceId),false);
  }
  assert.deepEqual(t.plugins,original);
  const html = renderDeviceChainSection(t.id,t.plugins);
  assert.doesNotMatch(html,/data-plugin-(param|bypass|reset)=/);
  assert.equal(html.match(/data-plugin-unavailable="true"/g)?.length,2);
  assert.equal(removeTrackDevice(t,gain.instanceId),true);
  assert.equal(t.plugins!.length,1);
});

test("slot limits are visible and malformed edits cannot change the saved gain", () => {
  const t = makeTrack();
  for (let i=0;i<MAX_TRACK_PLUGINS;i++) addTrackDevice(t,GAIN_DEVICE_TYPE_ID);
  assert.throws(()=>addTrackDevice(t,GAIN_DEVICE_TYPE_ID),/limit/);
  assert.match(renderDeviceChainSection(t.id,t.plugins),/disabled title="Insert limit reached"/);
  const slot = t.plugins![0];
  for (const bad of [Infinity, NaN, "2", true]) {
    assert.equal(setTrackDeviceParam(t,slot.instanceId,"gainDb",bad),false);
  }
  assert.equal(slot.params.gainDb,0);
  assert.equal(setTrackDeviceParam(t,slot.instanceId,"gainDb",42),true);
  assert.equal(t.plugins![0].params.gainDb,12);
  assert.equal(t.plugins![1].params.gainDb,0);
});

test("strip summary includes active devices and reflects track-wide bypass", () => {
  const t = makeTrack();
  addTrackDevice(t,GAIN_DEVICE_TYPE_ID);
  const second = addTrackDevice(t,GAIN_DEVICE_TYPE_ID);
  toggleTrackDeviceBypass(t,second.instanceId);
  const rack = (off=false)=>renderProFxRack(t.id,t.name,{},true,false,t.plugins,off);
  assert.match(rack(),/>1 active</);
  assert.match(rack(true),/>Rack bypassed</);
});
