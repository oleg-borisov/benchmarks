/*
 * Pripyat 32/13: single-view rectification on the SW elevation, not a sphere
 * or an image of the whole building. Calibration, limitations and credit in
 * tools/WHITEHOUSE.md. UV measurements travel with each local atlas.
 */
(() => {
  'use strict';
  const face = 'whitehouse-panel', guards = 'whitehouse-rails';

  window.whiteHouseMaterials = function (materials, pix) {
    for (const id of [face, guards]) {
      const map = pix[id];
      if (!map) continue;
      map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      materials[id] = new THREE.MeshStandardMaterial({
        map, vertexColors: true, roughness: .94, alphaTest: id === face ? .49 : 0,
        polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -1
      });
    }
  };

  window.bindWhiteHouse = function (w, b, p, yaw, L, roof, low, pitch) {
    const {panel, rails} = window.WHITEHOUSE_UV || {};
    if (!panel || !rails || !w.materials?.[face] || !w.materials[guards]) return null;
    const c = Math.cos(yaw), s = Math.sin(yaw), box = b.box;
    const {columns, rows, holes, vents} = panel;
    const eave = low + pitch * 9, top = roof + .12;
    // 2013 address view, rectified along the 66.63 m OSM edge. Three
    // generous loggias, four unequal window axes, a pair, and a return.
    const X = u => 17.7 + 15.8*(u-columns[0])/(columns[4]-columns[0]);
    const axes = [0,5.75,11.8,...columns.map(X),39.0,44.6,48.9,52.3,55.2,60.9,L];
    const W = (x,y,z) => [p[0] + c*x + s*z, y, p[1] - s*x + c*z];

    // Clockwise starting at top left. The oblique view is handled by the
    // renderer, never by a camera-locked mesh or a screen-space compositor.
    function corners([l,t,r,d], [u,v,U,V], z, [width,height], dz=0) {
      return [
        [W(l,t,z), [u/width, 1-v/height]], [W(r,t,z+dz), [U/width, 1-v/height]],
        [W(r,d,z+dz), [U/width, 1-V/height]], [W(l,d,z), [u/width, 1-V/height]]
      ];
    }
    function quad(id, a, b, c, d, tint) {
      w.triangle(id, a[0], b[0], c[0], a[1], b[1], c[1], tint);
      w.triangle(id, c[0], d[0], a[0], c[1], d[1], a[1], tint);
    }

    // One four-sided masonry surround. Geometry stops at every lintel, sill
    // and reveal, even if the image's alpha mask were disabled. 31 cm returns
    // are separate solid members; the photograph never substitutes for glass.
    function surround(bounds, aperture, isAttic) {
      const [u,v,U,V] = bounds, [a,t,d,h] = aperture;
      const bottom = isAttic ? eave : low + (8-rows.indexOf(v))*pitch;
      const upper = isAttic ? top : bottom + pitch;
      const Y = y => upper - (upper-bottom)*(y-v)/(V-v);
      const left = X(a), right = X(d), head = Y(t), sill = Y(h);
      const partial = V > panel.size[1];
      if (partial) {
        // At the lower edge only two next-row lintels and the upper parts
        // of their reveals survive. Clip at the photograph, not the sill.
        function patch(l,t,r,b) {
          const [tl,tr,br,bl]=corners([X(l),Y(t),X(r),Y(b)],[l,t,r,b],.014,panel.size);
          quad(face,tl,bl,br,tr,0xffffff);
        }
        patch(u,v,U,t);
        patch(u,t,a,panel.size[1]-1);
        patch(d,t,U,panel.size[1]-1);
      } else {
        const outer = corners([X(u),upper,X(U),bottom],bounds,.014,panel.size);
        const inner = corners([left,head,right,sill],aperture,.014,panel.size);
        for (let k=0;k<4;k++) {
          const next = (k+1)%4;
          quad(face,outer[k],inner[k],inner[next],outer[next],0xffffff);
        }
      }
      // The narrow silhouette of a street light, absent from this model, is
      // masked in the atlas. The appropriate substrate shows through there.
      function reveal(x1,x2,y1,y2) {
        const brick = !isAttic && x1 < X(610);
        const mat = isAttic ? 'rose' : brick ? 'exposed' : 'aggregate';
        const paint = isAttic ? 0xcd9382 : partial ? 0xbfb8ab : brick ? 0xa29688 : 0xd5d0c6;
        box((x1+x2)/2,(y1+y2)/2,-.155,x2-x1,y2-y1,.31,paint,mat);
      }
      reveal(X(u),left,bottom,upper);
      reveal(right,X(U),bottom,upper);
      reveal(left,right,head,upper);
      reveal(left,right,bottom,sill);
      return {pos:(left+right)/2, width:right-left, base:sill, top:head, wide:right-left>1.55};
    }

    // Subtle real folds on the balcony sheets, sampling a unique rectified
    // patch per photographed guard. The apex and troughs are not coplanar.
    function folded(tag,x,y,z,width,height,folds,depth) {
      const [u,v,U,V] = rails.cells[tag];
      for (let j=0;j<2*folds;j++) {
        const a = j/(2*folds), b = (j+1)/(2*folds);
        const l = x+width*(a-.5), r = x+width*(b-.5);
        const [tl,tr,br,bl] = corners([l,y+height/2,r,y-height/2],
          [u+(U-u)*a,v,u+(U-u)*b,V],z+(j%2)*depth,rails.size,j%2?-depth:depth);
        quad(guards,tl,bl,br,tr,0xffffff);
      }
    }

    // Keep a full-height attic on either side of the calibrated section.
    function attic(l,r) {
      box((l+r)/2,(eave+top)/2,-.142,r-l,top-eave,.31,0xcd9382,'rose');
      box((l+r)/2,eave,.012,r-l,.081,.092,0x80776c,'concrete');
    }
    attic(0,X(columns[0]));
    attic(X(columns[4]),L);
    for (let i=0;i<2;i++) {
      const ventilator = surround([columns[i*2],54,columns[i*2+2],rows[0]],vents[i],true);
      const {pos:x,base,top:head,width} = ventilator;
      box(x,(head+base)/2,-.49,width+.12,head-base+.09,.051,0x171719,'dark');
      // Paired upper screens sit in advance of the wall on projecting fins.
      const centre = (axes[i]+axes[i+1])*.5, step=axes[i+1]-axes[i], depth = .406;
      box(centre,(eave+top)/2,depth-.08,step-.145,top-eave,.14,0xb36f5a,'rose');
      folded('crown',centre,(eave+top)/2,depth,step-.145,top-eave,11,.026);
      box(centre,top+.035,depth-.09,step,.082,.33,0x675449,'metal');
    }
    for (let i=0;i<=2;i++)
      box(axes[i],(eave+top)/2+.31,.235,.203,top-eave+.82,1.31,0xc88e7e,'rose');
    for (let i=0;i<2;i++) {
      const centre=(axes[i]+axes[i+1])*.5, width=axes[i+1]-axes[i];
      box(centre,top+.192,.31,width-.12,.31,.217,0xaa7866,'rose');
      box(centre,top+.356,.31,width,.067,.261,0x564738,'metal');
    }
    const length=L-axes[2], n=Math.round(length/2.63);
    for(let i=0;i<=n;i++)box(axes[2]+i*length/n,roof+.413,-.231,.032,.577,.032,0x645541,'rust');
    for(const dy of [.37,.694])box((L+axes[2])/2,roof+dy,-.231,length,.033,.031,0x675342,'rust');

    // Upright brick piers; these two strips were rotated during packing.
    rails.piers.forEach(([u,v,U,V],i) => {
      const [width,height]=rails.size, x=axes[i+1];
      const y1=eave-(i===0 ? .34 : .08)*pitch, y0=eave-3.98*pitch;
      const vertex=(x,y,a,b)=>[W(x,y,.314),[a/width,1-b/height]];
      quad(guards,vertex(x-.079,y1,u,V),vertex(x-.079,y0,U,V),
        vertex(x+.079,y0,U,v),vertex(x+.079,y1,u,v),0xffffff);
    });

    // S=split ventilation light, H=dark top light, D=dark, U=turned inward.
    // These are interpretations of visible tones, not an inventory of damage.
    const panes = [
      ['srr','sr','sr','srr'],
      ['srr','hr','dr','drr'],
      ['srr','sr','ud','drr'],
      ['srr','ud','dr','srr'],
      ['srr','dr']
    ];

    function frame({pos:x,base,top,width,pattern,seed,z=0}) {
      const height=top-base, mid=(base+top)/2, w=width/pattern.length;
      const frame=[0xc4c6bc,0xc1bba8,0xb7b9b3,0xe4ddca][seed%4];
      const pane=[0x39536a,0x293d53,0x3e5264,0x31475a];
      box(x,base-.023,z-.091,width+.153,.054,.352,0x8c867c,'metal');
      box(x,top-.037,z-.149,width,.073,.088,frame,'wood');
      box(x,base+.029,z-.143,width,.061,.092,frame,'wood');
      for (let k=0;k<=pattern.length;k++) {
        const col=x-width*.5+k*w, cx=col+w*.5;
        box(col,mid,z-.166,.066,height,.089,frame,'wood');
        if (k===pattern.length) continue;
        const state=pattern[k], split=state==='s'||state==='h';
        if (split) box(cx,top-height*.273,z-.156,w,.048,.067,frame,'wood');
        if (state==='d') continue;
        if (state==='u') {
          const sz=height*.74, a=.906, dx=Math.cos(a)*w*.5, dz=Math.sin(a)*w*.5;
          for (const y of [base+.04,base+sz])
            box(col+dx,y,z-.18-dz,w,.05,.058,frame,'wood',a);
          box(col+2*dx,base+sz*.5,z-.18-2*dz,.053,sz,.069,frame,'wood',a);
          box(col+dx,base+sz*.5,z-.19-dz,w-.034,sz,.017,pane[seed%4],'glass',a);
        } else {
          const t=state==='h' ? top-height*.273 : top;
          box(cx,(base+t)/2,z-.207,w-.034,t-base-.052,.017,pane[(seed+k)%4],'glass');
        }
      }
    }

    return {
      axes, frame, loggias:[0,1,2,7,8,12,13],
      axis(i) {
        if (i<3 || i>6) return null;
        const [u,,v] = holes[3][i-3];
        return {pos:(X(u)+X(v))/2, width:X(v)-X(u), wide:i===3||i===6};
      },
      opening(i,j) {
        if (i<3 || i>6 || j<4 || j>8 || (j===4 && i>4)) return null;
        const col=i-3, row=8-j;
        const bounds=[columns[col],rows[row],columns[col+1],rows[row+1] ?? 2072];
        const hole=surround(bounds,j===4 ? panel.lintels[col] : holes[row][col],false);
        return {...hole, pattern:panes[row][col],seed:row*3+col};
      },
      loggia(i,j,x,y,z,d,step) {
        const seed=i*7+j, twin=i>1, width=step-.171, tag=i+':'+j;
        const tint=[0xa57268,0x996357,0xae776a,0xb68679][seed%4];
        // Two separate doors/windows at the back of a real 1.48 m recess.
        // On divided loggias the two apartments have a sheet-metal party wall.
        const span=step*.5, ww=Math.min(1.42,span*.65), head=y+pitch-.26;
        for (let k=0;k<2;k++) {
          const door=(seed+k)%3!==0, cx=x+(k-.5)*span, base=y+(door ? .097 : .692);
          const margin=(span-ww)*.5;
          for (const sign of [-1,1])
            box(cx+sign*(ww+margin)/2,y+pitch*.5,z-.13,margin,pitch,.26,tint,'rose');
          box(cx,(base+y)*.5,z-.13,ww,base-y,.26,tint,'rose');
          box(cx,head+.13,z-.13,ww,.26,.26,tint,'rose');
          box(cx,(base+head)/2,z-.47,ww+.033,head-base+.09,.046,0x211e1c,'dark');
          const pattern=['dr','rd','sr','dd','rr'][(seed+3*k)%5];
          frame({pos:cx,base,top:head,width:ww,pattern,seed:seed+k,z});
        }
        if (twin) {
          const front=d-.072;
          box(x,y+pitch*.5,(front+z)*.5,.034,pitch-.086,front-z,0x733e34,'rust');
          box(x,y+pitch*.5,front,.049,pitch-.063,.047,0x795245,'rust');
          if (i===2 && (j===5 || j===7))
            box(x+step*.29,y+1.472,z+.38,.052,2.52,.083,0x918574,'wood',0,.26,j===5?-.24:.18);
        }
        box(x,y,(d+z)/2,step+.005,.162,d-z+.188,0xaaa18e,'concrete');
        box(x,y+.017,d+.077,step-.025,.083,.05,0x756857,'stone');
        const captured=!!rails.cells[tag];
        box(x,y+.506,d,width,.826,.091,0xdedbc9,captured?'concrete':'ribs');
        if (captured) folded(tag,x,y+.506,d+.05,width,.826,25,.006);
        box(x,y+1.062,d,width+.08,.053,.064,0x5e493e,'rust');
        for (const side of [-1,1])
          box(x+side*width*.406,y+.96,d,.032,.205,.048,0x514839,'rust');
      }
    };
  };
})();
