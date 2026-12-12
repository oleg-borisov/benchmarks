/* Through a lost light, not an imaginary interior route. The piano's
 * missing keys and crossbar follow the 14 Jan 2019 frame ending '-37'.
 * Its exact classroom and proximity to this window are not established. */
(()=>{
 'use strict';
 const {PI,sin,cos}=Math;
 const {frame,noise}=NurseryForm;
 const pair=[-1,1],pale=0xd5c8af,iron=0x875a3f;
 window.buildSunshineRoom=(w,F,out)=>{
   const b=F.builder(w),X=.448+(F.length-1.331)*.25+1.5*((F.length-1.331)*.5-.12)/4;
   const P=frame(...F.p(X,-.786),F.angle+.088),t=P.builder(w),h=1.114;
   out.piano={x:X,y:h+.185,z:-.741,white:0,black:0};
   b.box(3.34,2.067,-4.416,5.75,3.319,.123,0xb4ac92,'plaster');
   b.box(3.338,1.077,-4.341,5.74,1.344,.035,0x829989,'plaster');
   b.box(3.342,1.744,-4.318,5.748,.051,.035,0x756951,'wood');
   b.box(4.09,2.192,-4.257,1.83,.861,.063,0x806147,'wood');
   for(let j=0;j<3;j++)b.box(3.506+.52*j,2.238,-4.21,.297,.226,.018,0xa29580,'wood',0,0,(noise(j)-.5)*.135);
   for(const j of [1,2,3,4,5,6,7,8,9]){
     const x=1.214+j*.152;
     b.box(x,.743,-.541,.119,.527,.183,0xb8a686,'metal');
     b.box(x,.713,-.634,.074,.344,.068,0x9a8b75,'metal');
   }
   for(const y of [.519,.964])b.rod(.665,y,-.566,2.987,y,-.566,.032,iron,'rust',7);
   // A narrow table, with a folded classroom chair behind it.
   t.box(0,h-.021,0,1.226,.042,.685,0x94846f,'wood');
   t.box(0,h-.048,.333,1.234,.053,.027,0x725742,'wood');
   for(const i of pair)for(const j of pair)
     t.box(.535*i,.745,.261*j,.058,.673,.058,0x84644b,'wood');
   const red=0x9f2724,edge=0xb5352c,dull=0x771b17,wood=0x977154;
   const box=(x,y,z,W,H,D,k=red,ry=0,rx=0,rz=0)=>t.box(x,h+y,z,W,H,D,k,'wood',ry,rx,rz);
   box(0,.086,-.041,.542,.122,.026,dull);
   box(0,.149,.023,.553,.025,.253,dull);
   box(0,.164,.147,.566,.027,.014,edge);
   box(0,.317,-.086,.561,.024,.021,edge);
   box(0,.178,-.053,.517,.029,.022,wood);
   for(const s of pair){
     box(s*.256,.035,-.027,.023,.07,.155,dull);
     box(s*.266,.237,-.043,.017,.168,.104,red);
     box(s*.266,.201,.057,.017,.084,.144,edge);
     box(s*.266,.247,.052,.017,.02,.162,edge,0,.51);
     box(s*.268,.176,.129,.022,.048,.035,dull);
     box(s*.269,.317,-.085,.019,.027,.022,wood);
   }
   for(let j=0;j<16;j++){
     const x=(j-7.5)*.031,status=[3,9,11,12,13,14,15].includes(j);
     const v=noise(j+.34);
     box(x,.164,-.005,.014,.014,.132,wood,0,.08*(v-.5));
     if(status){
       if(j>=12)box(x,.165,.091,.016,.009,.067,0x714e37,.07);
       continue;
     }
     box(x,.176+v*.01,.055,.029,.021,.157,v>.51?pale:0xc2b393,0,.11*(v-.5));
     out.piano.white++;
     if([0,2,5,7,10].includes(j)){
       box(x+.015,.196,-.003,.016,.023,.105,0x2d2726,.028*(v-.5),-.048);
       out.piano.black++;
     }
   }
   for(let j=0;j<21;j++)box(noise(j+.7)*.532-.266,.165+noise(j+.11)*.014,.155,
      .003+.011*noise(j+.204),.005,.002,0xb78861);
   // Racks, slipped boards and three chairs suggested by the same author's
   // room views 03 and 14. They occupy real space behind the mullions.
   const C=frame(...F.p(2.931,-2.712),F.angle-.418),c=C.builder(w);
   c.box(0,1.081,-.203,1.691,1.414,.027,0x9a8767,'wood',0,.073);
   for(const s of pair)c.box(s*.833,1.081,.056,.039,1.414,.534,0xc0ad8e,'wood',0,.073);
   for(let j=0;j<4;j++)c.box(.023,1.659-.375*j,-.006,1.633,.04,.509,0x928571,'wood',0,.089);
   for(const [x,y,z,tint,a]of [[0,.615,.114,0x8c9782,-.134],[.139,1.324,.377,0x8a9888,.072],[-.045,.873,.243,0x818976,-.057]])
     c.box(x,y,z,1.497,.273,.033,tint,'wood',.061,.132,a);
   for(const [u,v,a]of [[1.155,-1.286,-.62],[3.395,-1.829,.19],[4.575,-2.303,-.323]]){
     const q=w.builder(...F.p(u,v),F.angle+a);
     q.box(0,.703,0,.341,.036,.331,0x966d50,'wood');
     for(const i of pair){
       q.box(i*.143,.558,.142,.03,.297,.03,iron,'wood');
       q.box(i*.143,.727,-.144,.03,.635,.03,iron,'wood');
     }
     q.box(0,.994,-.144,.328,.085,.025,0xa5815d,'wood');
   }
   for(let j=0;j<72;j++){
     const r=noise(j+.25);
     b.box(.613+noise(j+15.2)*5.28,.422+.036*r,-.584-noise(j+.37)*3.193,
       .038+.061*r,.025+.018*r,.051+r*.074,0xb29e81,'plaster',r*PI,.24,noise(j+.017)*.285);
   }
 };
})();
