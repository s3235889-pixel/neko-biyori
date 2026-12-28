'use strict';
(() => {
  // Light is anchored to the room, independent of the camera, facing
  // direction and pose. Coordinates are the photo's original pixels.
  const sat = t => Math.max(0, Math.min(1, t));
  const falloff = (x, y) => Math.exp(-x*x - y*y);
  const left = [[126,86,.54],[321,92,.75],[501,99,.61],[699,76,.56],
    [913,64,.43],[1043,53,.47],[1270,84,.28],[1620,110,.15],[1936,120,.12]];
  const right = [[2960,122,.15],[3130,92,.29],[3300,88,.47],[3448,64,.55],
    [3571,74,.66],[3740,88,.72],[3900,82,.62]];

  // Store the window pattern once. Linear interpolation keeps slow motion
  // continuous without evaluating every beam at every stop of every frame.
  function windowMap(beams) {
    const map = new Float32Array(4401);
    for (const [center,width,power] of beams) {
      const r = Math.ceil(width*2);
      for (let i = -r; i <= r; i++) map[center+i] += power*Math.exp(-2*i*i/(width*width));
    }
    return map;
  }
  const living = windowMap(left), bedroom = windowMap(right);
  function ray(map, u) {
    if (u < 0 || u >= map.length-1) return 0;
    const i = Math.floor(u);
    return map[i] + (map[i+1]-map[i])*(u-i);
  }

  function sample(x,y,sky,air=0) {
    const night = sky.night, dusk = sky.dusk;
    const bed = x > 2220;
    const map = bed ? bedroom : living;
    const slope = bed ? -.58 : .67;
    const u = x - slope*(y-(bed ? 440 : 386));
    const pool = (cx,cy,w,h) => falloff((x-cx)/w,(y-cy)/h);
    const windowLight = pool(462,409,786,540) + pool(3730,446,617,457);
    // Furniture screens direct light at its base, not on the cushion/top.
    const cover = sat(.69*pool(1390,425,169,47) + .44*pool(1060,392,237,46)
      + .57*pool(2960,423,320,49) + .48*pool(1860,395,118,88)
      + .73*pool(2450,417,225,140) + .44*pool(2209,424,70,158)) * (1-sat(air/124));
    // The partition blocks both sets of panes. Ease both sides to zero
    // before changing projections so a crossing never flips the shadow.
    const side = Math.tanh((2220-x)/144);
    const pane = (1-.84*night)*(1-.76*cover)*side*side;
    const diffuse = .09 + windowLight*.39;
    const windowLevel = (diffuse + ray(map,u))*pane + night*.19*windowLight;
    const power = (.05+.56*dusk+.95*night)*(1-.70*cover);
    const lamp = power*pool(1490,353,359,266);
    const passage = (.16+.27*dusk+.51*night)*pool(2014,350,133,171);
    const bedside = power*pool(3325,361,319,242);
    const amber = lamp + passage + bedside;
    const level = sat(windowLevel + amber);
    // The sign is the direction of the cast shadow. Opposing light
    // sources cancel gently as the cat crosses a lamp's centre line.
    const direction = windowLevel*side
      + lamp*Math.tanh((x-1526)/115) + passage*Math.tanh((x-2028)/100)
      + bedside*Math.tanh((x-3352)/106);
    const cast = .55*Math.tanh(direction*1.95);
    return {level,cast,map,slope,u,pane,windowLight,cover,amber};
  }

  // The caller sets source-atop on an isolated, already oriented frame.
  // Keeping its coverage unchanged avoids halos and preserves fine hairs.
  function tint(ink,w,x,y,n,base,sky,cat) {
    const air = Math.max(0,cat.lift || 0);
    const {map,u,pane,windowLight,cover,amber,cast} = sample(x,y,sky,air);
    const {night,dusk} = sky;
    function wash(g) {
      ink.fillStyle = g;
      ink.fillRect(0,0,w,w);
    }
    const rgba = (c,a) => 'rgba('+c+','+sat(a).toFixed(3)+')';
    const cool = night*(1-sat(amber));
    const shade = [15-5*cool,15+4*cool,23+20*cool].map(Math.round).join(',');
    const warmth = sat(dusk*.72 + amber);
    const glow = [255, Math.round(239 - 54*warmth), Math.round(198 - 84*warmth)].join(',');
    // Project the same diagonal bands that fall on the floor up the coat.
    // A gradient perpendicular to the bands spans all four tile corners.
    // The bands fade under the lintel. Rotate the projection smoothly
    // there to keep the door shadow still as the light changes sides.
    const blend = sat((x-2100)/240);
    const s = .67 - 1.25*blend*blend*(3-2*blend);
    const span = 1+Math.abs(s), reach = span/(1+s*s);
    const start = s > 0 ? 1 : 0;
    const bands = ink.createLinearGradient(0,w*start,w*reach,w*(start-s*reach));
    const u0 = u + n*(s*(base-start)-.5) + s*air;
    const ambient = .222 + .124*cover - .143*windowLight - .20*amber
      + night*(.114-.09*windowLight)*(1-sat(amber));
    for (let i=0; i<=20; i++) {
      const t = i/20;
      const beam = pane*ray(map,u0 + n*span*t);
      const shadow = ambient - beam*.29;
      bands.addColorStop(t,shadow >= 0 ? rgba(shade,shadow) : rgba(glow,-shadow*.72));
    }
    wash(bands);
    // The jamb casts a narrow diagonal across the coat before the whole
    // body enters the wardrobe shade. Its angle stays fixed to the post.
    if(Math.abs(x-2207)<n*.7+149){
      const slope=.13, length=1.13/(1+slope*slope);
      const jamb=ink.createLinearGradient(0,0,w*length,w*length*slope);
      const start=x-n*.5+slope*(y-air-435-base*n);
      for(let i=0;i<=16;i++){
        const d=(start+n*1.13*i/16-2207)/55;
        jamb.addColorStop(i/16,rgba(shade,.143*Math.exp(-d*d)))
      }
      wash(jamb)
    }
    // Key light on the side facing the window or nearest lamp. At the
    // lamp centre the light comes from above and moves across the back.
    const dx = cast/.55;
    const flank = ink.createLinearGradient(w*(.5-.43*dx),w*.19,w*(.5+.43*dx),w*.78);
    const edge = cool*windowLight;
    const key = [255-129*edge,239-57*warmth-63*edge,203-98*warmth+52*edge].map(Math.round).join(',');
    const high = .025+.064*windowLight+.175*amber+.048*dusk+.096*edge;
    flank.addColorStop(0,rgba(key,high));
    flank.addColorStop(.36,rgba(key,high*.25));
    flank.addColorStop(.54,rgba(key,0));
    flank.addColorStop(1,rgba(shade,.073 + .079*Math.abs(dx)));
    wash(flank);

    // Soft underbelly occlusion, carpet bounce and contact at the paws.
    const lower = ink.createLinearGradient(0,w*(base-.43),0,w*base);
    lower.addColorStop(0,rgba(shade,0));
    lower.addColorStop(.46,rgba(shade,.076+.06*cover));
    lower.addColorStop(.81,rgba(glow,.042*(1-.84*cool)));
    lower.addColorStop(1,rgba(shade,(.12+.086*cover)*(1-sat(air/30))));
    wash(lower);
  }
  window.MumuFur = {sample,tint};
})();
