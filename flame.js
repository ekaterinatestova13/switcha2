// Both ends of the night share a wick and a pixel shader.
function makeFlame(){
  function ramp(value, from, to) {
    const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return x * x * (3 - 2 * x);
  }

  function halo(ctx, x, y, radius, alpha) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, 'rgba(255,249,193,' + alpha + ')');
    halo.addColorStop(.15, 'rgba(255,197,92,' + alpha * .65 + ')');
    halo.addColorStop(1, 'rgba(255,118,35,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const fire = document.createElement('canvas');
  fire.width=84;
  fire.height=126;
  const flame=fire.getContext('2d');
  const pixels=flame.createImageData(fire.width,fire.height);
  return function paintFlame(ctx,t,grow) {
    if(grow<=0)return;
    const wind = Math.sin(t*3.4) + .55*Math.cos(t*7.7) + .24*Math.sin(t*15.3);
    const height = (94 + 4*Math.sin(t*8) + 3*wind)*grow;
    ctx.save();

    halo(ctx,0,-height*.35,170*grow+12,.37+.04*wind);
    halo(ctx,0,-height*.24,67*grow+14,.58);
    // Evaluate the hot centre and translucent cooler rim together so there
    // are no nested outlines, even at the closest camera position.
    const rgba=pixels.data;
    rgba.fill(0);
    for(let row=0; row<126; row++) {
      const z=(112-row)/(height+12);
      if(z<=0 || z>=1) continue;
      const centre=42+grow*z*z*(wind*7+4*Math.sin(z*5-t*4));
      const radius=grow*38*Math.pow(z,.42)*Math.pow(1-z,1.14);
      const blue=1-ramp(z,.04,.22);
      const fade=ramp(z,0,.12)*(1-ramp(z,.84,1));
      for(let col=0; col<84; col++) {
        const d=Math.abs(col-centre)/radius;
        const hot=1-ramp(d+.66*z,.53,1.32);
        const edge=1-ramp(d,.68,1.4);
        const k=(row*84+col)*4;
        rgba[k]=255-132*blue;
        rgba[k+1]=133+122*hot-68*blue;
        rgba[k+2]=36+188*hot+58*blue;
        rgba[k+3]=255*edge*fade*(1-.63*blue);
      }
    }
    flame.putImageData(pixels,0,0);
    ctx.drawImage(fire,-42,-100);
    ctx.restore();
  };

}
