/*
 * Two addresses on Druzhby Narodiv, not variations of a procedural shop.
 * Coordinates: © OpenStreetMap contributors (ODbL), ways 209878494 and
 * 84141255. Historical exterior state; see tools/NEIGHBORHOOD-SHOPS.md.
 */
(()=>{
  'use strict';
  const ash=0xe6dfcf,slate=0x594f47,iron=0x925c45,putty=0xc4bda9;
  const stone='civicMasonry',worn='civicGrime';
  const rand=state=>()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);

  function edge(w,a,end){
    const theta=Math.atan2(a[1]-end[1],end[0]-a[0]),c=Math.cos(theta),s=Math.sin(theta);
    const point=(u,y,v)=>[a[0]+u*c+v*s,y,a[1]-u*s+v*c];
    const inverse=(x,z)=>[(x-a[0])*c-(z-a[1])*s,(x-a[0])*s+(z-a[1])*c];
    function tri(A,B,C,color,material='terrazzo'){
      const uv=([u,y,v])=>[.58*u+.31*v,.72*y+.43*v];
      w.triangle(material,point(...A),point(...B),point(...C),uv(A),uv(B),uv(C),color);
    }
    return {b:w.builder(a[0],a[1],theta),L:Math.hypot(end[0]-a[0],end[1]-a[1]),point,inverse,tri};
  }

  // Battered sheet-metal flashing over a continuous brick or rendered wall.
  // Leave the unphotographed service elevations undecorated.
  function back(f,start,base,top){
    const {b,L}=f,w=L-start,mid=(L+start)/2,n=Math.ceil(w/3.86);
    b.box(mid,(base+top)/2,-.223,w,top-base,.412,0xaea698,worn);
    for(let i=0;i<n;i++){
      const u=start+(i+.5)*w/n;
      b.box(u,(base+top)/2,-.014,w/n-.013,top-base,.049,i%3?ash:0xd9d3c9,stone);
      if(i%2===1)b.box(u-w/n*.41,top-.355,.016,.093,.704,.015,0x988871,worn);
    }
    b.box(mid,top+.018,-.142,w+.033,.071,.42,slate,'metal');
    b.box(mid,top-.083,.023,w,.135,.071,0x8e8071,'rust');
  }

  // Full-depth reveals and a dark space behind the display line, not a
  // black plane in place of the glass. Only the opening depth is modelled.
  function cavity(f,start,end,lo,hi,depth){
    const {b}=f,m=(start+end)/2,w=end-start;
    b.box(m,(lo+hi)/2,-depth,w,hi-lo,.149,0x574e44,worn);
    b.box(m,hi-.048,-depth/2,w,.096,depth,0x857663,'shopSoffit');
    b.box(m,lo+.047,-depth/2,w,.094,depth,0x80766b,worn);
    for(let x=start+3.1;x<end-.3;x+=4.23){
      b.box(x,(lo+hi)/2,-depth+.84,.32,hi-lo,1.64,0x75685c,worn);
      b.box(x,hi-.17,-depth/2,.27,.25,depth,0x685844,worn);
    }
  }

  function glass(f,x,y,z,width,height,mask=0){
    if(!mask){f.b.plane(x,y,z,width,height,0xffffff,'vitre');return}
    const p=(u,v)=>[x+width*(u-.5),y+height*(v-.5),z];
    f.tri(p(0,0),p(.18,.09),p(0,.35),0xffffff,'vitre');
    f.tri(p(1,1),p(mask===1?.49:.78,1),p(1,mask===1?.57:.19),0xffffff,'vitre');
    if(mask===2)f.tri(p(0,1),p(0,.43),p(.26,1),0xffffff,'vitre');
  }

  function entrance(f,x,width,y,z){
    const b=f.b,w=width/2,h=2.344;
    for(const dir of [-1,1]){
      const mid=x+dir*w/2;
      for(const end of [-1,1])
        b.box(mid+end*(w/2-.038),y+h/2,z,.074,h,.108,putty,'metal');
      for(const [a,t] of [[.11,.22],[.79,.084],[h-.044,.088]])
        b.box(mid,y+a,z,w-.126,t,.092,putty,'metal');
      glass(f,mid,y+.483,z,w-.14,.54,dir===-1?1:0);
      glass(f,mid,y+1.545,z,w-.14,1.437,dir===1?2:0);
      const u=x+dir*.131;
      b.rod(u,y+.793,z+.132,u,y+1.164,z+.132,.015,slate,'metal');
      for(const v of [.81,1.146])b.rod(u,y+v,z+.132,u,y+v,z,.018,slate,'rust');
      for(const v of [.29,1.96])b.rod(x+dir*(w-.018),y+v,z+.053,
        x+dir*(w-.018),y+v+.121,z+.053,.018,iron,'rust');
    }
    b.box(x,y+.017,z,width,.061,.32,slate,'metal');
    b.box(x,y+h+.044,z,width,.095,.16,0x8c8272,'metal');
  }

  // Broken fieldstone revetment. These are inset irregular polygons with
  // light mortar joints on the riser cheeks, not a repeating raster.
  function facing(f,r,x0,x1,z,top){
    const colors=[0x554b41,0x6d6354,0x373737,0x4f4b41,0x61534b,0x797065];
    const rows=Math.round(top/.21),cols=Math.ceil((x1-x0)/.254);
    let prev;
    for(let j=0;j<=rows;j++){
      const row=[];
      for(let i=0;i<=cols;i++){
        const u=(i+(i&&i<cols?(r()-.5)*.51:0))/cols;
        const v=(j+(j&&j<rows?(r()-.5)*.66:0))/rows;
        row.push([x0+(x1-x0)*u,v*top,z]);
        if(i&&j){
          const pts=[prev[i-1],prev[i],row[i],row[i-1]];
          const m=pts.reduce(([u,v],[x,y])=>[u+x/4,v+y/4],[0,0]);
          const p=pts.map(([x,y])=>[x*.939+m[0]*.061,y*.939+m[1]*.061,z]);
          const col=colors[Math.floor(r()*colors.length)];
          f.tri(p[0],p[1],p[2],col);f.tri(p[0],p[2],p[3],col);
        }
      }
      prev=row;
    }
  }

  // Riser surfaces and collision use exactly the same entrance dimensions.
  // The side edges are not additional doorways into the mapped envelope.
  function approach(w,f,x,width,y,depth,n,run,birch=false){
    const {b,point,inverse,tri}=f,top=y/n,r=rand(birch?18:1);
    const end=depth+n*run;
    const footprint=[[x-width/2-.28,0],[x+width/2+.28,0],[x+width/2+.28,end+.24],[x-width/2-.28,end+.24]]
      .map(([u,v])=>{const [a,,c]=point(u,0,v);return [a,c]});
    w.field.register(footprint,'paving');
    b.box(x,y/2-.038,depth/2,width,y+.074,depth,putty,worn);
    for(let i=0;i<n;i++){
      const h=y-i*top,d=depth+(i+.5)*run;
      b.box(x,h/2-.052,d,width,h+.089,run+.009,i%3?0xb5ab9a:0xaa9b88,worn);
      b.box(x,h-.026,d+.01,width+.033,.052,run+.014,i%2?0xc5c0b3:0xaba498,stone);
      b.box(x,h-.061,d+run/2+.003,width-.067,.011,.014,slate,'metal');
      if(i%2===0){
        const u=x+(r()-.5)*width*.9;
        tri([u,h+.002,d+.026],[u-.113,h+.002,d+run/2],[u+.069,h+.002,d+run/2],0x70665b);
      }
    }
    const a=birch?.322:.153;
    for(const s of [-1,1]){
      const mid=x+s*(width+a)/2;
      b.block(mid,end/2,a,end);
      if(!birch)continue;
      b.box(mid,.5*y,depth/2,a,y+.19,depth,slate,stone);
      const pitch=Math.atan2(y-top,run*(n-1));
      const len=Math.hypot((n-1)*run,y-top);
      b.box(mid,(y+top)/2,depth+n*run/2,a,.29,len+.374,slate,stone,0,pitch);
      b.box(mid,(y+top)/2+.172,depth+n*run/2,a+.041,.092,len+.396,putty,stone,0,pitch);
      for(let i=0;i<n;i++){
        const h=y-i*top;
        b.box(mid,h/2-.033,depth+(i+.5)*run,a,h+.051,run+.01,
          i%2?0x594f48:0x776b5b,worn);
      }
      const m=x+s*(width/2+a+1.332);
      b.box(m,y/2,depth/2,2.664,y,depth,putty,worn);
      b.block(m,depth/2,2.659,depth);
      facing(f,r,m-1.332,m+1.332,depth+.009,y-.18);
      b.box(m,y-.091,depth+.017,2.648,.168,.104,0x544d42,'tile');
      b.box(m,y-.004,depth/2,2.71,.075,depth+.15,ash,stone);
    }
    (w.shopApproaches??=[]).push({x,width,y,depth,n,run,end,point,inverse});
  }
  window.installNeighborhoodShopSteps=w=>{
    if(!w.shopApproaches||w.shopStepsInstalled)return;
    w.shopStepsInstalled=true;
    const fallback=w.field.stepAt?.bind(w.field);
    w.field.stepAt=(x,z)=>{
      for(const f of w.shopApproaches){
        const [u,v]=f.inverse(x,z);
        if(v<0||v>=f.end||Math.abs(u-f.x)>f.width/2)continue;
        return f.y*(1-Math.max(0,Math.floor((v-f.depth)/f.run))/f.n);
      }
      return fallback?.(x,z)||0;
    };
  };

  // Paths in each separate, unlit channel letter; profiles traced by eye
  // from the two historical street views. No photograph is in the build.
  const glyphs={
    'Б':[[[.92,.98],[.16,.94],[.08,.46],[.28,.65],[.74,.65],[.92,.49],
      [.92,.21],[.74,.05],[.3,.05],[.08,.25],[.08,.46]]],
    'Е':[[[.91,.13],[.74,.04],[.29,.04],[.08,.27],[.08,.55],[.29,.78],
      [.72,.78],[.91,.59],[.91,.44],[.08,.44]]],
    'Р':[[[.12,0],[.12,.8]],[[.12,.67],[.34,.81],[.71,.81],[.91,.63],
      [.91,.32],[.74,.18],[.34,.18],[.12,.32]]],
    'І':[[[.5,.04],[.5,.79]],[[.5,.96],[.5,1.04]]],
    'З':[[[.11,.69],[.3,.81],[.73,.81],[.91,.67],[.91,.53],[.73,.43],
      [.48,.43],[.76,.43],[.91,.32],[.91,.18],[.75,.035],[.28,.035],[.09,.15]]],
    'К':[[[.11,.01],[.11,.96]],[[.9,.975],[.15,.496],[.92,.01]]],
    'А':[[[.13,.685],[.34,.81],[.72,.81],[.885,.66],[.885,.025]],
      [[.874,.45],[.24,.45],[.083,.359],[.083,.175],[.246,.039],[.642,.039],[.874,.185]]],
    'Н':[[[.11,.01],[.11,.99]],[[.11,.5],[.89,.5]],[[.89,.01],[.89,.99]]],
    'И':[[[.11,.99],[.11,.01],[.89,.99],[.89,.01]]],
    'Г':[[[.125,.01],[.125,.99],[.93,.99]]]
  };
  function sign(b,x,y,z,len,birch=false){
    const text=birch?'БЕРІЗКА':'КНИГИ',num=text.length+2;
    const step=len/num,ht=birch?.986:.862,ww=birch?step-.014:.909;
    b.box(x,y+.13,z-.105,len,.047,.052,iron,'rust');
    b.box(x,y+ht-.07,z-.085,len,.042,.049,slate,'rust');
    for(let j=0;j<num;j++){
      const u=x+(j-(num-1)/2)*step;
      b.box(u,y+ht*.369,z-.111,.056,ht*1.35,.055,iron,'rust');
      b.box(u,y-.116,z-.301,.057,.043,.55,iron,'rust');
      b.box(u,y+ht/2,z,ww,ht,.143,0xb5ab97,'metal');
      b.box(u,y+ht/2,z+.076,ww-.069,ht-.071,.024,birch?0xe2dac1:0xc9c6bd,'plain');
      if(j===0||j===num-1){
        // Flank plaques: suggest a former fixture but do not replace the
        // small, illegible emblems with invented contemporary branding.
        b.box(u,y+ht/2,z+.096,ht*.561,ht*.613,.028,birch?0x77705d:0x948456,'metal');
        b.box(u,y+ht/2,z+.114,ht*.473,ht*.525,.019,putty,'plain');
        continue;
      }
      const sx=birch?.94:.484,sy=birch?.769:.547,stroke=birch?.114:.078;
      for(const path of glyphs[text[j-1]])for(let k=1;k<path.length;k++){
        const [x0,y0]=path[k-1],[x1,y1]=path[k],dx=(x1-x0)*sx,dy=(y1-y0)*sy;
        const xm=u+sx*(x1+x0-1)/2,ym=y+ht/2+sy*(y1+y0-1)/2,angle=Math.atan2(dy,dx);
        b.box(xm,ym,z+.161,Math.hypot(dx,dy)+stroke*.38,stroke,.139,
          birch?0x725742:0x874737,'metal',0,0,angle);
        b.box(xm,ym,z+.236,Math.hypot(dx,dy)+stroke*.31,stroke*.76,.019,
          birch?0xdbd1b3:0xbd5f57,'plain',0,0,angle);
      }
    }
  }
  // High dark tile base, top and bottom border courses and fine joints,
  // visible below the Berezka entrance and around the right corner.
  function base(f,top,green=false){
    const {b,L}=f;
    b.box(L/2,top/2-.038,-.247,L,top+.076,.493,green?0x50493d:0x807267,worn);
    const n=Math.ceil(L/(green?.251:1.324)),step=L/n;
    for(let i=0;i<n;i++){
      const x=step*(i+.5);
      b.box(x,top*.47,.017,step-.012,top*.94,.048,
        green?[0x46493d,0x44463d,0x494639,0x555246][i%4]:0x73685e,green?'tile':stone);
    }
    const rows=green?5:1;
    for(let i=1;i<=rows;i++)
      b.box(L/2,top*.94*i/rows,.047,L,i===rows?.046:.011,.016,0x9c9784,'metal');
    b.box(L/2,top-.026,.006,L+.041,.06,.22,0xc0ad8e,stone);
  }
  function fruitPanel(b,u,step,j){
    const ink=0x34362f,paint=0xbeb494,y=4.181;
    b.box(u,y,-.089,step-.124,1.574,.09,0xd4caae,'metal');
    b.box(u,y,-.028,1.058,1.058,.061,ink,'plain',0,0,Math.PI/4);
    // Distinct line motifs in the photographed rhombi: abstract outlines,
    // not exact copies of the faded pictograms.
    const mot=j%5;
    if(mot===0||mot===3){
      const size=mot===0?.285:.193;
      const group=mot===0?[[0,0]]:[[-.13,.14],[.112,.045],[.061,-.19]];
      for(const [x0,y0] of group)for(let k=0;k<12;k++){
        const a=k*Math.PI/6,b0=a+Math.PI/6;
        b.rod(u+x0+size*Math.cos(a),y+y0+size*Math.sin(a),.018,
          u+x0+size*Math.cos(b0),y+y0+size*Math.sin(b0),.018,.027,paint,'metal',5);
      }
      b.rod(u-.038,y+.199,.018,u-.157,y+.395,.018,.021,paint,'metal');
    }else if(mot===1){
      for(const s of [-1,1]){
        b.rod(u-.28*s,y+.18,.017,u-.12*s,y-.22,.017,.031,paint,'metal');
        b.rod(u-.121*s,y-.215,.017,u,y-.361,.017,.031,paint,'metal');
      }
      for(let k=0;k<4;k++)b.box(u,y+.151-.082*k,.018,.612-.069*k,.042,.026,paint,'metal');
    }else{
      const flip=mot===2?1:-1;
      const pts=[[-.29,.185],[-.17,.302],[.189,.251],[.289,.138],[.153,-.277],
        [-.115,-.24],[-.29,.185],[.088,.118],[.153,-.277]];
      for(let k=1;k<pts.length;k++)b.rod(u+flip*pts[k-1][0],y+pts[k-1][1],.017,
        u+flip*pts[k][0],y+pts[k][1],.017,.026,paint,'metal');
    }
  }

  function birchScreen(f,n,step,front){
    const {b}=f;
    for(let j=0;j<=n;j++){
      const x=j*step;
      b.box(x,3.825,-.029,.141,5.044,.249,0x514b3d,'metal');
      b.box(x,3.825,.108,.059,5.055,.042,0x7d6953,'metal');
      if(j===n)continue;
      const u=x+step/2,entry=front&&j===5;
      if(!entry){
        b.box(u,1.556,-.162,step-.122,.52,.287,0xccc6b2,stone);
        b.box(u,1.824,-.087,step-.087,.05,.403,0x89765a,'metal');
        glass(f,u,2.638,-.125,step-.121,1.592,(j+Number(front))%4===0?1:0);
        // Suspended ornamental strip across the top of each shop window.
        b.box(u,3.217,-.058,step-.119,.339,.054,0x484137,'metal');
        for(let i=0;i<6;i++)b.box(u+(i-2.5)*.255,3.228,-.022,.113,.113,.031,
          i%2===0?0xc1b499:0x8e8367,'plain',0,0,Math.PI/4);
        if(front)fruitPanel(b,u,step,j);
        else{
          for(let k=0;k<2;k++){
            const y=3.79+k*.765;
            b.box(u,y,-.086,step-.133,.749,.062,0xcfc4a9,'metal');
            for(let i=0;i<5;i++){
              const xi=u+(i-2)*.319;
              b.box(xi,y,-.028,.24,.24,.044,0x424337,'metal',0,0,Math.PI/4);
              b.box(xi,y,.002,.146,.146,.022,0xaca68d,'metal',0,0,Math.PI/4);
            }
            for(const s of [-1,1])b.box(u,y+s*.248,-.014,step-.159,.044,.031,slate,'metal');
          }
        }
      }else{
        entrance(f,u,step-.132,1.677,-.205);
        b.box(u,4.542,-.115,step-.109,.891,.121,0x4a4236,'metal');
        b.box(u,4.92,-.041,step-.191,.03,.023,0xb5aa8b,'metal');
      }
      const top=front?4.959:4.942;
      b.box(u,(top+6.288)/2,-.164,step-.11,6.288-top,.132,slate,'metal');
      for(let i=0;i<14;i++){
        b.box(u,top+.043+i*.094,-.018,step-.137,.039,.159,
          i%3?0x807a67:0x6a6b60,'metal',0,.479);
      }
      for(const y of [4.966,6.317])b.box(u,y,-.016,step-.098,.052,.283,putty,'metal');
    }
  }

  function birch(w,faces){
    const [main,right]=faces,step=main.L/11;
    for(const f of faces)base(f,1.318,true);
    for(let i=2;i<faces.length;i++)back(faces[i],0,1.318,6.29);
    back(right,step*4,1.318,6.29);
    cavity(main,0,main.L-3.94,1.236,5.08,4.06);
    cavity(right,3.998,4*step,1.236,5.08,4.06);
    main.b.box(main.L-2.042,5.032,-2.015,4.206,.1,4.143,0x7f6d5f,'shopSoffit');
    // A window can be seen through the corner from the opposite return.
    for(const u of [2.78,8.911,14.83,18.759]){
      main.b.box(u,3.15,-2.907,.304,3.73,.304,0x998770,stone);
      main.b.box(u,4.837,-2.163,.251,.21,4.084,0x695a4d,stone);
    }
    birchScreen(main,11,step,true);
    birchScreen(right,4,step,false);
    approach(w,main,main.L/2,4.26,1.677,1.614,9,.334,true);
    sign(main.b,main.L/2,6.473,-.134,main.L-.627,true);
  }

  // Bookshop: a separate building. Pale piers under a floating zinc band,
  // narrow double-height slots at the outer edge, no residential storeys.
  function zinc(f,a,end,side=false){
    const {b}=f,w=end-a,x=(a+end)/2,d=side?.376:1.374;
    b.box(x,4.754,(d-2.893)/2,w,.152,d+2.893,0x8e8171,'shopSoffit');
    b.box(x,5.645,d-.388,w,1.842,.764,0x7b7569,'metal');
    const n=Math.ceil(w/.126);
    for(let k=0;k<n;k++){
      const u=a+(k+.5)*w/n;
      b.box(u,side?5.111:5.633,d,.049,side?.759:1.809,.086,k%3?0xa9a69d:0x908679,'metal');
    }
    b.box(x,4.702,d-.018,w,.057,.127,0x61584f,'metal');
    b.box(x,6.594,d-.345,w,.091,.923,0x746964,'metal');
    if(side){
      const m=Math.ceil(w/2.87);
      for(let i=0;i<m;i++)b.box(a+(i+.5)*w/m,6.021,d+.036,w/m-.018,
        1.037,.156,i%2?ash:0xd9d3c4,stone);
    }
  }
  function bookWindow(f,u,width,z,base,head,split,j){
    const {b}=f,h=head-base,mid=(base+head)/2;
    for(const q of [-1,1]){
      b.box(u+q*(width/2-.032),mid,z,.064,h,.113,putty,'metal');
      b.box(u,mid+q*(h/2-.044),z,width,.088,.127,putty,'metal');
    }
    b.box(u,head-.539,z,width,.061,.101,putty,'metal');
    glass(f,u,head-.282,z-.023,width-.118,.448,j===1?2:0);
    const count=split?2:1,step=(width-.098)/count;
    if(split)b.box(u,mid-.252,z,.063,h-.553,.105,putty,'metal');
    for(let k=0;k<count;k++)glass(f,u+step*(k-(count-1)/2),mid-.252,z-.013,
      step-.039,h-.648,(k+j)%4===0?1:0);
    b.box(u,base+.008,z+.048,width+.104,.069,.452,0x837564,'metal',0,.095);
  }

  function bookEnd(f,start,end,n){
    const {b}=f,w=end-start,step=w/n;
    // The projected concrete comb extends above the recessed glazing.
    const pier=.434;
    for(let i=0;i<=n;i++){
      const u=start+step*i;
      b.box(u,3.526,-.769,pier,5.382,1.978,ash,stone);
      b.box(u,6.449,-1.882,pier,.387,4.18,0xe3dbcd,stone);
      b.box(u,6.673,-1.882,pier+.06,.083,4.271,0x837663,'metal');
      if(i===n)break;
      const x=u+step/2;
      if(i%2===0){
        b.box(x,3.514,-1.409,step-pier,5.51,.419,0xd8d1c5,stone);
      }else{
        b.box(x,1.195,-1.39,step-pier,.752,.392,0xbcb19c,stone);
        bookWindow(f,x,step-pier,-1.317,1.574,5.814,false,i);
        b.box(x,6.06,-1.381,step-pier,.496,.383,0xb5aa9a,worn);
      }
    }
    for(const u of [start,end])b.box(u,3.567,-1.83,.285,5.598,3.909,ash,stone);
    b.box((start+end)/2,6.257,-1.859,w,.118,4.119,0x867969,'shopSoffit');
  }

  function books(w,faces){
    const [main,,,,,side]=faces,{b,L}=main,baseY=.844;
    for(const f of faces)base(f,baseY);
    for(let j=1;j<=4;j++)back(faces[j],0,baseY,6.498);
    const left=6.911,right=L-8.262;
    cavity(main,3.85,L,baseY,6.27,5.044);
    cavity(side,0,side.L-4.958,baseY,6.217,3.899);
    // A covered setback at the entrance. The lateral fins are secondary
    // structure and must not turn into a second floor.
    zinc(main,-.374,right+.099);
    zinc(side,left-.132,side.L+1.317,true);
    bookEnd(main,right+.145,L-.218,5);
    bookEnd(side,.236,left-.128,5);
    const sw=side.L-left,span=sw/6;
    for(let i=0;i<6;i++){
      const x=left+(i+.5)*span,beam=x+span/2-.247;
      side.b.box(beam,2.755,-.765,.472,3.881,1.735,ash,stone);
      side.b.box(beam,.985,-.755,.501,.33,1.746,0x9f907c,worn);
      const leftX=x-.231,ww=span-.464,glassW=ww-1.144;
      const slab=(u,y,v,w,h)=>side.b.box(u,y,v,w,h,.283,ash,stone);
      if(i===5)slab(leftX,2.742,-1.237,ww,3.849);
      else{
        slab(leftX,1.16,-1.237,ww,.652);
        slab(leftX,4.351,-1.237,ww,.644);
        for(const s of [-1,1])slab(leftX+s*(glassW/2+.286),2.759,-1.237,.572,2.557);
        bookWindow(side,leftX,glassW,-1.244,1.478,4.039,true,i);
      }
      side.b.box(x,4.48,-1.593,span,.431,2.846,0xbdb4a2,stone);
      side.b.box(x,5.633,-1.593,span,1.927,.391,putty,stone);
    }
    // Complete the visible return at the corner of the two corrugated bands.
    b.box(-.305,5.655,-.081,.144,1.793,2.898,0x918b80,'metal');
    const center=right*.584,door=2.021;
    for(const [a,end,n] of [[0,center-door/2,5],[center+door/2,right,3]]){
      const pitch=(end-a)/n;
      for(let i=0;i<n;i++){
        const u=a+(i+.5)*pitch;
        if((a===0&&i===2)||(a>0&&i===2))b.box(u,2.762,-2.274,pitch,3.924,.377,ash,stone);
        else{
          b.box(u,1.079,-2.3,pitch,.476,.384,0xc9bdab,stone);
          bookWindow(main,u,pitch-.025,-2.219,1.321,4.342,true,i+1);
          b.box(u,4.539,-2.278,pitch,.391,.416,putty,stone);
        }
      }
    }
    entrance(main,center,door,baseY,-2.199);
    bookWindow(main,center,door,-2.223,3.27,4.657,true,2);
    b.box(right/2,5.6,-2.353,right,1.805,.443,0xb9ae9a,stone);
    // Freestanding lower piers, not glazing bars painted on the front.
    for(const u of [.31,3.631,6.684,9.457,right-.416]){
      b.box(u,2.752,-.424,.561,3.927,1.054,ash,stone);
      b.box(u,.954,-.42,.621,.28,1.102,0x9f8d7a,worn);
      b.plane(u,.872,-.342,1.411,1.547,0x564439,'contact',0,-Math.PI/2);
    }
    // Individual boxes along both street-facing eaves, not on the library.
    sign(b,8.711,6.749,.609,9.379);
    sign(side.b,side.L-5.624,6.749,-.159,9.545);
    approach(w,main,center,4.901,baseY,1.338,5,.321);
    for(const [a,end] of [[0,center-2.451],[center+2.451,L]]){
      const m=(a+end)/2,span=end-a;
      b.box(m,.37,.657,span,.883,1.32,0x827565,worn);
      b.box(m,.813,.718,span,.062,1.45,0xb8aa98,stone);
      b.block(m,.668,span,1.335);
      facing(main,rand(a===0?29:19),a,end,1.324,.79);
    }
  }

  window.nearNeighborhoodGlass=(x,z)=>Math.hypot(x-571,z-130)<35||Math.hypot(x-510,z-534)<39;
  window.buildNeighborhoodShop=(w,a)=>{
    if(a.id!=='w209878494'&&a.id!=='w84141255')return false;
    const grocery=a.id==='w209878494',p=a.points,y=grocery?1.291:.844,h=grocery?6.258:6.227;
    w.field.register(p,'wall',a.holes);
    w.parcel(p,y,'road',0x7d7366,3.12,a.holes);
    w.parcel(p,h,'road',0x65594e,3.91,a.holes);
    const faces=p.map((q,i)=>edge(w,q,p[(i+1)%p.length]));
    if(grocery)birch(w,faces);else books(w,faces);
    return true;
  };
})();
