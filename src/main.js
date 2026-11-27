import { UI } from './ui.js';
import { DH } from './dh.js';

window.addEventListener('DOMContentLoaded',()=>{
  UI.init();
  // expose for debugging / inspection of the authoritative simulation state
  window.Squadron={UI,DH};
});
