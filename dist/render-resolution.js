(function(root){
 // Render the game world at physical device pixels while all navigation and input
 // remain in CSS pixels. A 3.5-megapixel budget avoids excessive memory on larger displays.
 function resolution(w,h,deviceRatio){
  w=Math.max(1,Math.floor(w));h=Math.max(1,Math.floor(h));
  const scale=Math.max(1,Math.min(3,Math.max(1,Number(deviceRatio)||1),Math.sqrt(3500000/(w*h))));
  return {cssW:w,cssH:h,width:Math.round(w*scale),height:Math.round(h*scale),x:Math.round(w*scale)/w,y:Math.round(h*scale)/h,scale};
 }
 // Keep the native-quality buffer unless a mobile device is consistently missing
 // its frame budget. A small step-down in rendering pixels affects neither game logic nor DOM HUD.
 resolution.nextCap=function(samples,scale,shortSide){
  if(shortSide>650||scale<=2.05||samples.length<120)return null;
  const recent=samples.slice(-120),slow=recent.filter(ms=>ms>25).length,mean=recent.reduce((a,b)=>a+b,0)/recent.length;
  return slow>=60&&mean>25?Math.max(2,scale*.85):null;
 };
 if(typeof module!=='undefined')module.exports=resolution;else root.RealmRenderResolution=resolution;
})(typeof window!=='undefined'?window:this);
