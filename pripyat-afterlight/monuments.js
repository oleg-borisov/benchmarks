/*
 * The civic centre, in metres. +Z is the front of each building.
 *
 * Plan envelopes and the curved colonnade follow © OpenStreetMap contributors,
 * https://www.openstreetmap.org/copyright (ODbL): r9198635, w357266685,
 * w205936235, w776612520, w278811217, r4122139. Heights, glazing and deterioration are
 * an interpretation, not surveyed or historical measurements. Three calibrated stone maps: tools/CIVIC.md. Arcade: tools/COLONNADE.md.
 *
 * Exterior references, on https://commons.wikimedia.org/wiki/File:
 * Palace_of_Culture_Front.jpg, Community_Center_Pripyat,_Ukraine_(11383813125).jpg,
 * Hotel_Polissya.JPG, Pripyat_Hotel_Polissya_2009.jpg,
 * Chernobyl_Exclusion_Zone_(2015)_59.JPG,
 * Chernobyl_Exclusion_Zone_(2015)_61.JPG, Pripjat_Panorama.jpg,
 * Pripet,_2008_-_panoramio.jpg, An_overview_of_Pripyat_(02710149).jpg.
 */
(() => {
  'use strict';
  const ash = 0xc3bca9, shell = 0xe9dfca, edge = 0x827a6a;
  const metal = 0x52483f, rust = 0x975338, night = 0x262522;
  const slab = 0xb9b29f, tar = 0x454239;

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Strokes of freestanding steel letters on the roofs. Each vertex is a
  // column/row pair on a 6 × 9 grid, starting at the bottom left.
  const strokes = {
    'А': '003960 1454', 'Г': '000969', 'О': '100108195968615010', 'Т': '0969 3930',
    'Е': '69090060 0555', 'Л': '00296960', 'Ь': '09005061645505',
    'П': '00096960', 'І': '3039 1050 1959', 'С': '6859190801105061',
    'Я': '60691908061464 0034', 'И': '09006960', 'Н': '0009 6069 0565',
    'Э': '0819596861501001 2565', 'Д': '12295952 00026260',
    'В': '0009596866540564615000', 'Р': '00095968655404',
    'Ц': '09026269 6260', 'К': '0009 690560', 'У': '093469 3410',
    'Ы': '09003041443505 6960'
  };

  function rooftop(b, text, x, y, z, width, height, paint, lean = 0, weight = .13) {
    const pitch = width / text.length, thick = weight * height;
    b.box(x, y - .12, z - .1, width + .32, .12, .15, metal, 'rust');
    for (let i = 0; i < text.length; i++) {
      const glyph = strokes[text[i]];
      if (!glyph) continue;
      const left = x + (i - text.length / 2 + .16) * pitch;
      for (const stroke of glyph.split(' ')) {
        let px, py;
        for (let j = 0; j < stroke.length; j += 2) {
          const sy = y + Number(stroke[j + 1]) / 9 * height;
          const sx = left + Number(stroke[j]) / 6 * pitch * .68 + lean * (sy - y);
          if (j) {
            b.box((sx + px) / 2, (sy + py) / 2, z,
              Math.hypot(sx - px, sy - py) + thick * .61, thick, .16,
              paint, 'metal', 0, 0, Math.atan2(sy - py, sx - px));
          }
          px = sx;
          py = sy;
        }
      }
      const foot = left + pitch * .34;
      b.rod(foot, y - .45, z - .1, foot, y + .14, z - .1, .035, metal, 'rust');
      if (!(i % 2)) b.rod(foot, y - .46, z - 1.1, foot, y + height * .76, z - .11, .036, metal, 'rust');
    }
  }

  function railing(b, left, right, y, z, height, interval, painted = false) {
    const n = Math.ceil((right - left) / interval);
    for (let i = 0; i <= n; i++) {
      const x = left + (right - left) * i / n;
      b.box(x, y + height / 2, z, .044, height, .044, painted ? ash : metal, 'rust');
    }
    for (const h of [height * .38, height * .76, height]) {
      b.box((left + right) / 2, y + h, z, right - left, .045, .05,
        painted && h === height ? shell : rust, 'rust');
    }
  }

  // Shallow variations in relief break up long surfaces and catch grazing sun.
  function runnels(b, r, left, right, top, z, n, length, palette) {
    for (let i = 0; i < n; i++) {
      const h = (.09 + .91 * r() ** 2) * length;
      b.box(left + (right - left) * r(), top - h / 2, z + r() * .003,
        .018 + r() ** 3 * .15, h, .012,
        palette[Math.floor(palette.length * r())], 'concrete');
    }
  }

  function stair(b, x, front, w, rise, n) {
    const tread = .37, end = front + n * tread;
    for (let i = 0; i < n; i++) {
      const h = rise * (n - i) / n;
      b.box(x, h / 2, front + (i + .5) * tread, w, h, tread + .003,
        i % 3 ? 0xb4a897 : 0x948675, 'stone');
      b.box(x, h - .027, front + (i + 1) * tread, w, .054, .05,
        0xd6c6ab, 'stone');
    }
    for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + .18);
      b.box(sx, rise * .28, (front + end) / 2, .37, rise * .56, end - front, slab, 'brick');
      b.box(sx, rise * .56 + .4, (front + end) / 2, .42, .84,
        Math.hypot(rise * .84, end - front), ash, 'stone', 0, Math.atan2(rise * .84, end - front));
    }
    b.block(x, (front + end) / 2, w + .8, end - front);
  }

  // Each facade is assembled from separate projecting parts. A registered
  // material therefore samples in the building's metre frame, *not* [0,1] per
  // box. The photographed plaster does not bridge an opening or replace glass.
  const palace = [-68.887, -65.433, .600], hotel = [66.815, -106.89, -.968];
  const dining = [53.075, -81.068, .600];
  window.nearCentreGlass = function(x,z) {
    function near([u,v,angle],left,right,front) {
      const c=Math.cos(angle), s=Math.sin(angle), dx=x-u,dz=z-v;
      const a=c*dx-s*dz, b=s*dx+c*dz;
      return a>left-13 && a<right+13 && Math.abs(b)<front+19;
    }
    return near(palace,-14,43,16.7) || near(hotel,-25.5,25.5,6.7) || near(dining,-19,19,8.2);
  };
  window.centreMaterials = function(m,pix) {
    const T = THREE;
    function registered(name,source,frame,x0,y0,width,height,repeatY=false) {
      const [x,z,yaw]=frame, map=pix[source];
      map.wrapS=T.MirroredRepeatWrapping;
      map.wrapT=repeatY?T.RepeatWrapping:T.ClampToEdgeWrapping;
      const mat=m[name]=new T.MeshStandardMaterial({map,roughness:.89,
        normalMap:pix['concrete-normal'],normalScale:new T.Vector2(.29,.29)});
      mat.customProgramCacheKey=()=>source+'-projected';
      mat.onBeforeCompile=shader=>{
        shader.uniforms.CentreFrame={value:new T.Vector4(x,z,Math.cos(yaw),-Math.sin(yaw))};
        shader.uniforms.CentreMap={value:new T.Vector4(x0,y0,1/width,1/height)};
        shader.uniforms.CentreWear={value:pix['cracked_concrete-color']};
        shader.vertexShader='uniform vec4 CentreFrame, CentreMap; varying vec2 centreLocal;\n'+
          shader.vertexShader.replace('#include <uv_vertex>',`
            #include <uv_vertex>
            #ifdef USE_INSTANCING
              vec3 cp=(instanceMatrix*vec4(position,1.)).xyz;
              float cx=dot(cp.xz-CentreFrame.xy,CentreFrame.zw);
              centreLocal=vec2(cx,cp.y);
              vMapUv=(centreLocal-CentreMap.xy)*CentreMap.zw;
              // Reveal surfaces have their own narrow strip of the stone.
              vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
              if(abs(normal.x)>.7) vMapUv.x+=(uv.x-.5)*dims.z*CentreMap.z;
              if(abs(normal.y)>.7) vMapUv.y+=(uv.y-.5)*dims.z*CentreMap.w;
              vNormalMapUv=uv*(abs(normal.x)>.7?dims.zy:(abs(normal.y)>.7?dims.xz:dims.xy))*.65;
            #else
              centreLocal=position.xy;
            #endif
          `);
        shader.fragmentShader='uniform sampler2D CentreWear; varying vec2 centreLocal;\n'+
          shader.fragmentShader.replace('#include <map_fragment>',`
            #include <map_fragment>
            float hairline=texture2D(CentreWear,centreLocal*vec2(.31,.27)).g;
            float drip=texture2D(CentreWear,centreLocal*vec2(1.3,.069)).g;
            diffuseColor.rgb*=mix(.71,1.22,smoothstep(.04,.20,hairline+.32*drip));
          `);
      };
    }
    registered('hotelPanel','polissya-slab',hotel,-12.775,13.77,38.325,6.08,true);
    registered('palaceBand','energetik-band',palace,-13.71,4.271,29.3,1.018);
    registered('palaceLintel','energetik-lintel',palace,-13.71,12.671,26.8,2.68);
  };

  // A leaf rotates about its actual jamb. Both faces, the glazing, hinges,
  // kick plate and handle are attached to the local door frame.
  function leaf(b,hinge,y,z,width,height,side,angle,paint,withGlass=true,solid=false) {
    const a=side*angle, c=Math.cos(a), s=Math.sin(a);
    const point=(u,v,d)=>[hinge+side*c*u+s*d,y+v,z-side*s*u+c*d];
    const part=(u,v,d,w,h,t,col,mat)=>b.box(...point(u,v,d),w,h,t,col,mat,a);
    for(const sign of [-1,1]) {
      part(width/2+sign*(width/2-.049),height/2,0,.098,height,.084,paint,'wood');
      part(width/2,height/2+sign*(height/2-.066),0,width-.13,.132,.082,paint,'wood');
      part(.032,height/2+sign*(height/2-.275),.041,.039,.127,.039,0x806044,'rust');
    }
    part(width/2,.27,0,width-.17,.29,.052,0x46392e,'metal');
    part(width/2,.428,0,width-.17,.058,.081,paint,'wood');
    if(solid){
      for(let j=0;j<7;j++){
        const span=(width-.18)/7;
        part(.09+span*(j+.5),height/2+.135,.005,span-.005,height-.585,.03,
          j%3?paint:0x684233,'wood');
      }
    } else if(withGlass) {
      b.plane(...point(width/2,(height+.311)/2,0),width-.18,height-.55,0xffffff,'vitre',a);
    }
    for(const v of [.88,1.14]) part(width-.075,v,.086,.023,.024,.094,0x8e866d,'metal');
    part(width-.075,1.01,.137,.03,.289,.029,0xada18d,'metal');
  }

  // Powdered brickwork and detached flakes collect against the threshold
  // and at the bases of the columns, not evenly across the whole landing.
  function spall(b,r,x,y,z,n,span=.85,reach=.38) {
    if(y>.2) b.plane(x,y+.002,z,span*1.14,reach*1.06,0x765d4c,'contact',0,-Math.PI/2);
    for(let i=0;i<n;i++) {
      const w=.026+r()**3*.213, h=.011+r()*.042;
      b.box(x+(r()-.5)*span,y+h*.42,z+(r()-.5)*reach,w,h,w*(.28+.51*r()),
        [0x938371,0xc0ad95,0x786c5e,0x9b775e][i%4],'civicMasonry',r()*Math.PI,(r()-.5)*.51,(r()-.5)*.25);
    }
  }

  // A split soffit with empty fluorescent light channels, hanging supports
  // and narrow exposed angle sections. The assemblies are shadow-casting.
  function soffit(b,r,x,y,z,w,d,n) {
    const spacing=w/n;
    for(let i=0;i<n;i++) {
      const u=x-w/2+(i+.5)*spacing;
      b.box(u,y-.023,z,.046,.054,d,metal,'rust');
      if(i%2!==0) continue;
      const v=z+(r()-.5)*d*.5, drop=(i%8===2?.22:.034)+r()*.026;
      b.box(u,y-drop,v,1.25,.068,.206,0x9c998a,'metal',.007,0,drop*.47);
      b.box(u,y-drop-.038,v,1.19,.018,.162,0x39362d,'metal',.007,0,drop*.47);
      for(const side of [-1,1]) b.rod(u+side*.49,y,v,u+side*.49,y-drop+side*.23*drop,v,.009,metal,'rust');
      if(i%6===0) b.rod(u-.56,y-drop-.052,v,u+.56,y-drop-.052,v,.018,0xc0baa8,'metal');
    }
    for(let i=-1;i<=1;i++) b.box(x,y-.043,z+i*d*.35,w,.048,.045,0x51483e,'metal');
  }

  function distressedStair(b,r,x,z,w,n,rise){
    const t=.37;
    for(let j=0;j<n;j++){
      const y=rise*(n-j)/n;
      const count=Math.round(w/1.82);
      for(let i=0;i<count;i++){
        const width=w/count, cx=x+(i+.5-count/2)*width;
        b.box(cx,y+.012,z+(j+.50)*t,width-.016,.028,t-.009,
          [0xc1b8a8,0xb7af9f,0xada79b,0xc4bda9][Math.floor(r()*4)],'civicMasonry',0,0,(r()-.5)*.011);
        if(r()<.17) spall(b,r,cx,y+.026,z+(j+.52)*t,4,1.12,.24);
      }
    }
    for(const s of [-1,1]) {
      const cx=x+s*(w/2+.18);
      spall(b,r,cx,.083,z+n*t+.154,17,1.05,.51);
      b.box(cx,rise*.28+.833,z+n*t/2,.428,.079,Math.hypot(n*t,rise*.84),
        0xb5ab9d,'civicMasonry',0,Math.atan2(rise*.84,n*t));
    }
  }

  window.buildPolissya = function buildPolissya(b) {
    const r = random(1981);
    const W = 51.1, D = 13.43, X = W / 2, Z = D / 2;
    const step = W / 16, base = 4.65, floor = 3.04, top = base + 5 * floor;
    const ribTop = top + 3.86, roof = ribTop + 3.08;
    const stain = [0xa99984, 0xb1a990, 0xa39e86, 0x8c816e];
    const plaster = [0xe3dbc7, 0xeee7d7, 0xddd4c2, 0xe8e0cd];
    const stone = () => [0xffffff,0xeeeae4,0xf5f2ec,0xe1dfd7][Math.floor(r()*4)];
    const wood = () => [0x815e47,0x71503b,0x966147,0x654332][Math.floor(r()*4)];

    // The piloti leave a deep recess in front of the storefront; the floor is
    // continuous but neither the unglazed openings nor the piers are infill.
    b.box(0, .39, 0, W, .78, D, 0xa08c7d, 'shopBrick');
    b.box(0, .84, 0, W+.09, .2, D+.09, 0xd4cabe, 'civicMasonry');
    b.box(0, base-.21, 0, W, .42, D, ash, 'civicMasonry');
    b.block(0,0,W,D);
    b.box(0,2.52,0,W-1.6,3.54,.34,0x464540,'civicGrime');
    for(const side of [-1,1]) {
      b.box(side*24.72,2.61,0,.24,3.54,8.05,0x64645b,'civicGrime');
      soffit(b,r,0,4.213,side*4.86,49.55,3.22,16);
      for(let i=0;i<=8;i++) {
        const x=(i-4)*6.2, z=side*(Z-2.27);
        b.box(x,2.59,side*(Z-.69),.59,3.55,.66,0xcac6b9,'civicMasonry');
        b.box(x,.97,side*(Z-.69),.64,.18,.704,0x786957,'civicGrime');
        b.box(x,4.11,side*(Z-.69),.68,.22,.728,0x999384,'civicMasonry');
        b.box(x,2.59,z,.204,3.34,.27,metal,'metal');
        b.plane(x,.945,side*5.917,2.355,1.601,0x534031,'contact',0,-Math.PI/2);
        if(side>0) spall(b,r,x,.943,6.42,5,.88,.40);
        if(i===8) break;
        // Vanished partitions, concrete counters and entrances seen in depth.
        if(i%3!==1) b.box(x,2.59,side*2.15,.152,3.3,4.15,0x625e55,'civicGrime');
        if(i%3===0) {
          b.box(x+3.1,1.44,side*1.94,4.42,.97,.64,0x573e2e,'wood');
          b.box(x+3.1,1.96,side*1.94,4.56,.072,.77,0x9d8b72,'civicMasonry');
        }
        for(let k=0;k<5;k++) {
          const u=x+(k+.5)*1.24;
          const isDoor=(i===3 || i===5) && (k===1 || k===2);
          b.box(u-.614,2.57,z,.065,3.29,.133,0x715d49,'metal');
          b.box(u,3.13,z,1.24,.099,.149,0x8e7c64,'metal');
          if(r()>.44) b.plane(u,3.692,z,1.191,1.04,0xffffff,'vitre');
          if(isDoor){
            leaf(b,u+(k===1?-.57:.57),.944,z,1.133,2.123,k===1?1:-1,k===1?.83:-.12,wood(),i===5);
          } else {
            if(r()>.49) b.plane(u,2.08,z,1.17,1.94,0xffffff,'vitre');
            b.box(u,1.06,z,1.24,.237,.18,0x544d42,'metal');
          }
        }
      }
    }
    for(const s of [-1,1]) b.box(s*(X-.55),2.59,0,.72,3.58,.72,ash);
    railing(b,-25.3,25.3,.92,Z-.1,.80,2.94,true);

    // Every storey is a slab with two rows of rooms. The blocked circulation
    // spine, partition positions and visibility-only rooms are inferred.
    b.box(0,base+7.6,0,W-.36,15.2,1.74,0x3e3a34,'civicGrime');
    for(let j=0;j<=5;j++) b.box(0,base+floor*j,0,W-.72,.172,D-1.14,0x655f52,'civicGrime');
    for(const side of [-1,1]){
      b.box(side*(X-.21),base+7.6,0,.42,15.2,D,shell,'civicMasonry');
      for(let j=-5;j<=5;j++) b.box(side*(X+.013),12.25,j*1.15,.026,15.16,.025,0xb0a893);
    }
    // Visual census from the two legible rows in Taras r's picture:
    // first character = narrow light, second = wide light.
    // g glass, o oblique casement, - missing, t glazed transom only.
    const windows = [
      ['-g','t-','g-','gg','gg','-g','-g','-g','-t','gt','-t','-g'],
      [null,'--','-g','gg','gg','--','-g','-g','-g','-g',null,null]
    ];
    for(let i=0;i<=16;i++) {
      const x=step*(i-8);
      const width=(step-2)*(i===0||i===16?.5:1);
      const off=i===0?width/2:i===16?-width/2:0;
      for(const s of [-1,1]) {
        b.box(x+off,base+7.6,s*(Z-.33),width,15.2,.66,stone(),'hotelPanel');
        if(i>0&&i<16) b.box(x,base+7.6,s*3.44,.142,15.16,5.24,
          i%3===0?0x716757:0x5e5c54,'civicGrime');
        if(i===16) continue;
        const cx=x+step/2;
        for(let j=0;j<=5;j++) {
          const y=base+floor*j+(j===0?.329:j===5?-.322:0);
          b.box(cx,y,s*(Z-.331),2.004,j===0||j===5?.66:1.28,.66,stone(),'hotelPanel');
          if(j===5) break;
          const cy=base+floor*(j+.5), inner=s*(Z-.29);
          if((i===2||i===3)&&s>0) {
            b.box(cx,cy,Z-.26,2.013,1.78,.54,shell,'concrete');
            continue;
          }
          // Recessed half-door and reveal, not a black plane behind the sash.
          const door=cx+(i%2?.54:-.54);
          b.box(door,cy-.34,s*.93,.84,2.21,.09,0x1d1b19,'dark');
          b.box(door+.44,cy-.34,s*.962,.078,2.23,.125,0x6a4830,'wood');
          if(r()<.42) b.box(door+.24,cy-.34,s*1.35,.78,2.15,.06,0x483a2d,'wood',s*.97);
          const paint=wood(), split=cx-.191;
          for(const d of [-1,1]) {
            b.box(cx+d*.963,cy,inner,.069,1.77,.111,paint,'wood');
            b.box(cx,cy+d*.852,inner,1.94,.063,.118,paint,'wood');
          }
          b.box(split,cy,inner,.094,1.73,.135,paint,'wood');
          b.box(cx,cy-.867,s*(Z-.171),2.079,.054,.542,0x8f8a7f,'metal',0,s*.062);
          b.box(cx,cy-.911,s*(Z+.091),2.074,.042,.029,edge,'rust');
          const observed=s>0?windows[4-j]?.[i-4]:null;
          const state=observed || ['-g','gg','og','-t','g-','--','-g','gg'][Math.floor(r()*8)];
          if(state[0]==='o'){
            const a=s*1.03, u=cx-.921+.34*Math.cos(a), z=inner-.34*Math.sin(a);
            b.plane(u,cy,z,.69,1.608,0xffffff,'vitre',a);
            for(const sign of [-1,1]){
              b.box(u+sign*.339*Math.cos(a),cy,z-sign*.339*Math.sin(a),.046,1.658,.069,paint,'wood',a);
              b.box(u,cy+sign*.792,z,.692,.053,.077,paint,'wood',a);
            }
          } else if(state[0]==='g') b.plane(cx-.58,cy,inner,.698,1.62,0xffffff,'vitre');
          if(state[1]==='t'||state[1]==='g'||r()<.23){
            b.box(cx+.393,cy+.416,inner,1.10,.049,.079,0x837669,'wood');
            if(state[1]!=='-')b.plane(cx+.39,cy+.624,inner,1.083,.371,0xffffff,'vitre');
          }
          if(state[1]==='g') b.plane(cx+.39,cy-.21,inner,1.087,1.206,0xffffff,'vitre');
        }
      }
    }
    // Stairwell has a separate pale projection with two lines of slit windows.
    b.box(-15.965,12.21,Z+.134,6.576,15.36,.262,0xddd5c5,'civicMasonry');
    for(const x of [-19.295,-12.64]) b.box(x,15.13,Z+.194,.241,21.3,.519,shell,'concrete');
    for(const x of [-17.79,-14.59]) for(let j=0;j<5;j++){
      const y=base+floor*(j+.5);
      b.box(x,y,Z+.283,.681,1.58,.052,0x232524,'dark');
      b.box(x,y,Z+.365,.047,1.59,.066,edge,'metal');
      if(j%3) b.plane(x,y,Z+.349,.671,1.56,0xffffff,'vitre');
    }
    for(let i=0;i<16;i++) {
      if(i===2||i===3) continue;
      b.box(step*(i-8)+.32,base+7.6,Z+.012,.023,15.18,.018,0x8c8272,'concrete');
    }
    for(let i=0;i<=5;i++) b.box(6.39,base+i*floor,Z+.015,38.27,.034,.021,0x898273,'concrete');


    // Ribbed parapet and projecting service head. A narrow, dark slit every
    // other bay is visible in the vertical concrete flutes.
    b.box(0, (top + ribTop) / 2, 0, W, ribTop - top, D, 0xd5ccba, 'plaster');
    b.box(-15.965, ribTop + .92, .235, 6.664, 2.03, D - .3, shell, 'concrete');
    b.box(-15.965, ribTop + 2.012, .235, 6.92, .13, D + .15, tar, 'metal');
    b.box(0, ribTop + .018, 0, W + .16, .182, D + .14, tar, 'metal');
    b.box(11.76, ribTop + .158, 0, 27.58, .242, D, edge, 'concrete');
    b.box(1.635, ribTop + 1.52, -.08, 7.53, 3.04, D - .16, shell, 'concrete');
    b.box(11.65, ribTop + 1.54, -5.36, 26.95, 3.1, 2.67, 0x5c5143);
    for (let i = 0; i < 128; i++) {
      const x = (i - 63.5) * W / 128;
      const extra = x > -2.13 && x < 5.4 ? 3.02 : x > -19.295 && x < -12.64 ? 1.96 : 0;
      const h = ribTop - top + extra;
      b.box(x, top + h / 2, Z + .021, .162, h, .17,
        plaster[Math.floor(r() * 4)], 'concrete', .36);
      if (i % 15 === 7) b.box(x + .167, top + 1.06, Z + .115, .112, .759, .031, 0x373530, 'dark');
    }
    b.box(-18.18, top + 2.12, Z + .156, .716, 1.543, .114, night, 'dark');
    runnels(b, r, -25, 25, ribTop, Z + .119, 43, 3.69, stain);

    // Three open roof galleries. The end slab lifts over the right corner.
    for (const x of [5.66, 12.13, 18.55, 25.21]) {
      const lift = x > 24 ? 1.04 : 0;
      b.box(x, ribTop + (3.08 + lift) / 2, Z - .37, .672, 3.08 + lift, .754, ash, 'concrete');
      b.box(x, ribTop + 2.64 + lift / 2, -.55, .29, .45, D - 1.1, ash);
    }
    for (const z of [-6.36, -.04]) b.box(X - .29, ribTop + 2.02, z, .61, 4.22, .62, shell, 'concrete');
    b.box(X + .045, (top + 8.26) / 2, -.04, .28, top + 8.26, .6, 0xd9d3c3, 'concrete');
    b.box(8.17, roof - .31, 0, 20.6, .69, D, 0x756d61, 'concrete');
    b.box(8.17, roof - .31, Z + .013, 20.6, .695, .083, ash, 'concrete');
    b.box(8.17, roof + .074, 0, 20.64, .085, D + .09, tar, 'metal');
    b.box(22.02, roof + .216, 0, 7.22, .69, D, 0x7d7265, 'concrete', 0, 0, .15);
    b.box(22.02, roof + .216, Z + .012, 7.22, .693, .088, 0xc8b393, 'brick', 0, 0, .15);
    b.box(22.02, roof + .605, 0, 7.25, .085, D + .09, tar, 'metal', 0, 0, .15);
    b.box(X - .22, roof + .725, 0, .454, .72, D, shell, 'concrete');
    runnels(b, r, 4.68, 18.18, roof + .018, Z + .067, 22, .62, stain);
    rooftop(b, 'ГОТЕЛЬ ПОЛІССЯ', 10.245, roof + .58, Z - .36, 19.35, 1.46, 0x874432, 0, .164);
    return {width: W, depth: D, height: roof + 2.16};
  };

  window.buildEnergetik = function buildEnergetik(b) {
    const r = random(1972);
    const L = -13.71, R = 42.96, C = (L + R) / 2, W = R - L;
    const Z = 16.72, floor = 1.24, roof = 15.41;
    const stain = [0x9d8e75, 0x8c7c61, 0xac9681, 0xb9a890];



    // Fly tower, projecting corner fins, side entrance and the set-back theatre.
    b.box(-28.36, 7.47, -2.8, 29.27, 14.94, 27.64, 0xcec4af, 'concrete');
    b.box(-28.36, 15, -2.8, 29.38, .17, 27.74, tar, 'metal');
    b.box(-29.97, 17.91, -7.39, 26.04, 5.92, 18.37, 0xd7cfba, 'concrete');
    b.box(-29.97, 20.94, -7.39, 26.32, .19, 18.64, tar, 'metal');
    b.block(-28.36, -2.8, 29.27, 27.64);
    for (const x of [-42.82, -41.46, -18.47, -17.04]) {
      b.box(x, 10.74, 2.07, .36, 21.48, 1.98, ash, 'concrete');
      b.box(x, 21.48, 2.07, .47, .12, 2.08, edge, 'metal');
    }
    for (let i = 0; i < 10; i++) {
      const x = -41.52 + i * 2.86;
      b.box(x, 7.97, 11.07, .24, 13.9, .18, 0xb9ab8e, 'concrete');
      b.box(x + .18, 7.27, -16.69, .12, 14.5, .15, ash);
      if (i > 0 && i < 8) {
        b.box(x - 1.4, 3.08, 11.055, 2.53, 3.09, .11, night, 'dark');
        b.box(x - 1.4, 3.04, 11.153, .086, 3.14, .09, 0x736047, 'wood');
        b.box(x - 1.4, 4.12, 11.17, 2.55, .082, .103, edge, 'metal');
      }
    }
    b.box(-28.36, .51, 11.52, 29.28, 1.02, 1.08, 0xa58162, 'brick');
    b.box(-28.36, 1.06, 11.54, 29.42, .16, 1.23, ash);
    b.box(-31.52, 4.92, 12.08, 21.02, .38, 2.24, ash, 'concrete');
    b.block(-28.36, 11.55, 29.26, 1.14);
    stair(b, -31.4, 12.13, 17.6, 1.14, 7);
    for (const z of [-14.45, -10.14, 5.42, 8.67]) {
      b.box(-43.13, 2.02, z, .26, 2.88, 2.24, edge, 'metal');
      b.box(-43.31, 3.96, z, .79, .2, 2.95, slab);
      b.box(-43.14, 9.44, z, .28, 5.67, 1.38, 0x968d79, 'concrete');
    }
    runnels(b, r, -42, -14.1, 14.95, 11.03, 43, 6, stain);
    runnels(b, r, -41.1, -18.9, 20.98, 1.804, 21, 3.7, stain);

    // The legible upper gallery sits *behind* the tall fins. Reduce the opaque
    // theatre volume to the back wall and a separate upper return: there are
    // seven metres of actual entrance depth behind the entrance screen.
    b.box(C,roof/2,-8.25,W,roof,16.91,0x867b6e,'civicGrime');
    b.box(C,10.06,4.17,W,4.85,8.03,0x9f907c,'civicMasonry');
    b.box(C,.52,8.96,W,1.04,17.62,0x99816d,'shopBrick');
    b.box(C,1.12,8.96,W+.08,.24,17.81,0xd3cbbc,'civicMasonry');
    b.block(C,.59,W,34.54);
    for(const x of [L+.19,R-.19]){
      b.box(x,4.83,4.19,.385,7.44,8.31,0x83796b,'civicGrime');
    }
    // Ground floor, foyer behind the glass and the side stair up to the
    // gallery. Their unseen depth and layout are interpretative set dressing.
    b.box(C,4.53,4.29,W,.36,8.38,0x5c5548,'civicGrime');
    b.box(C,7.89,4.29,W,.26,8.38,0x65594e,'civicGrime');
    for(let i=0;i<17;i++) {
      const px=R-12.18+i*.314, height=.202*(i+1);
      b.box(px,floor+height/2,11.67,.318,height,3.8,0x9a8b76,'civicMasonry');
      b.box(px,floor+height,11.67,.343,.066,3.88,0xc0ad8e,'stone');
      if(i%2===0) b.rod(px,floor+height,13.43,px,floor+height+.832,13.43,.026,metal,'rust');
    }
    b.rod(R-12.18,floor+1.034,13.43,R-7.15,floor+4.266,13.43,.048,0x9c6c47,'wood');
    b.box(R-4.9,4.54,11.68,4.35,.29,3.88,0x827969,'civicMasonry');
    b.box(C,1.96,.29,W-1,1.45,.14,0x5d665d,'civicGrime');
    for(let i=0;i<19;i++) {
      const x=L+(i+.5)*W/19, width=W/19, entry=i>=9&&i<=14;
      const frame=i%3===0?0x65523d:0x86715c;
      if(i%2===1){
        b.box(x,2.77,3.72,.397,3.24,.44,0x695b47,'civicMasonry');
        b.box(x,2.42,.451,1.64,2.42,.16,0x25231e,'dark');
        b.box(x+.54,2.42,.69,.677,2.34,.075,0x5f4b39,'wood',.59);
      }
      b.box(x-width/2,2.768,8.461,.103,3.18,.169,frame,'metal');
      b.box(x,3.658,8.461,width,.098,.16,frame,'metal');
      b.box(x,4.253,8.461,width,.155,.184,0x645c4f,'metal');
      if(entry){
        for(const d of [-1,1]){
          const hinge=x+d*1.082;
          b.box(hinge,2.44,8.486,.083,2.36,.174,frame,'metal');
          b.box(hinge+d*.21,2.45,8.46,.337,2.31,.09,0x483a2d,'wood');
          const a=[.88,-1.16,.13,-.04,.72,-.27,1.01,-.65,.24,.05,-1.21,.17][(i-9)*2+(d+1)/2];
          if(!(d===1 && i===12)) leaf(b,hinge,1.249,8.513,1.056,2.352,-d,a,frame,i===10||i===13);
        }
        spall(b,r,x,1.25,8.996,11,2.9,.86);
      }else{
        b.box(x,2.428,8.443,.079,2.37,.132,frame,'metal');
        b.box(x,1.395,8.443,width,.293,.17,0x53463b,'metal');
        if(r()>.65) b.plane(x-.737,2.58,8.44,1.396,2.058,0xffffff,'vitre');
        if(r()>.62) b.plane(x+.737,2.58,8.441,1.396,2.058,0xffffff,'vitre');
        if(i%4===0){
          b.box(x-.68,2.58,8.368,1.39,2.07,.041,0x614d39,'wood');
          b.box(x-.68,2.54,8.5,1.83,.112,.053,0x867054,'wood',0,0,.761);
        }
      }
      if(i%3!==0) b.plane(x,3.944,8.437,width-.139,.473,0xffffff,'vitre');
      if(i%5===1) b.box(x,2.443,5.69,1.077,2.29,.108,0x76634e,'wood',.59,0,-.191);
      // Gallery wall has individual door reveals, openings and an occasional
      // tilted return instead of a continuous black backing.
      b.box(x-width/2,6.25,8.21,.237,3.18,.47,0x7d6e5a,'civicGrime');
      b.box(x,7.61,8.21,width,.334,.391,0x695744,'civicGrime');
      if(i%4===3) b.box(x+.54,6.14,8.047,1.308,2.69,.105,0x746557,'wood',.59);
      b.box(x,10.35,8.178,width-.016,4.321,.14,0xad9784,'civicMasonry');
      if(i%3===1||i>14) {
        b.box(x-.14,9.58,8.318,1.42,2.36,.177,0x292621,'dark');
        b.box(x-.1,10.74,8.423,1.48,.1,.1,0x6d6151,'wood');
        b.box(x-.784,9.58,8.46,.077,2.34,.083,0x6d6151,'wood');
        if(i%2===0) b.box(x+.192,9.58,8.73,.694,2.32,.081,0x654b3e,'wood',.84);
      }
    }
    for(let i=0;i<=9;i++) {
      const x=L+.93+i*(W-1.86)/9;
      // Blue-grey granite cladding, narrow exposed seams and detached faces.
      b.box(x,2.88,15.02,.592,3.34,.66,0x675f53,'civicGrime');
      b.box(x,2.85,11.76,.52,3.29,.57,0x716b60,'civicMasonry');
      for(let j=0;j<5;j++){
        for(const d of [-1,1]){
          if(j===0 && d===1 && i%4===0) continue;
          b.box(x+d*.154,1.556+j*.61,15.368,.297,.602,.037,
            j%3===0?0x868986:0x787c7d,'civicMasonry');
        }
      }
      b.box(x,2.77,15.392,.023,3.051,.019,0x9b9589,'metal');
      b.box(x,4.235,15.02,.783,.132,.732,0x716456,'metal');
      b.box(x,1.333,15.02,.719,.177,.736,0x887968,'civicGrime');
      b.plane(x,floor+.008,15.02,2.77,2.61,0x584638,'contact',0,-Math.PI/2);
      b.plane(x,floor+.008,11.76,2.66,2.61,0x584638,'contact',0,-Math.PI/2);
      spall(b,r,x,floor+.008,15.587,10,1.12,.47);
      if(i%3===0) b.box(x-.234,2.712,15.419,.057,1.031,.066,0x63442f,'rust',0,0,.064);
    }
    soffit(b,r,C,4.322,12.455,W-.4,7.91,40);
    for(const x of [L+5.4,L+12.6,18.79,24.4,R-5.31]) {
      // Broken conduit draping from one unoccupied channel to the next.
      for(let j=0;j<7;j++){
        const point=k=>[x+2.033*k/7,4.279-.457*Math.sin(k/7*Math.PI),15.668-k*.093];
        b.rod(...point(j),...point(j+1),.012,metal,'rust');
      }
    }

    // Projecting, weather-streaked horizontal balcony band with panel joints.
    b.box(C, 4.56, 12.444, W + .12, .43, 8.53, 0x847b71, 'shopSoffit');
    b.box(C, 4.75, Z - .27, W + .14, .94, .57, edge);
    for (let i = 0; i < 53; i++) {
      const x=L + (i + .5) * W / 53;
      b.box(x, 4.78, Z + .021, W / 53 - .016, 1.018, .115, i%3?0xfffdfb:0xf2eee6, 'palaceBand');
      if([8,22,32,41,46].includes(i)) {
        b.box(x+.19,4.64,Z+.088,.142,.528,.047,0x948574,'civicGrime');
        b.box(x+.14,4.57,Z+.144,.127,.356,.036,0xe6e1d3,'civicMasonry',0,.28,-.09);
      }
    }
    b.box(C,4.268,Z+.061,W+.07,.056,.104,0x705849,'rust');
    for(let i=0;i<38;i++) {
      const px=L+.237+(W-.474)*i/37;
      b.box(px,5.49,Z-.054,.041,.271,.039,0x915a37,'rust');
    }
    b.box(C, 5.31, Z + .03, W + .1, .07, .24, edge, 'metal');
    railing(b, L + .19, R - .19, 5.32, Z - .05, .34, 2.36);
    // Interior balcony turns back at the right side, visible through the posts.
    b.box(C, 8.15, 9.74, W - .5, .4, 3.06, 0xb19e83);
    for(let i=0;i<117;i++) {
      if(i===46||i===42||i===76)continue;
      const x=L+5.33+i*(W-16.33)/116;
      b.box(x,8.84,11.306,.027,.985,.032,0x49392f,'rust');
    }
    b.box(R - 5.41, 8.38, 12.71, 10.82, .93, 3.36, 0xd5c3a9, 'concrete');
    b.box(L + 2.66, 8.38, 12.69, 5.02, .94, 3.36, 0xd2c3a6, 'concrete');
    railing(b, L + 5.25, R - 10.86, 8.35, 11.31, .98, .51);
    for (const x of [L + .4, L + 5, R - 10.95, R - 5.5, R - .44]) {
      b.box(x, 8.79, 11.48, .56, 7.9, .66, 0xcabda6, 'concrete');
    }
    // Hollow vestibule roof and exposed grid of corroded soffit profiles.
    b.box(C, 13.92, 11.49, W, 2.68, 6.94, 0x817361);
    for (let i = 0; i < 46; i++) {
      const x = L + (i + .5) * W / 46;
      b.box(x, 14.011, 14.98, W / 46 - .016, 2.68, .148, i%3?0xf9f6f0:0xffffff, 'palaceLintel');
      if (r() > .15) b.box(x, 12.46, 11.77, .05, .112, 6.18, 0x574b3c, 'rust');
    }
    for (let i = 0; i < 6; i++) b.box(C, 12.41, 9.09 + i * 1.074, W - .31, .066, .053, metal, 'rust');
    // Pressed sheet retaining lips and exposed bracket screws on each fin.
    for(let i=0;i<19;i++) {
      const x=L+.28+(i+.5)*(W-.56)/19;
      b.box(x,12.651,14.971,2.911,.071,.104,0x705440,'rust');
      if(i%4===0) b.box(x+.19,12.586,14.931,.923,.051,.056,metal,'rust',.18,0,-.144);
    }
    for (let i = 0; i < 18; i++) {
      const x = L + .35 + r() * (W - .69);
      b.box(x, 15.17 - r() * .24, 15.069, .25 + r() * .34, .18 + r() * .39, .027, 0xaba187, 'stone');
      b.box(x + .22, 14.91 - r() * .44, 15.071, .14 + r() * .28, .23, .024, 0xb9a892, 'stone');
    }
    // Nineteen bays, tall rectangular fins extending into the lintel.
    for (let i = 0; i <= 19; i++) {
      const x = L + .28 + i * (W - .56) / 19;
      b.box(x, 9.076, 14.926, .298, 8.7, .454, i % 4 ? ash : slab, 'civicMasonry');
      for(const sign of [-1,1]) {
        b.box(x+sign*.136,8.981,15.161,.025,7.488,.037,0x6a5846,'rust');
        if(i%3!==2) b.box(x+sign*.147,10.05,15.083,.022,.365,.13,0x795b43,'rust');
      }
      for(const h of [6.24,8.58,11.91]) b.box(x-.015,h,15.161,.059,.053,.025,0x4d483e,'metal');
      b.box(x, 13.435, 14.96, .318, .046, .42, edge, 'metal');
      b.box(x + .17, 8.74, 14.83, .038, 7.61, .078, edge, 'metal');
      if (i % 2) b.box(x, 2.824, 8.78, .43, 3.13, .57, 0x867b68, 'concrete');
    }

    // Right end of the upper facade has its own double row of openings.
    b.box(R - .23, 8.61, 9.34, .46, 7.8, 2.76, ash, 'concrete');
    b.box(R - .21, 8.88, 7.08, .56, 7.62, 1.34, ash);
    for (let j = 0; j < 5; j++) {
      const z = 4.43 - j * 3.72;
      b.box(R + .006, 10.68, z, .189, 3.85, 2.97, j === 1 ? 0x363129 : 0x23211f, 'dark');
      b.box(R + .003, 6.68, z, .19, 2.85, 2.97, j === 4 ? 0x48433a : 0x2a2923, 'dark');
      b.box(R + .122, 8.73, z - 1.86, .233, 8.33, .29, ash);
      b.box(R + .084, 2.77, z, .175, 3.15, 3.34, night, 'dark');
    }
    b.box(R + .082, 4.78, 0, .54, 1.028, 33.65, 0xd1c4aa, 'civicMasonry');
    for(let j=0;j<5;j++) {
      const z=4.43-j*3.72;
      for(const h of [2.77,6.68,10.68]) {
        const height=h>9?3.84:2.86;
        b.box(R+.15,h,z,.129,height,.076,0x776a57,'metal');
        b.box(R+.135,h+.75,z,.128,.077,2.985,0x736658,'metal');
        if((j+Math.floor(h))%3===0) b.plane(R+.114,h,z+.768,1.42,height,0xffffff,'vitre',Math.PI/2);
      }
    }
    b.box(R + .062, 13.84, -.83, .215, 2.79, 31.7, ash, 'concrete');
    b.box(L + .18, 8.92, 11.42, .44, 7.6, 6.5, ash, 'concrete');
    b.box(C, roof, -.79, W + .32, .22, 31.94, tar, 'metal');
    b.box(C, roof + .16, 15.03, W + .32, .087, .38, metal, 'rust');
    b.box(8.42, roof + .54, -7.46, 13.7, 1.03, 6.42, ash, 'concrete');
    b.box(8.42, roof + 1.11, -7.46, 13.93, .12, 6.58, tar, 'metal');
    rooftop(b, 'ДВОРЕЦ КУЛЬТУРЫ', 2.78, roof + .53, 14.754, 23.54, 1.04, 0xb7b2aa, 0, .138);
    rooftop(b, 'ЭНЕРГЕТИК', 27.52, roof + .58, 14.754, 20.97, 1.56, 0xb16640, .28, .127);

    // Eight risers and the rusty guardrail at the old main entrance.
    stair(b, 23.06, 17.84, 18.35, floor, 8);
    distressedStair(b,r,23.06,17.84,18.35,8,floor);
    for(const x of [L+2.55,L+10.98,R-4.994]) {
      b.rod(x,floor+1,17.12,x,4.282,17.12,.032,0x814124,'rust');
      b.rod(x,.09,18.185,x,floor+.021,18.185,.047,0x8c4d2e,'rust');
      b.rod(x,floor+.021,18.185,x,floor+1,17.12,.035,0x78462b,'rust');
      b.block(x,18.185,.109,.109);
    }
    for(let j=0;j<68;j++) {
      const x=L+.3+r()*(W-.6);
      if(x>13.12&&x<33.004)continue;
      b.box(x,.491+r()*.481,17.797,.18+r()*.21,.099,.085,
            j%3?0x9d7955:0xb98d67,'shopBrick',.035,0,(r()-.5)*.064);
      if(j%5===0)spall(b,r,x,.088,18.05,5,.82,.39);
    }
    railing(b, L + .2, 13.52, floor, 17.61, .902, 1.87, true);
    railing(b, 32.6, R - .22, floor, 17.61, .902, 1.87, true);
    for (let i = 0; i < 25; i++) {
      const x = L + r() * W;
      if (x > 12.5 && x < 33.45) continue;
      b.box(x, .59, 17.793, .28 + r() * .874, .36 + .36 * r(), .084, ash, 'civicGrime',.013,0,.053);
    }

    // North wing and low gym joined by a narrower link, not a solid rectangle.
    b.box(29.59, 5.24, -25.19, 13.3, 10.48, 17.2, 0xd8d1c0, 'plaster');
    b.box(29.59, 10.51, -25.19, 13.56, .158, 17.38, tar, 'metal');
    b.block(29.59, -25.19, 13.3, 17.2);
    b.box(20.37, 5.46, -43.73, 44.32, 10.92, 19.9, 0xddd5c5, 'concrete');
    b.box(20.37, 11.02, -43.73, 44.58, .205, 20.13, tar, 'metal');
    b.block(20.37, -43.73, 44.32, 19.9);
    for (let i = 0; i < 14; i++) {
      const x = -.21 + 3.162 * i;
      for (const face of [-1, 1]) {
        if (face === 1 && x > 21.36 && x < 37.56) continue;
        const z = -43.73 + face * 9.98;
        b.box(x, 6.46, z, 2.993, 5.91, .126, i % 3 ? 0x344044 : 0x515755, 'glass');
        b.box(x, 6.46, z + face * .08, .093, 5.9, .137, edge, 'metal');
        b.box(x, 6.46, z + face * .105, 2.944, .091, .162, edge, 'metal');
        b.box(x - 1.49, 5.06, z + face * .08, .22, 9.81, .251, shell);
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 12; i++) {
        const x = -12.56 + i * 3;
        b.box(x, 2.94 + row * 4.07, -16.745, 2.06, 2.5, .154, i % 4 ? 0x3c4341 : 0x242728, 'glass');
        b.box(x, 2.94 + row * 4.07, -16.843, .077, 2.54, .06, edge, 'wood');
      }
    }
    return {width: 85.92, depth: 70.4, height: 21.54};
  };

  window.buildRestaurant = function buildRestaurant(b) {
    const r = random(1984);
    // Low dining wing set at right angles to the hotel; kitchen annex behind.
    b.box(0,.66,0,38.6,1.32,16.4,0xb7a58d,'shopBrick');
    b.box(0,1.29,.07,38.75,.19,16.63,0xcac0ad,'civicMasonry');
    b.block(0,0,38.61,16.41);
    // The dining hall and service return have distinct slabs and openings.
    // The rear wing reads across the square in front of the hotel, so it
    // must not be a single opaque box with detached windows.
    b.box(0,3.98,-7.95,38.58,5.17,.54,0x928878,'civicGrime');
    b.box(19.05,3.98,-1.43,.49,5.16,13.55,0xd4c7b1,'civicMasonry');
    b.box(-4.27,3.96,-8.98,20.05,7.92,.17,0x56493a,'civicGrime');
    b.box(-4.27,7.996,-9.49,20.22,.18,2.84,tar,'metal');
    b.block(-4.27,-9.49,20.05,2.71);
    for(const x of [-14.14,5.6]) b.box(x,3.96,-9.49,.302,7.92,2.69,0xb19e86,'shopBrick');
    b.box(-4.27,1.84,-9.73,20.05,3.68,2.18,0xcabda6,'shopBrick');
    b.box(-4.27,6.78,-9.73,20.05,2.30,2.18,0xd0c3b0,'shopBrick');
    for(let i=0;i<9;i++){
      const x=-13.27+i*2.23;
      b.box(x-.93,4.66,-9.71,.411,1.991,2.19,ash,'shopBrick');
      b.box(x+.917,4.66,-9.71,.37,1.991,2.19,ash,'shopBrick');
      b.box(x,4.64,-10.572,.083,1.98,.139,0x624b3d,'wood');
      b.box(x,5.12,-10.572,1.47,.072,.126,0x745a48,'wood');
      b.box(x,3.672,-10.722,1.717,.078,.469,0x918a7f,'metal',0,-.045);
      if(i%3!==0) b.plane(x-.36,4.66,-10.59,.671,1.918,0xffffff,'vitre');
      if(i%3!==2) b.plane(x+.36,4.66,-10.591,.669,1.918,0xffffff,'vitre');
    }
    for(const x of [-13.84,5.34]){
      b.rod(x,7.77,-11.033,x,.496,-11.033,.061,0x766350,'rust');
      b.rod(x,.496,-11.033,x,.197,-11.241,.062,0x675545,'rust');
      for(const h of [.63,2.65,5.81,7.45]) b.box(x,h,-10.974,.19,.059,.342,metal,'metal');
    }
    b.box(-5.3,7.21,-1.48,25.76,.95,11.84,0xddd2bb,'civicMasonry');
    b.box(-5.3,7.73,-1.48,25.93,.12,12.01,tar,'metal');
    b.box(0,6.72,.03,38.67,.69,16.52,0xcbbfa6,'civicMasonry');
    b.box(0,7.1,.03,38.74,.093,16.66,tar,'metal');
    b.box(-1.06,6.15,6.92,36.68,.71,4.23,slab,'civicMasonry');
    b.box(-1.06,6.54,6.92,36.79,.096,4.43,metal,'metal');
    b.box(-1.06,5.752,6.92,36.68,.082,4.21,0xcfc3af,'shopSoffit');
    soffit(b,r,-1,5.717,7.03,35.87,3.79,18);
    // Projected fascia is interrupted by separate vertical joints and rusting returns.
    for(let i=0;i<29;i++) {
      const px=-19.39+(i+.5)*36.68/29;
      b.box(px,6.15,9.047,1.248,.674,.066,i%3===0?0xc2b7a5:0xe2dbce,'civicGrime');
      if([7,13,16,19,24].includes(i)) b.box(px+.01,6.217,9.081,.52,.414,.038,0xa49481,'shopBrick',.018,0,-.013);
    }
    // A surviving rear service partition is visible through the broken bays.
    b.box(-7.31,3.77,-4.274,23.32,4.84,.137,0x746e60,'civicGrime');
    b.box(4.576,3.89,-.58,.22,4.99,7.39,0x736757,'civicGrime');
    for(let j=0;j<7;j++){
      const px=-17.1+j*3.23;
      b.box(px,2.74,-4.141,1.31,2.66,.139,0x312c29,'dark');
      if(j%2===0)b.box(px+.55,2.74,-3.932,.642,2.62,.08,0x49382a,'wood',.61);
      b.box(px,3.887,-3.969,1.48,.073,.164,0x988476,'wood');
    }
    b.box(-6.5,1.894,-1.16,10.72,1.034,.814,0x615347,'wood');
    b.box(-6.5,2.448,-1.16,10.862,.087,.963,0xbab4a5,'civicMasonry');
    b.box(18.14,3.60,5.384,2.23,4.48,.34,0xbcaf98,'civicMasonry');
    for(let i=0;i<=6;i++){
      const x=-19+6*i;
      b.box(x,3.62,7.79,.66,4.55,.81,0xd3cabc,'civicMasonry');
      b.box(x,3.62,-.52,.41,4.55,.46,0x756d5f,'civicMasonry');
      b.box(x,1.487,7.79,.71,.216,.858,0x714e3d,'civicGrime');
      b.plane(x,1.391,7.62,2.479,1.512,0x534031,'contact',0,-Math.PI/2);
      b.box(x,4.967,8.207,.207,.19,.035,0x453526,'rust');
      for(let j=0;j<6;j++) b.box(x,1.905+j*.662,8.201,.636,.646,.028,
        j===0&&i%2?0xa9a090:0xe3dbc8,'civicMasonry');
      spall(b,r,x,1.392,8.20,7,.99,.279);
      if(i===6)break;
      for(let j=0;j<3;j++){
        const sx=x+j*2+1;
        b.box(sx-.986,3.58,5.382,.093,4.38,.164,0x725942,'metal');
        b.box(sx,4.214,5.379,1.99,.093,.162,0x89745f,'metal');
        b.box(sx,5.605,5.38,1.99,.232,.21,0x66523e,'metal');
        if(r()>.22)b.plane(sx,4.864,5.376,1.901,1.218,0xffffff,'vitre');
        if(i<4) {
          b.box(sx,1.712,5.389,1.939,.648,.211,0x8c8172,'civicMasonry');
          b.box(sx,2.075,5.408,2.091,.074,.416,0x95816d,'metal');
          b.box(sx,3.151,5.382,.061,2.131,.141,0x675141,'wood');
          for(const d of [-1,1]) {
            if(r()>.48) b.plane(sx+d*.49,3.133,5.391,.927,2.068,0xffffff,'vitre');
          }
          if(i===1&&j===0) b.box(sx+.597,2.986,5.595,.094,2.631,.102,0x654730,'wood',.18,0,.423);
        } else {
          // Red-brown doors behind the inscription, as in Blecher #59.
          for(const side of [-1,1]){
            const a=(i===4&&j===1&&side===1)?.69:(r()-.47)*.073;
            leaf(b,sx+side*.952,1.391,5.427,.944,2.771,-side,a,
              j===0?0x673d2e:0x894834,false,true);
          }
          if(i===5&&j===2) b.box(sx,2.452,5.518,1.614,.148,.055,0x957356,'wood',0,0,.551);
        }
        spall(b,r,sx,1.39,5.822,4,1.61,.44);
      }
    }
    // West return under the arcade. One low aperture between otherwise blank
    // panels, not a row of four shop windows. OSM n7274995078 fixes a side
    // entrance but not its appearance: keep the leaf and collider closed.
    const wall=(l,r,bottom,top)=>{
      const n=Math.ceil((r-l)/.674);
      b.box(-19.032,(bottom+top)/2,(l+r)/2,.436,top-bottom,r-l,0x897e70,'civicGrime');
      for(let j=0;j<n;j++){
        const w=(r-l)/n;
        b.box(-19.274,(bottom+top)/2,(l+r)/2+w*(j-(n-1)/2),
          .058,top-bottom,w-.011,j%4?0xddd4c3:0xd3c9b8,'civicMasonry');
      }
    };
    wall(-8.14,-3.18,1.37,6.52);
    wall(-3.18,-1.14,1.37,1.614);
    wall(-3.18,-1.14,3.407,6.52);
    wall(-1.14,5.567,1.37,6.52);
    wall(5.567,6.931,3.714,6.52);
    wall(6.931,7.53,1.37,6.52);
    b.box(-19.142,1.594,-2.16,.592,.097,2.184,0x9b9589,'civicGrime',0,0,.029);
    for(const z of [-3.132,-2.16,-1.188])b.box(-19.083,2.512,z,.133,1.811,.078,0x614d42,'wood');
    for(const y of [1.681,3.037,3.363])b.box(-19.082,y,-2.16,.142,.077,1.991,0x5c493e,'wood');
    b.plane(-19.035,2.359,-2.646,.887,1.272,0xffffff,'vitre',-Math.PI/2);
    b.plane(-19.035,3.201,-1.674,.887,.233,0xffffff,'vitre',-Math.PI/2);
    // A short recessed return keeps the view inside the surviving volume.
    b.box(-17.054,2.838,-2.144,.14,3.052,3.658,0x675e51,'civicGrime');
    b.box(-18.083,2.838,-3.877,2.01,3.052,.137,0x706358,'civicGrime');
    b.box(-19.055,2.539,6.249,.106,2.313,1.36,0x5e4436,'wood');
    for(const z of [5.621,6.877])b.box(-19.093,2.539,z,.196,2.323,.106,0x624f42,'wood');
    for(const y of [1.441,3.654])b.box(-19.093,y,6.249,.191,.11,1.357,0x715645,'wood');
    b.box(11.04,4.529,5.616,8.53,.61,.112,0xa79882,'civicMasonry');
    b.box(11.04,4.865,5.641,8.577,.042,.192,0x76513a,'rust');
    b.label('Р Е С Т О Р А Н',10.044,4.527,5.691,4.482,.366,0x42565b);
    stair(b,5.23,8.384,23.2,1.383,8);
    distressedStair(b,r,5.23,8.384,23.2,8,1.383);
    railing(b,-19.11,-6.86,1.39,8.16,.86,2.7,true);

    return {width: 38.6, depth: 19.05, height: 8.1};
  };

  // See tools/COLONNADE.md. The beams are ABOVE the soffit, not a pergola.
  // Twelve axes fitted to the panorama, not posts at arbitrary OSM vertices.
  window.buildColonnade = function buildColonnade(w,site) {
    if(site?.id!=='w278811217')return;
    const b=w.builder(),f=w.field,randomize=random(278811217);
    const {sin,cos,atan2,hypot}=Math;
    const cx=-2.804,cz=-33.094,angle=([x,z])=>atan2(x-cx,cz-z);
    const at=(a,r)=>[cx+r*sin(a),cz-r*cos(a)];
    const p=site.points,first=f.shapes.length;
    // The exported contour has 22 turns. Keep both ties at the palace and
    // the abrupt return on to the restaurant wall, not a free-standing arc.
    const front=[p[21],...p.slice(0,10)],rear=p.slice(10,21).reverse();
    const profile=path=>{
      const a=angle(path[0]),span=angle(path.at(-1))-a;
      const knots=path.map(q=>({u:(angle(q)-a)/span,q,r:hypot(q[0]-cx,q[1]-cz)}));
      const sample=u=>{
        let i=1;
        while(i<knots.length-1&&u>knots[i].u)i++;
        const A=knots[i-1],B=knots[i],t=(u-A.u)/(B.u-A.u);
        // The faceted north-east seam is a shared party wall. Do not bend it.
        if(path===rear&&i>=knots.length-2)return mix(A.q,B.q,t);
        return at(a+u*span,A.r+(B.r-A.r)*t);
      };
      return {a,span,knots,sample};
    };
    const mix=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];
    const inside=profile(front),outside=profile(rear);
    const clamp=t=>Math.max(0,Math.min(1,t));
    const atAngle=t=>clamp((t-inside.a)/inside.span);
    const ease=t=>clamp(t)**2*(3-2*clamp(t));
    const rise=u=>.752*ease((u-.508)/.282);
    const deck=u=>.172+rise(u);
    const soffit=u=>4.237+rise(u);
    const mid=u=>mix(inside.sample(u),outside.sample(u),.5);
    const xyz=(q,y)=>[q[0],y,q[1]];
    const floors=[];
    // Walking height comes from the same triangles that draw the treads.
    function triangle(mat,a,c,d,tint,scale,walkable){
      const uv=([x,y,z])=>[x/scale,z/scale];
      w.triangle(mat,a,c,d,uv(a),uv(c),uv(d),tint);
      if(!walkable)return;
      const v=c[0]-a[0],s=c[2]-a[2],t=d[0]-a[0],e=d[2]-a[2];
      floors.push({x:a[0],y:a[1],z:a[2],v,s,t,e,inv:1/(v*e-t*s),
        dy:c[1]-a[1],dz:d[1]-a[1],lo:Math.min(a[0],c[0],d[0]),hi:Math.max(a[0],c[0],d[0])});
    }
    function surface(mat,A,B,C,D,tint,scale=3.4,walkable=false){
      triangle(mat,A,B,C,tint,scale,walkable);triangle(mat,A,C,D,tint,scale,walkable);
    }
    const length=(A,B)=>hypot(B[0]-A[0],B[1]-A[1]);
    function beam(A,B,y,z,h,d,color,mat,extra=0){
      const L=length(A,B);
      b.box((A[0]+B[0])/2,(y+z)/2,(A[1]+B[1])/2,hypot(L,z-y)+extra,h,d,
        color,mat,atan2(A[1]-B[1],B[0]-A[0]),0,atan2(z-y,L));
    }
    function barrier(A,B,width){
      b.block((A[0]+B[0])/2,(A[1]+B[1])/2,length(A,B),width,atan2(A[1]-B[1],B[0]-A[0]));
    }
    const stone=[0xdcd5c7,0xd1cabc,0xe2dbcc,0xded7c6,0xcac0b2];
    function fascia(A,B,y,z){
      const L=length(A,B),s=(A[1]-B[1])/L,c=(B[0]-A[0])/L;
      const out=(q,d)=>[q[0]+s*d,q[1]+c*d];
      beam(out(A,-.079),out(B,-.079),y+.452,z+.452,.904,.161,0x776b5e,'civicGrime',.029);
      beam(out(A,.021),out(B,.021),y+.461,z+.461,.865,.056,
        stone[Math.floor(randomize()*stone.length)],'civicMasonry',-.012);
      beam(out(A,-.041),out(B,-.041),y+.922,z+.922,.061,.237,0xb7b5a9,'metal',.019);
      beam(out(A,.006),out(B,.006),y+.014,z+.014,.049,.119,0x805444,'rust',.011);
    }
    // Cut each fitted curve at its original controls and at narrow stone
    // panel joints. The front and rear strips meet at identical stations.
    const anchors=[...new Set([...inside.knots,...outside.knots].map(n=>n.u))].sort((a,b)=>a-b);
    const stations=[0];
    for(let i=1;i<anchors.length;i++){
      const lo=anchors[i-1],hi=anchors[i],n=Math.max(1,Math.round((hi-lo)*101));
      for(let k=1;k<=n;k++)stations.push(lo+(hi-lo)*k/n);
    }
    const stair=(u,j)=>{
      const a=inside.a+u*inside.span,q=inside.sample(u),d=.39-j*.352;
      return [q[0]+d*sin(a),q[1]-d*cos(a)];
    };
    // A low ledge at the west approach spreads to a broad flight at
    // the restaurant. The rear approach grades down towards the park.
    const backY=u=>.172+rise(u)*ease((u-.725)/.059);
    const footY=(u,j)=>.172+rise(u)*(1-j/5);
    const seal=(A,B,h,k)=>{
      beam(A,B,h/2-.035,k/2-.035,Math.max(h,k)+.085,.102,0x857869,'civicGrime',.012);
      if(Math.max(h,k)>.21)barrier(A,B,.105);
    };
    for(let i=1;i<stations.length;i++){
      const u=stations[i-1],v=stations[i],y=soffit(u),z=soffit(v);
      const A=inside.sample(u),B=inside.sample(v),C=outside.sample(v),D=outside.sample(u);
      surface('shopSoffit',xyz(D,y),xyz(C,z),xyz(B,z),xyz(A,y),0xc9c3af,2.6);
      surface('paving',xyz(A,y+.221),xyz(B,z+.221),xyz(C,z+.221),xyz(D,y+.221),0xbab5a8,3.9);
      fascia(A,B,y,z);
      if(v<=outside.knots.at(-2).u+1e-8)fascia(C,D,z,y);
      const E=mid(u),F=mid(v);
      beam(E,F,y+.433,z+.433,.451,.306,0xa69e8c,'civicGrime',.008);
      const g=deck(u),h=deck(v);
      surface('paving',xyz(stair(u,0),g),xyz(stair(v,0),h),xyz(F,h),xyz(E,g),0xd6d2c8,3.92,true);
      surface('paving',xyz(E,g),xyz(F,h),xyz(C,backY(v)),xyz(D,backY(u)),0xc4bfb3,3.92,true);
      for(let j=1;j<=5;j++){
        const H=footY(u,j),K=footY(v,j),P=stair(u,j-1),Q=stair(v,j-1);
        surface('paving',xyz(stair(u,j),H),xyz(stair(v,j),K),xyz(Q,K),xyz(P,H),
          j%2?0xccc6b7:0xd6cec3,3.92,true);
        const delta=Math.max(g-H,h-K)/j;
        if(delta>.001){
          beam(P,Q,H+.5*delta,K+.5*delta,delta+.012,.021,0xb4aa96,'civicGrime',.008);
          beam(P,Q,footY(u,j-1)-.012,footY(v,j-1)-.012,.025,.059,0xbeb39f,'stone',.009);
        }
      }
      beam(stair(u,5),stair(v,5),.059,.059,.217,.092,0x857967,'stone',.011);
      seal(D,C,backY(u),backY(v));
    }
    for(const [u,reverse] of [[0,true],[1,false]]){
      const A=inside.sample(u),D=outside.sample(u),Y=soffit(u);
      const pieces=Math.ceil(length(A,D)/.692);
      for(let j=0;j<pieces;j++){
        const P=mix(A,D,j/pieces),Q=mix(A,D,(j+1)/pieces);
        fascia(reverse?Q:P,reverse?P:Q,Y,Y);
      }
      seal(stair(u,0),D,deck(u),backY(u));
      for(let j=1;j<=5;j++)seal(stair(u,j-1),stair(u,j),footY(u,j),footY(u,j));
    }
    const axes=[],start=-.3669,pitch=.1182,R=50.651;
    for(let i=-1;i<23;i++){
      const a=start+pitch*i/2,u=atAngle(a);
      const E=inside.sample(u),F=outside.sample(u),h=soffit(u);
      beam(E,F,h+.451,h+.451,.466,.316,0xbcb2a2,'civicMasonry',-.135);
      if(i<0||i%2)continue;
      const [x,z]=at(a,R),floor=deck(u);
      axes.push([x,z]);const m=w.builder(x,z,-a);
      const H=h-floor;
      m.box(0,floor+.5*H,0,.649,H+.032,1.268,0x8c8275,'civicGrime');
      m.box(0,floor+.047,0,.754,.358,1.385,0x684338,'stone');
      m.box(0,floor+.224,0,.741,.021,1.374,0x54382e,'metal');
      // Pale returns wrap the pier. Dark, irregular seams remain recessed.
      for(const side of [-1,1]){
        for(let j=0;j<5;j++){
          const dy=(H-.236)/5,t=floor+.237+(j+.5)*dy;
          m.box(0,t,side*.649,.707,dy-.006,.048,stone[(j+i)%5],'civicMasonry');
          for(const d of [-1,1])
            m.box(side*.338,t,d*.315,.054,dy-.007,.621,stone[(j+i+1)%5],'civicMasonry');
        }
      }
      // Only the small unlit mounting seen on the side facing the square.
      m.box(0,h-.783,.681,.247,.233,.026,0x5e5147,'rust');
      m.box(.035,h-.794,.745,.141,.086,.129,0x493932,'metal');
      m.box(.094,h-.729,.815,.066,.213,.043,0x593e30,'rust');
      for(const d of [-1,1])m.rod(d*.091,h-.715,.689,d*.091,h-.715,.708,.016,0x3c342f,'metal');
      if(u<.5||u>.795)m.plane(0,floor+.004,0,1.86,2.21,0x675343,'contact',0,-Math.PI/2);
      m.block(0,0,.761,1.39);
    }
    // Three opaque boards span only the westernmost bay, not the central
    // approach. No unsupported poster artwork, date or letters are supplied.
    const [A,B]=axes,L=length(A,B),frame=w.builder(...A,atan2(A[1]-B[1],B[0]-A[0]));
    const W=(L-.692)/3;
    for(let i=0;i<3;i++){
      const x=.346+(i+.5)*W;
      frame.box(x,2.194,.036,W-.036,2.118,.114,[0x564f42,0x624237,0x49453b][i],'metal');
      for(const y of [1.124,3.264])frame.box(x,y,.036,W,.059,.164,0x776856,'rust');
      for(const side of [-1,1])frame.box(x+side*(W/2-.016),2.194,.036,.035,2.154,.154,0x665141,'rust');
    }
    frame.block(L/2,.036,L-.681,.171);
    const previous=f.stepAt?.bind(f);
    f.stepAt=(x,z)=>{
      if(x>=-28&&x<=43&&z>=-88&&z<=-56){
        for(const q of floors){
          if(x<q.lo||x>q.hi)continue;
          const dx=x-q.x,dz=z-q.z;
          const a=(dx*q.e-dz*q.t)*q.inv,c=(dz*q.v-dx*q.s)*q.inv;
          if(a>=-1e-7&&c>=-1e-7&&a+c<=1.0000001)return q.y+a*q.dy+c*q.dz;
        }
      }
      return previous?.(x,z)??0;
    };
    const apron=[...stations.map(u=>stair(u,5)),...stations.map(outside.sample).reverse()];
    w.arcadeApron=f.register(apron,'soil');
    // The old two edge rows affected the shared planting PRNG. Retain their
    // exclusion strips ONLY for the tree lottery: introducing one new solid
    // before that pass would reshuffle trees in unrelated districts. Never
    // insert these sampling masks into the player's collision field.
    const real=new Set(f.shapes.slice(first)),mask=new Zone.Field();
    for(let i=1;i<10;i++){
      const A=front[i],D=i===9?[36.16,-70.75]:rear[i];
      for(const k of [.085,.915])mask.register(Zone.rect(...mix(A,D,k),.645,.73,atan2(A[0]-D[0],A[1]-D[1])));
    }
    const soil=Object.create(f);
    soil.at=(x,z)=>{
      const near=f.at(x,z);
      if(x< -30||x>45||z< -90||z> -55)return near;
      return near.filter(o=>!real.has(o)).concat(mask.at(x,z));
    };
    w.arcadeSeed={soil,mask};
    return {axes,ribs:24,height:soffit(1)+.953};
  };

  // Distinct from the low restaurant next to the hotel: the two-sided roof
  // sign belongs on the shopping centre (r4122139). Exterior photo:
  // https://commons.wikimedia.org/wiki/File:Pripyat_-_Restaurant.jpg
  window.buildMarketSign = function buildMarketSign(b) {
    // A tangent frame on each of the two mapped edges of the corner.
    const a = [-94.78, 32.01], corner = [-81.06, 22.7], d = [-95.4, 1.67];
    function face(p, q, count, signX, signW) {
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const yaw = Math.atan2(p[1] - q[1], q[0] - p[0]);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const project = (x, y, z) => [p[0] + x*c + z*s, y, p[1] - x*s + z*c];
      const f = {
        box(x, y, z, w, h, depth, tint, mat, ry = 0, rx = 0, rz = 0) {
          b.box(...project(x, y, z), w, h, depth, tint, mat, yaw + ry, rx, rz);
        },
        rod(x1, y1, z1, x2, y2, z2, radius, tint, mat) {
          b.rod(...project(x1, y1, z1), ...project(x2, y2, z2), radius, tint, mat);
        }
      };
      // Square voids sit behind pale relief panels; keep the glazing below.
      const offset = count === 4 ? .8 : 4.65;
      f.box(length / 2, 4.53, .307, length, 1.04, .296, shell, 'concrete');
      f.box(length / 2, 7.61, .307, length, 1.13, .296, shell, 'concrete');
      f.box(offset / 2, 6.05, .307, offset, 2.03, .296, shell, 'concrete');
      for (let i = 0; i < count; i++) {
        const x = offset + i * 2.81;
        f.box(x + .925, 6.05, .108, 1.85, 2.03, .113, i % 3 ? 0x292724 : 0x3f4544, 'glass');
        f.box(x + 2.335, 6.05, .307, .97, 2.03, .296, shell, 'concrete');
        f.box(x + .925, 5.041, .27, 1.878, .066, .433, edge, 'metal');
      }
      const end = offset + count * 2.81;
      f.box((end + length) / 2, 6.05, .307, length - end, 2.03, .296, shell, 'concrete');
      f.box(signX, 8.311, .034, signW + .34, .18, .38, metal, 'rust');
      rooftop(f, 'РЕСТОРАН', signX, 8.663, .034, signW, 1.18, 0x9d694b, 0, .107);
    }
    b.box(corner[0], 4.15, corner[1], .985, 8.3, .974, shell, 'concrete', .595);
    face(a, corner, 4, 7.73, 13.42);
    face(corner, d, 7, 9.73, 15.18);
    return {width: 25.45, depth: 16.58, height: 9.94};
  };
})();
