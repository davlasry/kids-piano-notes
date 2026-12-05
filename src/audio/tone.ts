// Deep imports on purpose: tone's index evaluates `getContext()` at load (deprecated Transport/Destination
// constants), creating an AudioContext before any gesture. These paths create it only when unlock() asks.
import './toneSilence';
import 'tone/build/esm/core/clock/Transport.js';
import 'tone/build/esm/core/context/Destination.js';
import 'tone/build/esm/core/util/Draw.js';

export { getContext, start } from 'tone/build/esm/core/Global.js';
export { Frequency } from 'tone/build/esm/core/type/Frequency.js';
export { Sampler } from 'tone/build/esm/instrument/Sampler.js';
export { PolySynth } from 'tone/build/esm/instrument/PolySynth.js';
export { FMSynth } from 'tone/build/esm/instrument/FMSynth.js';
export { MonoSynth } from 'tone/build/esm/instrument/MonoSynth.js';
export { NoiseSynth } from 'tone/build/esm/instrument/NoiseSynth.js';
export { Filter } from 'tone/build/esm/component/filter/Filter.js';
export { Part } from 'tone/build/esm/event/Part.js';
