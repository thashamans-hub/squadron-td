import { UI } from './ui.js';

window.addEventListener('DOMContentLoaded',()=>{
  UI.init();
  // expose for debugging / inspection of the authoritative simulation state
  window.Squadron={UI};
});
