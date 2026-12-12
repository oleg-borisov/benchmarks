/* Broad Copernicus-derived terrain estimator. Independent of fallback map. */
(() => {
 'use strict';
 const {samples,size,step,radius,datum}=window.ZONE_ELEVATION;
 const raw=atob(samples),vals=new Int16Array(size*size);
 if(raw.length!==vals.length*2)throw new Error('Bad city height grid');
 for(let i=0;i<vals.length;i++)vals[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
 const cap=x=>Math.min(size-1.00001,Math.max(0,x));
 window.cityElevation=(x,z)=>{
   const u=cap((x+radius)/step),v=cap((z+radius)/step);
   const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,n=j*size+i;
   return ((vals[n]*(1-a)+vals[n+1]*a)*(1-b)+(vals[n+size]*(1-a)+vals[n+size+1]*a)*b)*.01;
 };
 window.cityElevation.datum=datum;
})();
