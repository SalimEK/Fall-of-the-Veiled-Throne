(function(root){
 // Render the game world at physical device pixels while all navigation and input
 // remain in CSS pixels. A 3.5-megapixel budget avoids excessive memory on larger displays.
 function resolution(w,h,deviceRatio){
  w=Math.max(1,Math.floor(w));h=Math.max(1,Math.floor(h));
  const scale=Math.max(1,Math.min(3,Math.max(1,Number(deviceRatio)||1),Math.sqrt(3500000/(w*h))));
  return {cssW:w,cssH:h,width:Math.round(w*scale),height:Math.round(h*scale),x:Math.round(w*scale)/w,y:Math.round(h*scale)/h,scale};
 }
 if(typeof module!=='undefined')module.exports=resolution;else root.RealmRenderResolution=resolution;
})(typeof window!=='undefined'?window:this);
