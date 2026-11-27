import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {
  innerWidth:1200,
  devicePixelRatio:1,
  matchMedia:() => ({ matches:false })
};
const R = await import('../src/render.js');

test('canvas backing store is only reallocated when dimensions change', () => {
  let width = 0, height = 0, resizes = 0;
  const canvas = {
    get width(){ return width; }, set width(v){ resizes++; width = v; },
    get height(){ return height; }, set height(v){ resizes++; height = v; },
    getBoundingClientRect:() => ({ width:500, height:300 }),
    getContext:() => ({ setTransform(){} })
  };
  R.setupCanvas(canvas);
  assert.equal(width, 500);
  assert.equal(height, 300);
  assert.equal(resizes, 2);
  R.setupCanvas(canvas);
  R.setupCanvas(canvas);
  assert.equal(resizes, 2, 'repeat renders must not resize the canvas');
});

test('view scale stays positive on narrow screens', () => {
  window.innerWidth = 500;
  const view = R.getView(500, 300);
  assert.ok(view.s > 0, 'scale must never be negative');
  assert.ok(Number.isFinite(view.ox) && Number.isFinite(view.oy));
  window.innerWidth = 1200;
  const wide = R.getView(1000, 600);
  assert.ok(wide.s > view.s);
});
