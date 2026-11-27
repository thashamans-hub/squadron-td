/* ============================================================
   Isometric 2.5D projection — supplied original implementation.
   Matches the tilted SC2 platform floor (~26.5° tilt + perspective).
   World-space equivalent of canvas.width/height is 1000×600.
   ============================================================ */

export const ISO_CONFIG = {
  originXRatio: 0.48,
  originYRatio: 0.44,
  tileW: 54,
  tileH: 31,
  cols: 8,
  rows: 10
};

/* Buildable cells of the raised octagonal platform (1 = buildable). */
export const GRID_MASK = [
  [0,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,0,0]
];

export function gridToScreen(col,row,w=1000,h=600){
  const cx=w*ISO_CONFIG.originXRatio;
  const cy=h*ISO_CONFIG.originYRatio;
  const relC=col-ISO_CONFIG.cols/2;
  const relR=row-ISO_CONFIG.rows/2;
  const isoX=(relC-relR)*(ISO_CONFIG.tileW*0.5);
  const isoY=(relC+relR)*(ISO_CONFIG.tileH*0.5);
  return {x:cx+isoX,y:cy+isoY};
}

export function getCellCenter(col,row,w=1000,h=600){
  return gridToScreen(col+0.5,row+0.5,w,h);
}

export function screenToGrid(mx,my,w=1000,h=600){
  const cx=w*ISO_CONFIG.originXRatio;
  const cy=h*ISO_CONFIG.originYRatio;
  const dx=mx-cx, dy=my-cy;
  const halfW=ISO_CONFIG.tileW*0.5;
  const halfH=ISO_CONFIG.tileH*0.5;
  const relC=(dx/halfW+dy/halfH)*0.5;
  const relR=(dy/halfH-dx/halfW)*0.5;
  const col=Math.floor(relC+ISO_CONFIG.cols/2);
  const row=Math.floor(relR+ISO_CONFIG.rows/2);
  if(row>=0&&row<ISO_CONFIG.rows&&col>=0&&col<ISO_CONFIG.cols&&GRID_MASK[row][col]===1)
    return {col,row};
  return null;
}
