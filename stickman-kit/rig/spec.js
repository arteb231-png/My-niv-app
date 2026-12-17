// rig/spec.js — CHARACTER SPEC schema + defaults. DEFAULT_SPEC reproduces the v4 hero exactly.
// Every field is optional in a spec file; it is deep-merged over DEFAULT_SPEC (arrays replace).
export const DEFAULT_SPEC={
  name:'hero',
  body:{ // metres; the card is 3.6 x 2.4 m, ground at y=0
    torso:0.30, upperArm:0.215, foreArm:0.215, thigh:0.27, shin:0.265,
    headR:0.2,          // head radius: big head = cartoon appeal (hero head ≈ 1/3 of total height)
    torsoW:1.0,         // clothing/torso width multiplier (burly 1.4, thin 0.85)
    limbW:1.0,          // ink limb thickness multiplier
    taper:1.0,          // end-of-limb thickness multiplier (wrist/ankle); <1 = more taper
    handSize:1.0
  },
  head:{ shape:'bean',  // bean | circle | egg | square | tallOval | wide
    skin:'#f4e6cb', skinLight:'#fff8e8', skinShade:'#b8a3bf',
    hair:{ style:'tufts', color:'#211712' } // tufts | none | short | bob | pigtails | bun | oseledets | twobuns | curls ; ribbon:'#hex' for pigtails/twobuns
  },
  face:{ eyes:'oval',   // oval (with highlights) | dot | sleepy | button
    brows:'brush',      // brush | thin | bushy | none
    browColor:null,     // defaults to ink
    mouth:'default',
    blush:1.0,          // 0 = no blush, 1 = hero
    extras:[]           // any of: freckles | moustache | moustache-small | wrinkles | beard-stubble
  },
  clothes:{
    top:{ type:'tee',   // tee | hoodie | vyshyvanka | jacket | dress | none
      color:'#2f62c4', dark:'#1d3a7e', light:'#4f86e0', far:'#28335e', hi:'#8fb3ea',
      shirt:'#f3ead8',  // jacket: shirt colour in the V; hoodie: pocket/strings colour
      tie:null,         // jacket: tie colour or null
      pattern:{ band:true, stripes:false, emblem:'sun', panel:false, cuffs:true } // band: ornament hem band; stripes: colour2 stripes; emblem: sun|star|heart|null; panel: vyshyvanka chest column; cuffs: ornament cuffs
    },
    bottom:{ type:'shorts', // shorts | trousers | sharovary | skirt | none
      color:'#c9a46a', light:'#e8cf9c', far:'#5c4a44', farLight:'#6e5c52', length:0.36, flare:0.08, band:false },
    shoes:{ type:'sneakers', // sneakers | shoes | boots | barefoot
      color:'#f6efe2', sole:'#fffaf2', far:'#6c6480', farSole:'#7e7690', accent:null }
  },
  accessories:[ {type:'cap', color:'#e8a12a', dark:'#b86d17'} ],
  // cap | hat | panama{color,band} | sunhat{color,band,flower,tilt} | wreath | headscarf | glasses{style,color,tint:'#hex' = sunglasses} | scarf | backpack | bag | cape | cane | sash
  palette:{ ink:'#211712', far:'#33293d', rim:'#ffb257', paper:'#f4e6cb', ornament:'#d23a2e', cream:'#f6e7c8', lid:'#f6e8cf',
    farOrnament:'#6e2a35', farAccent:'#2a3566', farLace:'#7a6a3a', farSoleLine:'#3e3850' },
  motion:{ walkBounce:1.0, lean:0.13, energy:1.0, idleSway:1.0, armSwing:1.0, stride:1.0 }
};
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function deepMerge(a,b){ if(!isObj(b)) return b===undefined?a:b; const o=Array.isArray(a)?a.slice():{...a}; for(const k of Object.keys(b)) o[k]=isObj(a?.[k])&&isObj(b[k])?deepMerge(a[k],b[k]):b[k]; return o; }
// colour helpers for derived shades
export function mix(a,b,t){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
export function mergeSpec(s={}){
  // a top/bottom/shoe given with only 'color' gets derived shades (so a new spec never inherits hero blue shading)
  const raw=JSON.parse(JSON.stringify(s));
  const fillTop=t=>{ if(!t||!t.color) return; const c=t.color; t.dark??=mix(c,'#1a1430',0.42); t.light??=mix(c,'#fff2dc',0.22); t.far??=mix(c,'#2b2238',0.62); t.hi??=mix(c,'#fff2dc',0.5); };
  const cl=raw.clothes||{}; fillTop(cl.top);
  if(cl.bottom&&cl.bottom.color){ const c=cl.bottom.color; cl.bottom.light??=mix(c,'#fff2dc',0.35); cl.bottom.far??=mix(c,'#2b2238',0.6); cl.bottom.farLight??=mix(c,'#2b2238',0.5); }
  if(cl.shoes&&cl.shoes.color){ const c=cl.shoes.color; cl.shoes.sole??=mix(c,'#fff2dc',0.4); cl.shoes.far??=mix(c,'#2b2238',0.6); cl.shoes.farSole??=mix(c,'#2b2238',0.5); }
  if(raw.head&&raw.head.skin){ raw.head.skinLight??=mix(raw.head.skin,'#ffffff',0.55); raw.head.skinShade??=mix(raw.head.skin,'#6e5a8a',0.38); }
  const out=deepMerge(DEFAULT_SPEC,raw);
  if(raw.clothes&&raw.clothes.top&&raw.clothes.top.pattern===undefined&&raw.clothes.top.type!=='tee') out.clothes.top.pattern={band:false,stripes:false,emblem:null,panel:false,cuffs:false};
  if(raw.accessories) out.accessories=raw.accessories;
  return out;
}
export const has=(spec,type)=>spec.accessories.find(a=>a.type===type);
