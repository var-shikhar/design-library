// word-swap-hero: our own code for this Premium demo.
(function () {
  // The swapping word: each one rolls up out of view while the next rolls in, with a slight blur.
  var words = ['lorem', 'ipsum work', 'dolor tasks', 'sit amet', 'every day'], i = 0, el = document.getElementById('w');
  function swap() {
    i = (i + 1) % words.length;
    gsap.timeline()
      .to(el, { yPercent: -110, filter: 'blur(6px)', opacity: 0, duration: .45, ease: 'power3.in' })
      .set(el, { yPercent: 110, textContent: words[i] })
      .to(el, { yPercent: 0, filter: 'blur(0px)', opacity: 1, duration: .7, ease: 'expo.out' });
  }
  if (!DEMO.reduce) setInterval(swap, 2400);

  // The mascot: a soft round character drawn by a ray-marching shader. Its eyes follow the cursor and it blinks.
  var c = document.getElementById('m'), P = DEMO.pointer;
  var q = GLQ(c, [
    'uniform vec2 uRes;uniform float uTime;uniform vec2 uLook;uniform float uBlink;',
    'float sdS(vec3 p,float r){return length(p)-r;}',
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    'vec2 map(vec3 p){',
    ' float bob=sin(uTime*1.6)*.06; p.y-=bob;',
    ' vec3 q=p; q.y*=1.08; float body=sdS(q,1.);',
    ' float ear1=sdS(p-vec3(-.62,.82,0.),.32), ear2=sdS(p-vec3(.62,.82,0.),.32);',
    ' body=smin(body,min(ear1,ear2),.25);',
    ' float feet=min(sdS(p-vec3(-.45,-.95,.2),.28),sdS(p-vec3(.45,-.95,.2),.28)); body=smin(body,feet,.2);',
    ' vec3 e=vec3(uLook*.12,0.); float eyeL=sdS(p-vec3(-.34,.12,.86)-e,.2), eyeR=sdS(p-vec3(.34,.12,.86)-e,.2);',
    ' float eyes=min(eyeL,eyeR); eyes=max(eyes,abs(p.y-.12-e.y)-.2*(1.-uBlink));',
    ' return eyes<body?vec2(eyes,2.):vec2(body,1.);',
    '}',
    'vec3 nor(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}',
    'void main(){',
    ' vec2 uv=(vUv-.5)*2.; uv.x*=uRes.x/uRes.y;',
    ' vec3 ro=vec3(0.,0.,4.2), rd=normalize(vec3(uv,-2.2));',
    ' float a=uLook.x*.35; mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a)); ro.xz=R*ro.xz; rd.xz=R*rd.xz;',
    ' float t=0.; vec2 h=vec2(0.); for(int i=0;i<80;i++){h=map(ro+rd*t); if(h.x<.001||t>9.)break; t+=h.x;}',
    ' vec4 col=vec4(0.);',
    ' if(t<9.){',
    '  vec3 p=ro+rd*t, n=nor(p), l=normalize(vec3(.6,.8,.7));',
    '  float dif=clamp(dot(n,l),0.,1.), fre=pow(1.-clamp(dot(n,-rd),0.,1.),3.), sss=clamp(dot(n,-l)*.5+.5,0.,1.);',
    '  vec3 base=mix(vec3(.55,.42,1.),vec3(1.,.55,.75),clamp(p.y*.5+.5,0.,1.));',
    '  vec3 c=base*(.35+.75*dif)+base*sss*.25+vec3(1.,.9,1.)*fre*.55;',
    '  float spec=pow(clamp(dot(reflect(-l,n),-rd),0.,1.),40.); c+=spec*.6;',
    '  if(h.y>1.5){c=vec3(.06,.05,.09)+spec*1.2+fre*.1;}',
    '  col=vec4(c,1.);',
    ' }',
    ' float sh=smoothstep(.9,0.,length((uv-vec2(0.,-1.25))*vec2(.9,4.)));',
    ' if(col.a<.5) col=vec4(vec3(.1,.08,.15),sh*.18);',
    ' gl_FragColor=col;',
    '}'].join('\n'));
  if (!q) return;
  var gl = q.gl, uRes = q.u('uRes'), uTime = q.u('uTime'), uLook = q.u('uLook'), uBlink = q.u('uBlink');
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  var blink = { v: 0 };
  function doBlink() { gsap.timeline().to(blink, { v: 1, duration: .08 }).to(blink, { v: 0, duration: .12 }); setTimeout(doBlink, 2200 + Math.random() * 2600); }
  if (!DEMO.reduce) setTimeout(doBlink, 1800);
  function resize() { DEMO.fitCanvas(c); gl.uniform2f(uRes, c.width, c.height); }
  resize(); addEventListener('resize', resize);
  var look = { x: 0, y: 0 };
  function frame(t) {
    var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var tx = Math.max(-1, Math.min(1, (P.sx - cx) / (innerWidth * .4))), ty = Math.max(-1, Math.min(1, -(P.sy - cy) / (innerHeight * .4)));
    look.x += (tx - look.x) * .08; look.y += (ty - look.y) * .08;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, DEMO.reduce ? 0 : DEMO.time() / 1000); gl.uniform2f(uLook, look.x, look.y); gl.uniform1f(uBlink, blink.v);
    q.draw(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
