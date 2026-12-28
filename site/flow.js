const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),control=document.querySelector('#pause')
let w,h,frame,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,previous=0
function draw(){
  c.clearRect(0,0,w,h)
  const mobile=w<=650, left=mobile?-w*.12:w*.37, width=w-left, scale=Math.min(h,width)
  function point(u,k){
    const a=u*5.7+t*.32
    return [left+u*width,h*(mobile?.55:.53)+scale*(.235*Math.sin(u*5.6-.36+t*.12)+.08*Math.cos(9*u+t*.33)+k*(.22+.18*Math.cos(a))+.08*Math.sin(k*5+a))]
  }
  c.globalCompositeOperation='lighter'
  let g=c.createLinearGradient(left,0,w,0)
  g.addColorStop(0,'#ff002000');g.addColorStop(.34,'#f01030aa');g.addColorStop(.76,'#ff2634');g.addColorStop(1,'#ad001caa')
  c.strokeStyle=g
  for(let j=0;j<124;j++){
    const k=(j-62)/62
    c.beginPath()
    for(let i=0;i<=110;i++){
      const [x,y]=point(i/110,k+.012*Math.sin(j*22))
      c.lineTo(x,y)
    }
    c.lineWidth=j%19===0?2:0.78;c.globalAlpha=.12+.21*(.5+.5*Math.sin(j*.57))
    c.stroke()
  }
  for(let j=0;j<550;j++){
    let u=(j*.618+t*.044*(1+j%3))%1
    const [x,y]=point(u,Math.sin(j*36.84)*1.23)
    c.globalAlpha=Math.min(1,u*2)*(.2+.45*Math.abs(Math.sin(j)))
    c.fillStyle=j%5?'#ff2437':'#ffc0a9'
    c.beginPath();c.arc(x,y,j%13?1:2.4,0,7);c.fill()
  }
  c.globalCompositeOperation='source-over'
  for(let j=0;j<23;j++){
    let u=(j*.7107+t*(.017+.003*(j%6)))%1.15
    const [x,y]=point(u,Math.cos(j*42)*.92)
    let r=scale*(.014+.007*(j%6)+(j%7===0?.055:0))
    c.save();c.globalAlpha=Math.max(0,Math.min(1,(u-(mobile?0:.18))*4))
    c.translate(x,y);c.rotate(Math.cos(j*48+t*.25)*1.4)
    c.scale(r,r*(.38+.46*Math.abs(Math.sin(j*5+t*.2))))
    let cell=c.createRadialGradient(.08,.15,.04,0,0,1)
    ;['#42000a','#75000e','#d90a1c','#ff473b','#a60013','#450007'].forEach((color,i)=>cell.addColorStop([0,.38,.64,.78,.91,1][i],color))
    c.fillStyle=cell;c.beginPath();c.arc(0,0,1,0,7);c.fill()
    const shade=c.createLinearGradient(0,-1,0,1)
    shade.addColorStop(0,'#ffbaa270');shade.addColorStop(.36,'#93001a11');shade.addColorStop(1,'#26000bde')
    c.fillStyle=shade;c.fill();c.restore()
  }
}
function step(now){
  if(!paused && now-previous>=33){
    t+=Math.min(50,now-previous)/1000;previous=now;draw()
  }
  if(!paused)frame=requestAnimationFrame(step)
}
function toggle(){
  cancelAnimationFrame(frame)
  control.textContent=paused?'▶':'Ⅱ'
  control.setAttribute('aria-label',paused?'Tiếp tục dòng chảy':'Tạm dừng dòng chảy')
  if(!paused)frame=requestAnimationFrame(step)
}
control.onclick=()=>{paused=!paused;toggle()}
new ResizeObserver(()=>{
  const d=Math.min(devicePixelRatio,2)
  w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*d;canvas.height=h*d;c.scale(d,d);draw()
}).observe(canvas)
toggle()
