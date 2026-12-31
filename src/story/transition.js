import {spring} from '../motion/scene.js';
import {clamp} from '../motion/data.js';

// Collapse to zero before changing steps. Only a settled chart has a scale.
export function transition(strength){
  const t=clamp(strength/.85);
  return {grow:spring(t)*t*(2-t),labelOpacity:clamp((strength-.85)/.15)};
}
