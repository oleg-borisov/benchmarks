/*
 * Lazurnyi / Avanhard. OSM w84141808 and w84141566 © OpenStreetMap
 * contributors (ODbL): https://www.openstreetmap.org/copyright .
 * See tools/SPORT.md for photo dates and limits. No photographic billboards.
 */
window.buildSports = function buildSports(b, world) {
  'use strict';
  const ash = 0xb5b0a1, trim = 0x726f61, steel = 0x494843, tar = 0x3e403c;
  const rust = 0x985e43, enamel = 0x678c96, blue = 0x769fa0, cream = 0xd8d2bb;
  const skins = [0xc5c1a9, 0xd5cfbc, 0xbab9ad, 0xc3bca9, 0x9a988a, 0xd3cdbf];
  const metals = [rust, 0x835338, 0x695345, 0x764633, 0x664732];
  const halfPi = Math.PI / 2;
  let seed = 26041986;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand() * a.length)];

  // Metres. Local U follows the surveyed edge, V points to its right.
  function frame(name, start, end) {
    const pts = window.PRIPYAT_MAP.buildings.find(q => q.landmark === name).points;
    const [x0, z0] = pts[start], [x1, z1] = pts[end];
    const yaw = Math.atan2(z0 - z1, x1 - x0);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const X = (u, v) => x0 + u * c + v * s;
    const Z = (u, v) => z0 - u * s + v * c;
    const local = (x,z) => [(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c];
    const box = (u, y, v, w, h, d, color, mat = 'concrete', ry = 0, rx = 0, rz = 0) =>
      b.box(X(u, v), y, Z(u, v), w, h, d, color, mat, yaw + ry, rx, rz);
    const rod = (u, y, v, q, t, p, r, color, mat = 'metal', sides = 6) =>
      b.rod(X(u, v), y, Z(u, v), X(q, p), t, Z(q, p), r, color, mat, sides);
    const plane = (u,y,v,w,h,col,mat,ry=0,rx=0,rz=0) =>
      b.plane(X(u,v),y,Z(u,v),w,h,col,mat,yaw+ry,rx,rz);
    const block = (u, v, w, d) => b.block(X(u, v), Z(u, v), w, d, yaw);
    const label = (text,u,y,v,w,h,col,ry=0) => b.label(text,X(u,v),y,Z(u,v),w,h,col,yaw+ry);
    // Axis aligned ranges keep structure, perforations and collision in one frame.
    const wall = (l,r,lo,hi,a,d,col,mat='civicGrime') =>
      box((l+r)/2,(lo+hi)/2,(a+d)/2,r-l,hi-lo,d-a,col,mat);
    const fence = (l,r,a,d) => block((l+r)/2,(a+d)/2,r-l,d-a);
    const cover = (l,r,a,d) => world?.field.register([[l,a],[r,a],[r,d],[l,d]]
      .map(([u,v])=>[X(u,v),Z(u,v)]),'covered');
    return {box,rod,plane,block,label,wall,fence,cover,local};
  }

  // Metric joints with antialiasing. A shared, low-frequency patina crosses
  // several tiles, rather than resetting to bright random noise at each joint.
  // The concrete / moss scans already shipped with the city supply the wear.
  function lining(name,sx,sy,brick=false) {
    const mats=world?.materials;
    if (!mats?.concrete || mats[name])return;
    const mat=mats.concrete.clone();
    mat.roughness=brick?.91:.58;
    mat.normalScale.set(.27,.27);
    mat.customProgramCacheKey=()=>name;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.patina={value:mats.stone.map};
      shader.uniforms.crazing={value:mats.plaster.map};
      shader.vertexShader='varying vec2 tileCoord; varying vec3 site;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 size0=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec2 metric=abs(normal.x)>.8?size0.zy:abs(normal.y)>.8?size0.xz:size0.xy;
          tileCoord=uv*metric;
          site=(instanceMatrix*vec4(position,1.)).xyz;
          vMapUv=tileCoord*.386+instanceMatrix[3].xz*.25;
          vNormalMapUv=vMapUv;
          vRoughnessMapUv=vMapUv;
        #endif`);
      shader.fragmentShader='varying vec2 tileCoord; varying vec3 site; uniform sampler2D patina,crazing;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 st=tileCoord/vec2(${sx},${sy});
        vec2 fw=max(fwidth(st),vec2(.0001));
        ${brick?'st.x+=.5*mod(floor(st.y),2.);':''}
        vec2 d=abs(fract(st+.5)-.5);
        vec2 seam=1.-smoothstep(vec2(.013)-fw*.5,vec2(.014)+fw*.5,d);
        float grout=max(seam.x,seam.y)*(1.-smoothstep(.15,.83,max(fw.x,fw.y)));
        float variation=fract(sin(dot(mod(floor(st),vec2(123.)),vec2(18.921,3.994)))*1424.13);
        vec2 uv0=vec2(site.x*.7+site.z,site.y+.47*site.x-.28*site.z);
        vec3 spall=texture2D(crazing,uv0*.212).rgb;
        float breakage=smoothstep(.088,.171,spall.g+.013*variation);
        float mould=texture2D(patina,uv0*.23).g;
        float wear=smoothstep(.037,.193,mould+spall.r*.21);
        vec3 film=texture2D(map,vMapUv).rgb;
        vec3 tile=vec3(${brick?'1.02':'1.22'})*(.947+.1*variation)*(.797+1.01*film);
        tile*=mix(vec3(.48,.44,.325),vec3(1.),wear)*(.58+.42*breakage);
        diffuseColor.rgb*=tile*(1.-grout*.57);`);
    };
    mats[name]=mat;
  }
  lining('sportTile',.152,.152);
  lining('sportBrick',.257,.082,true);

  function pool() {
    const {box,rod,plane,label,wall,fence,cover,local} = frame('pool',8,7);
    const deck = 4.18, landing = .79, risers = 22, run = .27;
    const rise = (deck - landing) / risers;
    const blueWhite = 0xbaccc8, paint = 0x8db7b7;
    // The lift to the deck is an inferred circulation route, not a measured
    // floor plan. One door, one stair flight, no teleport or invisible ramp.
    cover(0,33.74,0,35.33);
    cover(22.8,33.74,35.33,38.23);
    cover(24.35,27.35,-3.04,0);
    fence(0,.65,0,35.33);
    fence(0,24.88,0,.4);
    fence(26.82,33.74,0,.4);
    fence(0,18.55,34.93,35.33);
    fence(18.55,33.74,3.94,35.33);
    fence(22.8,33.74,35.33,38.23);
    fence(22.8,29.56,38.23,49.88);
    fence(22.8,41.06,49.88,56.53);
    fence(27.5,33.74,.4,3.94);
    fence(18.55,24.55,.4,.91);
    fence(1.94,15.96,4.74,29.76);
    for(const x of [1.65,16.25])for(const z of [8.14,25.24])fence(x-.05,x+.05,z-.31,z+.31);
    fence(8.86,10.06,2.38,4.75);
    if (world) {
      const field=world.field, prev=field.stepAt?.bind(field);
      field.stepAt=(x,z)=>{
        if (x > -600 && x < -516 && z > -117 && z < -46) {
          const [u,v]=local(x,z);
          if(u>=24.35 && u<=27.35 && v>=-3.04 && v<0)
            return landing/5*Math.min(5,1+Math.floor((v+3.04)/.31));
          if(u>=0 && u<=27.5 && v>=0 && v<=35.33) {
            if (u<=18.61) return deck;
            if (u<24.55) return landing+Math.min(risers,1+Math.floor((24.55-u)/run))*rise;
            return landing;
          }
        }
        return prev?.(x,z) || 0;
      };
    }

    // True perforations: strips of wall end at the reveals; no painted black
    // rectangles behind the glass. Openings in a Z-facing wall, measured in metres.
    function band(l,r,lo,hi,z,width,cuts,color=cream,material='civicGrime') {
      let left=l;
      for(const [x,w] of cuts){
        if(x-w/2>left)wall(left,x-w/2,lo,hi,z,z+width,color,material);
        left=x+w/2;
      }
      if(r>left)wall(left,r,lo,hi,z,z+width,color,material);
    }
    function sash(x,z,y,w,h,sign=-1) {
      const face=z+sign*.063;
      for(const edge of [-1,1]){
        box(x+edge*(w/2-.04),y,z,.083,h,.112,pick(metals),'metal');
        box(x,y+edge*(h/2-.04),z,w,.083,.118,pick([steel,trim,ash]),'metal');
        if(rand()>.24)plane(x+edge*w*.25,y,z,w*.5-.08,h-.10,0xffffff,'vitre');
      }
      box(x,y,face,.071,h,.085,trim,'metal');
      box(x,y-h/2,face+sign*.02,w+.15,.055,.47,ash,'metal',0,sign*.08);
    }
    function roof(l,r,a,d,top) {
      wall(l,r,top-.39,top,a,d,0x928e7f);
      wall(l-.105,r+.105,top,top+.115,a-.11,d+.11,tar,'metal');
      for(const z of [a,d])box((l+r)*.5,top+.17,z,r-l+.24,.17,.18,steel,'metal');
    }
    // Building 3: square clock and escape ladder on the short end. Three
    // stacked rows; the lowest row terminates in an offset canopied door.
    roof(0,22.8,0,35.33,13.33);
    roof(22.8,33.74,0,38.23,13.33);
    const windows = [[11.45,2.04],[16.27,2.10],[21.03,2.12],[25.85,2.08]];
    const small = windows.slice(0,3), door=[25.85,1.94];
    band(0,33.74,0,1.42,0,.4,[door]);
    band(0,33.74,1.42,2.74,0,.4,[...small,door]);
    band(0,33.74,2.74,3.14,0,.4,[door]);
    wall(0,33.74,3.14,4.19,0,.4,cream);
    for(const [x,w] of small)sash(x,.145,2.08,w,1.32);
    const tall=[4.93,8.48];
    band(0,33.74,4.19,4.95,0,.4,[tall]);
    band(0,33.74,4.95,6.52,0,.4,[tall,...windows]);
    band(0,33.74,6.52,8.5,0,.4,[tall]);
    band(0,33.74,8.5,10.07,0,.4,[tall,...windows]);
    band(0,33.74,10.07,10.33,0,.4,[tall]);
    wall(0,33.74,10.33,12.94,0,.4,ash);
    for (const [x,w] of windows)for (const y of [5.735,9.285])sash(x,.145,y,w,1.57);
    // Narrow facing strips with missing sections / exposed substrate.
    for(let i=0;i<61;i++){
      const x=(i+.5)*33.74/61;
      if([10,14,15,46].includes(i))continue;
      box(x,11.81,-.035,.535,2.94,.07,pick(skins),'civicGrime');
      if((x>.41&&x<9.44)||windows.some(([u,w])=>Math.abs(u-x)<w/2+.26))continue;
      box(x,7.23,-.026,.535,6.16,.052,pick(skins),'civicGrime');
    }
    for (let j=0;j<=8;j++)box(.69+j*1.06,7.26,.15,.075,6.14,.155,pick(metals),'rust');
    for (const y of [4.23,6.39,8.91,10.29])box(4.93,y,.16,8.48,.085,.17,trim,'metal');
    // North-end glazing ends cleanly at concrete piers.
    for(const [j,k] of [[0,2],[4,2],[6,1],[7,2]]) {
      const cuts=[4.23,6.39,8.91,10.29];
      plane(1.22+j*1.06,(cuts[k]+cuts[k+1])/2,.16,1.01,cuts[k+1]-cuts[k]-.05,0xffffff,'vitre');
    }
    box(4.93,4.15,-.04,8.82,.12,.52,trim,'stone');
    box(4.93,10.38,-.045,8.84,.17,.4,0x837968,'stone');

    // Access stair and threshold. The two outer strips are not climbable sides.
    wall(24.35,27.35,.04,landing,-1.80,.4,0x827c6c,'stone');
    for(let i=0;i<4;i++){
      const z=-3.04+(i+.5)*.31, h=(i+1)*landing/5;
      box(25.85,h/2,z,3,h,.31,pick(skins),'stone');
      box(25.85,h-.006,z-.143,3.015,.035,.064,0x89887c,'concrete');
    }
    for(const side of [-1,1]){
      const x=25.85+side*1.452;
      fence(x-.062,x+.062,-3.04,-.03);
      for(const [z,y] of [[-.12,landing],[-1.8,landing],[-2.97,.16]])
        rod(x,y,z,x,y+.82,z,.029,rust,'rust');
      for(const y of [.44,.82]){
        rod(x,landing+y,-.04,x,landing+y,-1.8,.028,rust,'rust');
        rod(x,landing+y,-1.8,x,.16+y,-2.97,.028,rust,'rust');
      }
      box(25.85+side*.946,1.97,.108,.11,2.37,.156,0x847857,'metal');
      rod(x,3.28,-1.53,x,3.72,-.025,.036,trim);
    }
    box(25.85,3.25,-.802,3.51,.107,1.86,trim,'metal',0,-.038);
    box(25.85,3.19,-1.737,3.54,.114,.056,rust,'rust');
    for (let j=0;j<7;j++)box(24.4+j*.48,3.18,-.883,.041,.107,1.71,steel,'metal',0,-.038);

    // Flat square clock casing sits on top of the roof, not on the curtain wall.
    const clockX=32.25, clockY=14.32;
    box(clockX,clockY,.23,1.84,1.84,.27,tar,'metal');
    box(clockX,clockY,.078,1.7,1.7,.046,0x95afb1,'paint');
    for(let j=1;j<=12;j++){
      const a=j*Math.PI/6,dx=-Math.sin(a),dy=Math.cos(a);
      label(String(j),clockX+dx*.676,clockY+dy*.676,.046,j<10?.11:.19,.15,0x2a353b,Math.PI);
    }
    rod(clockX,clockY,.015,clockX+.269,clockY+.456,.015,.025,tar);
    rod(clockX,clockY,.004,clockX-.081,clockY+.64,.004,.018,steel);
    rod(clockX,clockY,-.041,clockX,clockY,.036,.059,steel,'metal',12);
    for(const x of [28.85,29.59]){
      rod(x,2.24,-.53,x,14.1,-.53,.036,rust,'rust');
      for(let j=0;j<5;j++)rod(x,2.82+j*2.39,-.53,x,2.82+j*2.39,0,.034,rust,'rust');
      for(let j=0;j<8;j++){
        const theta=Math.PI*j/8,next=Math.PI*(j+1)/8;
        rod(x,14.1+.36*Math.sin(theta),-.17-.36*Math.cos(theta),
            x,14.1+.36*Math.sin(next),-.17-.36*Math.cos(next),.034,rust,'rust');
      }
      rod(x,14.1,.19,x,13.45,.19,.035,rust,'rust');
      rod(x,.1,-1.55,x,1.24,-.452,.035,trim,'rust');
    }
    for(let j=0;j<37;j++)rod(28.85,2.4+j*.30,-.53,29.59,2.4+j*.30,-.53,.022,pick(metals),'rust');
    for(let j=0;j<5;j++)rod(28.85,.13+j*.256,-1.5+j*.25,29.59,.13+j*.256,-1.5+j*.25,.023,trim,'rust');
    fence(28.8,29.64,-1.55,-.03);

    // Two-storey open lattice, Building 2. Concrete piers, paired slender rusty
    // bars, grated intermediate catwalk, former gym visible on the upper floor.
    wall(33.35,33.74,0,12.94,0,.62,ash);
    wall(33.35,33.74,0,12.94,37.61,38.23,ash);
    wall(33.29,33.74,0,.83,.62,37.61,ash,'stone');
    wall(33.29,33.74,10.64,12.94,.62,37.61,ash);
    wall(33.13,33.98,.71,.87,.55,37.69,ash,'stone');
    for(let i=0;i<70;i++){
      const v=.65+(i+.5)*.527;
      box(33.777,11.947,v,.073,2.597,.515,pick(skins),'civicGrime');
      if(i%6===1)box(33.829,12.86,v,.035,.134,.148,steel,'metal');
    }
    const step=36.99/24;
    for(let j=0;j<=24;j++){
      const z=.62+j*step;
      if(j%4===0){
        box(33.28,5.75,z,.44,9.78,.37,pick([paint,ash,blue]),'civicGrime');
        box(33.32,10.37,z,.574,.54,.48,ash,'concrete');
      }
      for(const delta of [-.061,.061]){
        const col=pick([0x957151,0x806347,0x855a3e,0x88774d,0x747c4c]);
        box(33.686,5.75,z+delta,.132,9.8,.046,col,'rust');
        box(33.75,5.75,z+delta,.036,9.8,.075,col,'metal');
      }
      if(j===24)continue;
      if (j%3===0)rod(33.425,7.3,z,33.06,6.99,z,.03,trim,'rust');
      if (j%4===1)rod(33.67,4.14,z+.04,33.69,4.14,z+step-.046,.024,rust,'rust');
      if(j===3||j===16||j===21)plane(33.67,9.01,z+.77,1.4,3.126,0xffffff,'vitre',halfPi);
    }
    for(const z of [.63,6.78,12.96,19.1,25.27,31.43,37.6]){
      box(28.05,10.69,z,10.84,.76,.305,0x948f82);
      // Overhead I-beams are seated both on the piers and on the upper slab.
      box(28.05,11.98,z,10.84,1.96,.14,0x827a6a);
      box(28.02,12.88,z,10.84,.136,.421,ash,'civicGrime');
      box(28.1,10.37,z,10.89,.209,.526,ash,'civicGrime');
    }
    for(const y of [4.23,7.39]) {
      for(const q of [33.09,33.53])rod(q,y,.65,q,y,37.63,.042,trim,'rust');
      for(let j=0;j<158;j++){
        const z=.67+j*.233;
        if(j>=38&&j<=42)continue;
        rod(33.09,y,z,33.53,y,z,.017,pick(metals),'rust');
      }
    }
    // Side enclosure with true gaps and stairwell. A floor only where there
    // is a room; the stairwell stays open up to the ceiling.
    wall(18.55,33.54,.48,landing,.4,35.33,0x99937e,'stone');
    wall(22.8,33.54,.48,landing,35.33,38.23,0x99937e,'stone');
    wall(27.5,33.54,3.87,deck,.4,35.27,ash);
    wall(18.55,27.5,3.87,deck,4.12,35.27,ash);
    wall(22.84,33.54,3.87,deck,35.27,38,ash);
    wall(18.52,18.79,0,12.94,3.94,35.33,0x9b9e8c);
    wall(18.52,18.79,7.34,12.94,.4,3.94,0x959582);
    wall(27.5,27.72,.79,10.36,.4,4.12,0x7d9791);
    wall(18.65,27.51,.79,10.36,3.94,4.12,0xb6b8ad);
    wall(18.55,24.55,.65,6.17,.4,.91,0x9faeaa);
    for(let i=0;i<risers;i++){
      const x=24.55-(i+.5)*run, h=landing+(i+1)*rise;
      box(x,(h+.63)/2,2.42,run,h-.63,3.035,pick(skins),'stone');
      box(x+run*.45,h-.008,2.42,.051,.041,3.035,0x909188,'concrete');
    }
    for(const z of [.961,3.888]){
      for(let i=0;i<risers;i+=3){
        const x=24.55-(i+.5)*run,y=landing+(i+1)*rise;
        rod(x,y,z,x,y+.83,z,.023,trim,'rust');
      }
      rod(24.55,landing+.91,z,18.61,deck+.91,z,.045,0x73543e,'wood');
    }
    // Behind the open steel lattice: gym hall, exposed slabs, lamps'
    // suspension lines and damaged blue stair returns seen through the corner.
    wall(22.64,22.94,deck,12.94,4.12,35.33,0x8eaaa8);
    wall(22.64,22.94,.79,deck,4.12,35.33,0x577578);
    for(let i=0;i<6;i++){
      const z=4.58+5.88*i;
      box(27.12,2.39,z,.345,3.16,.35,ash);
      box(27.92,3.66,z,10.82,.398,.36,0x817e77);
      for(const y of [1.73,2.66])rod(22.88,y,z,22.88,y,z+1,.044,rust,'rust');
    }
    wall(22.8,33.74,0,12.94,37.86,38.23,ash);
    wall(22.8,23.13,0,12.94,35.33,37.86,ash);
    for(let i=0;i<12;i++){
      const z=4.54-i*.297, y=deck+.22*i;
      box(30.47,y,z,2.19,.222,.315,0x878676,'stone');
      box(30.47,y+.104,z+.138,2.23,.04,.05,ash);
    }
    box(30.44,6.72,.82,2.32,.314,.96,ash);
    for(const x of [29.46,31.49]) {
      rod(x,5.08,4.53,x,7.58,1.25,.04,rust,'rust');
      for(let i=0;i<=11;i++)rod(x,deck+.216*i,4.51-i*.296,x,5.08+.219*i,4.51-i*.296,.018,rust,'rust');
    }
    // Short end and lower connector. Side/rear cupboards and secondary pool
    // spaces are not documented as accessible interiors; these are shells.
    wall(0,22.8,0,12.94,34.93,35.33,0xb7b0a1);
    wall(22.52,22.8,.01,12.94,34.93,35.33,0x999989);
    for(let j=0;j<6;j++){
      const x=(j+.5)*3.76;
      box(x,7.31,35.36,3.738,11.46,.06,pick(skins),'civicGrime');
    }
    wall(0,22.8,0,1.6,35.328,35.388,0x908673,'stone');
    roof(22.8,29.56,38.23,49.88,6.7);
    roof(22.8,41.06,49.88,56.53,7.5);
    wall(22.8,23.18,.02,6.31,38.23,49.88,cream);
    wall(29.16,29.56,.02,3.38,38.23,49.88,ash);
    wall(29.16,29.56,5.66,6.31,38.23,49.88,ash);
    wall(22.8,29.56,2.72,3.1,38.23,49.88,0x918b73);
    for(let i=0;i<11;i++){
      const z=38.23+i*1.165;
      box(29.38,4.52,z,.213,2.28,.101,trim,'metal');
      if(i<10&&rand()>.42)plane(29.37,4.52,z+.5825,1.086,2.25,0xffffff,'vitre',halfPi);
    }
    wall(22.8,41.06,.02,7.11,49.88,50.22,cream);
    for(const x of [22.96,40.90])box(x,3.557,53.203,.32,7.106,6.65,ash,'civicGrime');
    wall(23.12,40.74,3.32,3.6,50.22,56.18,ash);
    const annex=Array.from({length:7},(_,i)=>[24.21+i*2.56,1.74]);
    wall(23.12,40.74,.02,1.18,56.18,56.53,ash);
    wall(23.12,40.74,3,4.54,56.18,56.53,ash);
    wall(23.12,40.74,6.36,7.11,56.18,56.53,ash);
    for(const h of [1.18,4.54]){
      band(23.12,40.74,h,h+1.82,56.18,.35,annex);
      for(const [x,w] of annex)sash(x,56.38,h+.91,w,1.82,1);
    }

    // Hall 4: a dry, tiled basin, not a flat insert. 25 x 14 m. A level dive
    // pit blends into a sloping floor; lane markings follow its actual normal.
    const deep=.38, shallow=2.88, start=4.75, bend=10.6, end=29.75;
    const theta=Math.atan2(shallow-deep,end-bend);
    wall(.35,18.61,.14,deck,.4,start,blueWhite,'sportTile');
    wall(.35,18.61,.14,deck,end,34.93,blueWhite,'sportTile');
    for (const [l,r] of [[.35,1.95],[15.95,18.55]])wall(l,r,.14,deck,start,end,blueWhite,'sportTile');
    for(const [v,a,h,t] of [[start,bend,deep,deep],[bend,end,deep,shallow]]){
      const tilt=h===t?0:theta, level=(h+t)/2;
      const dz=Math.hypot(a-v,t-h);
      box(8.95,level-.079,(v+a)/2,14.01,.161,dz,0xb7beb5,'sportTile',0,-tilt);
      for(let j=0;j<5;j++)box(3.35+j*2.8,level+.009,(v+a)/2,.217,.015,dz,0x3e5557,'concrete',0,-tilt);
    }
    for(let j=0;j<5;j++){
      const x=3.35+j*2.8;
      for(const [z,h,s] of [[start,deep,1],[end,shallow,-1]]) {
        box(x,(deck+h)/2,z+s*.012,.20,deck-h,.03,0x253e43,'sportTile');
        box(x,deck-.57,z+s*.017,.747,.185,.032,0x2d4648,'sportTile');
        box(x,h+.023+(s<0?-.87*Math.tan(theta):0),z+s*.87,.87,.019,.157,0x334547,'concrete',0,s<0?-theta:0);
      }
    }
    for(const s of [-1,1]){
      const x=8.95+s*7.095;
      box(x,deck+.055,17.25,.257,.117,25.3,0xadbab5,'sportTile');
      box(x,deck-.228,17.25,.25,.19,25,0x696761,'stone');
      for(const z of [8.14,25.24]){
        for(const v of [z-.29,z+.29]){
          const u=8.95+6.78*s;
          rod(u,3.06,v,u,deck+.54,v,.041,steel);
          rod(u,deck+.54,v,u+.575*s,deck+.54,v,.041,steel);
          rod(u+.575*s,deck+.54,v,u+.575*s,deck,v,.041,steel);
        }
        for(let i=0;i<4;i++)rod(8.95+6.78*s,3.18+i*.255,z-.29,8.95+6.78*s,3.18+i*.255,z+.29,.037,trim);
      }
    }
    for(const z of [start-.121,end+.121])box(8.95,deck+.055,z,14,.117,.258,blueWhite,'sportTile');

    // Forked blue diving support, stepped platforms and inboard ladder.
    const skyBlue=0x75a5ab;
    box(9.46,deck+.097,3.843,1.2,.194,1.674,ash);
    box(9.46,deck+1.08,3.91,.612,1.83,.67,skyBlue,'civicGrime');
    for(const [h,q] of [[1.63,1],[3.58,-1]]){
      const y=deck+h, z=3.93+q*.892;
      const dy=h-.43, dz=q*1.28;
      box(9.46,deck+.38+dy/2,3.92+dz/2,.545,Math.hypot(dy,dz),.492,
          skyBlue,'civicGrime',0,Math.atan2(dz,dy));
      box(9.46,y,4.33,1.071,.184,3.71,skyBlue,'civicGrime');
      box(9.46,y+.107,5.34,1.079,.057,1.74,0xaac6bf,'stone');
      for(const x of [8.99,9.93]){
        rod(x,y+.12,z,x,y+.84,z,.022,trim);
        rod(x,y+.839,2.51,x,y+.839,4.81,.024,steel);
        for (const v of [2.51,4.81])rod(x,y+.083,v,x,y+.841,v,.024,trim);
      }
    }
    for(const x of [9.18,9.74])rod(x,deck,1.885,x,deck+3.75,2.457,.035,rust,'rust');
    for(let i=0;i<13;i++)rod(9.18,deck+.255+i*.286,1.921+.044*i,9.74,deck+.255+i*.286,1.921+.044*i,.024,trim);
    fence(9.13,9.79,1.87,2.49);
    // Under-gallery passage on the right, high wall channel on the left.
    wall(16.34,18.52,6.94,7.26,4.12,34.93,0x8ca09c);
    // Staggered brackets and seams below the balcony. No column occupies
    // the walking line down the right-hand gallery.
    for(let i=0;i<5;i++){
      const z=4.37+i*5.985;
      box(17.46,6.82,z,2.13,.31,.405,0x929e90,'stone');
      box(17.46,6.62,z,2.13,.139,.24,0x8e8978,'civicGrime');
    }
    wall(16.34,16.56,7.26,7.92,4.12,34.93,ash);
    for(let i=0;i<6;i++){
      const z=4.36+i*5.985;
      box(16.48,5.56,z,.161,2.76,.165,0x676354,'rust');
      fence(16.394,16.563,z-.09,z+.09);
    }
    for(let i=0;i<11;i++){
      const z=5.53+i*2.78;
      box(18.489,5.515,z,.057,2.66,2.757,pick([ash,blueWhite,0xbdc7bc]),'sportTile');
    }
    wall(0,.412,.03,5.08,.4,34.93,ash);
    wall(0,.47,11.58,12.94,.4,34.93,ash);
    for(let i=0;i<7;i++){
      const z=.47+i*5.73;
      box(.295,8.29,z,.5,6.46,.32,paint,'civicGrime');
      box(.196,8.29,z,.57,6.47,.109,enamel,'metal');
      if(i===6)break;
      for(let k=0;k<5;k++){
        const v=z+k*1.146;
        box(.226,8.32,v,.105,6.51,.061,pick(metals),'rust');
        for(const [y,h] of [[6.51,2.79],[9.757,3.61]]){
          if(rand()>.74)plane(.231,y,v+.573,1.101,h,0xffffff,'vitre',-halfPi);
        }
      }
      for(const y of [5.084,7.908,11.57])box(.214,y,z+2.865,.172,.074,5.73,trim,'rust');
      box(.484,4.901,z+2.865,.34,.087,5.677,trim,'metal');
      for(let k=0;k<21;k++)box(.56,4.597,z+.13+k*.27,.165,.61,.039,pick(metals),'rust');
      // Roof trusses and fallen liner channels.
      for (const y of [10.784,12.236])box(9.437,y,z+.145,17.985,.121,.113,trim,'metal');
      for(let k=0;k<14;k++){
        rod(.49+k*1.28,10.78+(k%2)*1.46,z+.14,1.77+k*1.28,12.24-(k%2)*1.46,z+.14,.042,steel,'rust');
      }
    }
    for(let j=0;j<19;j++){
      const x=.87+j*.945;
      box(x,10.693,17.65,.038,.06,34.48,trim,'metal');
      if(j%5===3)rod(x,10.66,15.92,x+.19,10.198,18.27,.022,rust,'rust');
    }
    for(let j=0;j<73;j++){
      const x=2.41+rand()*12.91,z=4.97+rand()*24.34;
      const y=deep+Math.max(0,z-bend)*Math.tan(theta);
      box(x,y+.042,z,.10+rand()*.22,.043,.07+rand()*.24,pick(skins),'stone',rand()*6.28,rand()*.28,rand()*.26);
    }
    for(let j=0;j<49;j++){
      const x=.82+rand()*16.86,z=30.56+rand()*3.24;
      box(x,deck+.028,z,.08+rand()*.31,.041,.087+rand()*.32,pick(skins),'stone',rand()*6.28,0,rand()*.21);
    }
  }
  function grandstand() {
    const {box,rod,plane,wall,fence,cover}=frame('grandstand',7,0);
    const w=126.29, mid=59.04, mouth=2.24, outer=30.78;
    const wood=[0x88816c,0x726651,0x8c8167,0x515747,0x655844,0x76715b];
    const l=mid-18.49,r=mid+18.36;
    const brick=0xd4c9ad;
    // The projected centre of the press box differs from the stand centre.
    // Open the field-side passage, but leave the rear guard rail solid.
    fence(0,mid-mouth,-17.02,0);
    fence(mid+mouth,w,-17.75,0);
    fence(l,r,-23.39,-17.02);
    fence(mid-mouth,mid+mouth,-17.02,-15.58);
    cover(mid-mouth,mid+mouth,-15.58,0);
    wall(mid-mouth,mid+mouth,0,.117,-17.02,0,0x948975,'stone');
    wall(mid-mouth,mid+mouth,2.61,2.93,-17.02,0,ash);
    wall(mid-mouth,mid+mouth,2.56,3.48,-.38,.05,cream);
    rod(mid,3.095,.046,mid,3.095,.128,.116,tar,'metal',16);
    rod(mid,3.095,.129,mid,3.095,.145,.084,0xdedbc3,'plain',16);
    for(const s of [-1,1]){
      const x=mid+s*(mouth+.159);
      box(x,1.38,-8.51,.318,2.76,17.02,brick,'sportBrick');
      for(const z of [-.29,-4.88,-9.45,-14.53]){
        box(x-s*.19,1.31,z,.165,2.62,.35,ash,'civicGrime');
        if(s<0)box(mid,2.49,z,4.48,.251,.383,0x978f7d,'stone');
      }
    }
    // Rear daylight openings, back rail and a low sill, not a tunnel to
    // nowhere or completely black gap on a planar front elevation.
    wall(mid-mouth,mid+mouth,.11,.45,-15.89,-15.58,ash);
    for(let i=0;i<4;i++){
      const x=mid-mouth+i*mouth*2/3;
      box(x,1.49,-15.77,.223,2.19,.33,brick,'sportBrick');
      rod(x,.36,-15.56,x,1.23,-15.56,.03,rust,'rust');
    }
    for(const h of [.72,1.23])rod(mid-mouth,h,-15.56,mid+mouth,h,-15.56,.032,rust,'rust');
    for(let i=0;i<14;i++){
      const x=mid+(rand()-.5)*3.76,z=-.26-rand()*12.6;
      box(x,.15,z,.23,.087,.17,pick(skins),'stone',rand()*6.28,rand()*.22);
    }
    // Low bare end terraces. Moving the joints on alternate runs prevents
    // identical continuous risers across the whole 126 m elevation.
    for(const [a,d,rear] of [[0,mid-outer,-17.01],[mid+outer,w,-17.75]]) {
      const nx=Math.ceil((d-a)/4.3);
      for(let j=0;j<10;j++){
        const z=-(j+.5)*.84;
        let x=a;
        for(let i=0;i<nx;i++){
          const next=i===nx-1?d:a+(i+1)*(d-a)/nx+(j%2?.63:0)+rand()*.25;
          const h=.214+j*.265+rand()*.034;
          box((x+next)*.5,h*.5,z-(rand()-.5)*.06,next-x-.022,h,.836,pick(skins),'stone');
          if(rand()>.59)box((x+next)*.5,h-.046,z+.416,next-x-.086,.077,.037,0x696d4f,'stone');
          x=next;
        }
      }
      wall(a,d,.01,3.08,rear,-8.41,ash,'stone');
      wall(a,d,2.81,3.68,-8.78,-8.43,ash);
      for(let i=0;i<=nx;i++){
        const p=a+i*(d-a)/nx;
        rod(p,3.57,-8.59,p,4.19,-8.59,.031,pick(metals),'metal');
      }
      rod(a,4.19,-8.59,d,4.19,-8.59,.029,trim);
    }

    // Main raked seating. Two split stairways flank the entrance; above
    // them the gangways rise between battered, rust-capped plaster parapets.
    const rows=13,tread=.88,rise=.335;
    for(const side of [-1,1]){
      const rear=side<0?-17.01:-17.75;
      const x=(dx)=>mid+side*dx;
      const range=(u,v)=>[Math.min(x(u),x(v)),Math.max(x(u),x(v))];
      wall(...range(mouth+.3,outer),.01,2.42,rear,-1.03,ash,'civicGrime');
      wall(...range(mouth+.3,outer),.06,1.43,-1.03,0,0x968d79,'stone');
      wall(...range(mouth+.3,outer),1.43,2.44,-1.03,0,brick,'sportBrick');
      wall(...range(5.61,outer),.02,1.89,-1.8,-1.04,ash);
      box(x((outer+mouth)/2),2.453,-.071,outer-mouth,.138,.222,0x7d7868,'concrete');
      rod(x(mouth),2.53,-.043,x(outer),2.53,-.043,.042,rust,'rust');
      for(let j=0;j<rows;j++){
        const y=2.69+j*rise,z=-1.05-tread*(j+.5);
        // Space remains under the centre: stepped slabs rest on a lintel.
        const first=j===0?mouth:0;
        const low=j===0?2.36:2.61;
        wall(...range(first,outer),low,y,z-tread*.5,z+tread*.5,pick(skins),'stone');
        const zones=j<4?[[mouth+.07,9.24],[9.35,17.81],[19.17,24.49],[24.59,outer-.16]]:
          [[.04,6.17],[6.26,9.29],[11.68,17.81],[19.17,24.49],[24.63,outer-.16]];
        for(const [start,end] of zones){
          const width=end-start;
          const state=rand();
          // Uneven timber strips, not rows of modern individual chairs.
          for(const offset of [-.124,.083]){
            if(state<.126 || rand()<.067)continue;
            const gap=state<.30?width*.27:0;
            const left=start+gap;
            const tilt=state<.30?(rand()-.5)*.044:0;
            box(x((left+end)/2),y+.324,z+offset,end-left,.066,.192,pick(wood),'wood',0,0,tilt);
          }
          for(let n=0;n<3;n++){
            const px=x(start+width*(n+.5)/3);
            box(px,y+.15,z,.065,.30,.248,pick(metals),'rust');
            if(state>.09)box(px,y+.272,z,.091,.069,.481,trim,'metal');
          }
        }
        // Two half-risers per terrace in the access gaps.
        for(const dx of j<4?[18.49]:[10.48,18.49])
          box(x(dx),y+rise*.25,z-.22,dx===10.48?1.84:1.26,rise*.5,.436,ash,'stone');
      }
      // Sloping lower and upper aisle cheeks, with a square break in slope.
      for(const [a,d,y0,y1,positions] of [[0,4.57,2.45,3.98,[mouth+.14]],[4.57,12.31,3.98,6.74,[9.46,11.49]]]){
        for(const dx of positions){
          const X=x(dx),ang=Math.atan2(y1-y0,d-a),len=Math.hypot(y1-y0,d-a);
          box(X,(y1+y0)/2+.293,-(a+d)/2,.252,1.055,len,cream,'civicGrime',0,ang);
          rod(X,y0+.88,-a,X,y1+.88,-d,.044,rust,'rust');
        }
      }
      // Downward entrance stair on the outside of each concrete wing.
      for(let j=0;j<9;j++){
        const h=.169*(j+1),px=x(8.25-j*.303);
        box(px,h/2,.848,.303,h,1.677,pick(skins),'stone');
      }
      wall(...range(mouth+.04,5.68),.018,1.537,.006,1.691,0x9d937d,'stone');
      wall(...range(mouth+.04,5.68),1.534,2.43,1.378,1.694,brick,'sportBrick');
      box(x(7.036),1.698,1.53,3.18,.867,.355,cream,'civicGrime',0,0,-side*.503);
      rod(x(mouth),2.455,1.53,x(5.68),2.455,1.53,.042,rust,'rust');
      rod(x(5.68),2.455,1.53,x(8.44),.944,1.53,.041,rust,'rust');
      fence(...range(mouth,8.53),0,1.71);
      wall(...range(0,outer),2.65,6.78,rear,-12.49,ash);
      wall(...range(18.37,outer),6.78,7.23,rear,rear+.28,ash);
    }

    // One row of recessed letterbox openings, pale silicate brick and a
    // single deep, ribbed cantilever. No second glazed storey or invented mast.
    wall(l,mid-mouth,.02,6.78,-23.39,-17.02,ash);
    wall(mid+mouth,r,.02,6.78,-23.39,-17.75,ash);
    wall(mid-mouth,mid+mouth,2.61,6.78,-23.39,-17.02,ash);
    wall(mid-mouth,mid+mouth,.01,.46,-23.39,-17.02,0x928e7d,'stone');
    for (let j=0;j<4;j++)box(mid-mouth+j*mouth*2/3,1.51,-23.28,.236,2.25,.211,brick,'sportBrick');
    for (const x of [mid-7.22,mid,mid+7.22])
      box(x,8.52,-21.41,.335,3.46,3.34,0x4e4c40,'civicGrime');
    wall(l,r,6.78,10.34,-23.39,-23.08,0x847968,'sportBrick');
    for (const x of [l+.18,r-.18])box(x,8.56,-18.54,.36,3.56,9.39,brick,'sportBrick');
    for(const s of [-1,1]){
      box(mid+s*15.09,8.56,-14.06,6.48,3.56,.44,brick,'sportBrick');
      box(mid+s*12.01,8.52,-17.16,.268,3.51,5.75,0x8e836f,'sportBrick');
      box(mid+s*12.52,8.49,-13.802,.32,3.21,.048,0x827a62,'civicGrime');
    }
    wall(mid-11.93,mid+11.93,8.86,10.34,-14.29,-13.84,brick,'sportBrick');
    const pitch=23.86/8;
    for(let i=0;i<=8;i++){
      const x=mid-11.93+i*pitch;
      box(x,7.819,-14.06,.43,2.082,.44,brick,'sportBrick');
      if(i===8)break;
      if(i>0&&i<7)box(x+pitch/2,7.31,-14.06,pitch-.43,1.06,.44,brick,'sportBrick');
      else box(x+pitch/2-.65,7.31,-14.06,.926,1.06,.44,brick,'sportBrick');
      box(x+pitch/2,8.845,-14.046,pitch,.135,.523,0x817c71,'concrete');
    }
    box(mid,10.401,-15.395,38.68,.383,16.63,0x8b8779,'metal');
    box(mid,10.641,-15.395,38.91,.106,16.73,tar,'metal');
    for(let j=0;j<17;j++)box(mid+(j-8)*2.281,10.424,-7.056,2.267,.488,.16,pick(skins),'plaster');
    for(let j=0;j<171;j++)box(mid+(j-85)*.226,10.156,-10.51,.086,.099,6.78,trim,'metal');
    for(const q of [-1,1])box(mid+q*19.34,10.424,-15.402,.14,.488,16.83,cream);
  }
  pool();
  grandstand();
};
