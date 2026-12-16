import{f as e}from"./c-core-DqW38YCP.js";import{t}from"./c-react-BbE_VlDE.js";import{t as n}from"./c-jsx-runtime-3MEt7yhz.js";var r=e(t(),1),i=n(),a=96,o=.18,s=1024,c=96,l=260,u={gloss:0,matte:1,holo:2},d=1,f=`#version 300 es
in vec2 aGrid;
uniform vec2 uCanvas;
uniform vec2 uMesh;
uniform vec2 uCenter;
uniform vec2 uDir;
uniform float uFold;
uniform float uRadius;
uniform float uAngle;
uniform float uScale;
uniform float uLift;
uniform int uPass;
uniform vec2 uShadowOffset;
uniform vec2 uShadowSlope;
out vec2 vUv;
out float vFold;
out vec3 vNormal;
out vec3 vPos;
out float vHeight;
out float vCurl;
const float PI = 3.14159265;

void main() {
  vec2 local = (aGrid - 0.5) * uMesh;
  float s = dot(local, uDir);
  float d = uFold - s;
  vec3 normal = vec3(0.0, 0.0, 1.0);
  float z = 0.0;
  vec2 p = local;
  if (d > 0.0) {
    float theta = d / uRadius;
    float along = uFold + d - PI * uRadius;
    z = 2.0 * uRadius;
    normal = vec3(0.0, 0.0, -1.0);
    if (theta < PI) {
      along = uFold - uRadius * sin(theta);
      z = uRadius * (1.0 - cos(theta));
      normal = vec3(uDir * sin(theta), cos(theta));
    }
    p += (along - s) * uDir;
  }
  float c = cos(uAngle);
  float sn = sin(uAngle);
  vec2 turned = vec2(c * p.x - sn * p.y, sn * p.x + c * p.y) * uScale;
  vNormal = vec3(c * normal.x - sn * normal.y, sn * normal.x + c * normal.y, normal.z);
  vUv = aGrid;
  vFold = d;
  vCurl = z * uScale;
  float height = z * uScale + uLift;
  vec2 screen = uCenter + turned;
  float depth = 0.0;
  if (uPass == 0 || uPass == 2) {
    vHeight = uPass == 0 ? height : z * uScale;
    screen += uShadowOffset + uShadowSlope * vHeight;
  } else {
    vHeight = height;
    depth = clamp(-height / 1000.0, -1.0, 1.0);
  }
  vPos = vec3(uCenter + turned, height);
  gl_Position = vec4(screen.x / uCanvas.x * 2.0 - 1.0, 1.0 - screen.y / uCanvas.y * 2.0, depth, 1.0);
}`,p=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uImage;
uniform int uPass;
uniform int uFinish;
uniform vec3 uBack;
uniform vec3 uLight;
uniform float uShine;
uniform float uShadow;
uniform float uTexel;
uniform float uLod;
uniform float uRadius;
uniform vec2 uGlint;
in vec2 vUv;
in float vFold;
in vec3 vNormal;
in vec3 vPos;
in float vHeight;
in float vCurl;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 spectrum(float t) {
  t = fract(t) * 6.0;
  vec3 a = vec3(1.0, 0.478, 0.46);
  vec3 b = vec3(1.0, 0.928, 0.38);
  vec3 c = vec3(0.659, 1.0, 0.38);
  vec3 d = vec3(0.52, 1.0, 0.968);
  vec3 e = vec3(0.48, 0.584, 1.0);
  vec3 f = vec3(0.68, 0.52, 1.0);
  if (t < 1.0) return mix(a, b, t);
  if (t < 2.0) return mix(b, c, t - 1.0);
  if (t < 3.0) return mix(c, d, t - 2.0);
  if (t < 4.0) return mix(d, e, t - 3.0);
  if (t < 5.0) return mix(e, f, t - 4.0);
  return mix(f, a, t - 5.0);
}

float bars(float t) {
  t = fract(t) * 12.0;
  if (t < 3.8) return mix(0.08, 0.6, t / 3.8);
  if (t < 4.5) return mix(0.6, 0.72, (t - 3.8) / 0.7);
  if (t < 5.2) return mix(0.72, 0.6, (t - 4.5) / 0.7);
  if (t < 10.0) return mix(0.6, 0.08, (t - 5.2) / 4.8);
  return 0.08;
}

void main() {
  if (uPass == 0) {
    float alpha;
    if (vFold > 0.0) {
      alpha = textureLod(uImage, vUv, log2(max(1.5 * uTexel, 1.0))).a * (1.0 - smoothstep(0.0, uRadius, vCurl));
    } else {
      alpha = textureLod(uImage, vUv, log2(max((1.2 + vHeight * 0.55) * uTexel, 1.0))).a;
    }
    outColor = vec4(0.0, 0.0, 0.0, alpha * uShadow / (1.0 + vHeight * 0.03));
    return;
  }
  if (uPass == 2) {
    if (vFold <= 0.0) discard;
    float alpha = textureLod(uImage, vUv, log2(max(uTexel, 1.0))).a * smoothstep(0.0, uRadius, vCurl);
    outColor = vec4(alpha);
    return;
  }
  if (uPass == 1 && vFold > 0.0) discard;
  if (uPass == 3 && vFold <= 0.0) discard;
  vec4 art = textureLod(uImage, vUv, uLod);
  if (art.a < 0.004) discard;
  bool front = vNormal.z >= 0.0;
  vec3 n = normalize(front ? vNormal : -vNormal);
  vec3 toLight = normalize(uLight - vPos);
  vec3 halfway = normalize(toLight + vec3(0.0, 0.0, 1.0));
  float diffuse = max(dot(n, toLight), 0.0);
  float nh = max(dot(n, halfway), 0.0);
  vec3 key = normalize(vec3(-0.45, -0.6, 0.66));
  float shade = clamp(0.5 + 0.25 * dot(n, key) / key.z + 0.25 * n.z, 0.5, front ? 1.0 : 1.08);
  if (uPass == 1) shade = 1.0;
  vec3 color;
  if (!front) {
    float grain = hash(floor(vUv * 700.0)) * 0.06 - 0.03;
    color = uBack * (0.7 + 0.3 * diffuse + grain) * art.a + vec3(pow(nh, 24.0) * 0.2 * uShine) * art.a;
  } else if (uFinish == 1) {
    color = art.rgb * (0.8 + 0.22 * diffuse) + vec3(pow(nh, 8.0) * 0.08 * uShine) * art.a;
  } else if (uFinish == 2) {
    vec3 albedo = art.rgb / art.a;
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
    float foil = smoothstep(0.5, 0.92, lum);
    vec2 q = vUv - uGlint;
    float near = exp(-dot(q, q) * 3.0);
    float tilt = dot(n.xy, vec2(0.6, 0.8)) * 1.6;
    vec3 rainbow = spectrum((vUv.x + vUv.y) * 0.85 - (uGlint.x + uGlint.y) * 1.2 + tilt);
    float streak = bars((vUv.x - vUv.y) * 2.6 + uGlint.x * 1.8 - uGlint.y * 0.6 + tilt * 0.5);
    float band = smoothstep(0.32, 0.7, streak);
    vec3 silver = vec3(0.8, 0.82, 0.86) * (0.88 + 0.16 * diffuse);
    vec3 film = mix(silver, rainbow * 1.08, clamp(band * (0.55 + 0.45 * near) + 0.18 * near, 0.0, 1.0));
    vec3 ink = albedo * (0.86 + 0.14 * diffuse) + rainbow * band * 0.22 * (0.4 + 0.6 * near);
    vec3 base = mix(albedo * (0.86 + 0.14 * diffuse), mix(ink, film, foil), uShine * 0.6 + 0.4);
    vec2 cell = floor(vUv * 180.0);
    vec2 jitter = vec2(hash(cell), hash(cell + 7.3)) * 0.6 + 0.2;
    float dist = length(fract(vUv * 180.0) - jitter);
    vec3 facet = normalize(vec3(vec2(hash(cell + 2.1), hash(cell + 5.7)) * 2.0 - 1.0, 1.6));
    float glint = pow(max(dot(facet, halfway), 0.0), 60.0) * smoothstep(0.32, 0.05, dist) * step(0.55, hash(cell + 3.1)) * (0.15 + 0.85 * foil);
    color = (base + spectrum(hash(cell) + uGlint.x) * glint * 1.6 * uShine + vec3(pow(nh, 140.0) * 0.4 * uShine)) * art.a;
  } else {
    color = art.rgb * (0.86 + 0.16 * diffuse) + vec3(pow(nh, 220.0) * 0.4 + pow(nh, 24.0) * 0.03) * uShine * art.a;
  }
  float bend = uPass == 3 ? smoothstep(0.0, uRadius * 0.6, vCurl) : 0.0;
  float glare = pow(max(dot(n, normalize(key + vec3(0.0, 0.0, 1.0))), 0.0), 28.0) * bend * (0.18 + 0.3 * uShine);
  outColor = vec4(min(color * shade + vec3(glare) * art.a, vec3(art.a)), art.a);
}`,m=`#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,h=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform float uSigma;
uniform float uStrength;
uniform int uMode;
in vec2 vUv;
out vec4 outColor;

void main() {
  if (uMode == 1) {
    outColor = vec4(0.0, 0.0, 0.0, texture(uSource, vUv).a * uStrength);
    return;
  }
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int i = -8; i <= 8; i++) {
    float offset = float(i);
    float weight = exp(-0.5 * offset * offset / (uSigma * uSigma));
    sum += texture(uSource, vUv + uStep * offset) * weight;
    total += weight;
  }
  outColor = sum / total;
}`,g=(e,t,n)=>Math.min(n,Math.max(t,e)),_=e=>Math.atan2(Math.sin(e),Math.cos(e)),v=e=>e*Math.PI/180,y=(e,t,n,r,i,a)=>{let o=2*Math.PI*r,s=`${t}V`;e[s]+=(o*o*(n-e[t])-2*i*o*e[s])*a,e[t]+=e[s]*a},b=(e,t,n)=>{let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null},x=(e,t,n)=>{let r=b(e,e.VERTEX_SHADER,t),i=b(e,e.FRAGMENT_SHADER,n),a=e.createProgram();if(!r||!i||!a)return null;if(e.attachShader(a,r),e.attachShader(a,i),e.bindAttribLocation(a,0,`aGrid`),e.linkProgram(a),e.deleteShader(r),e.deleteShader(i),!e.getProgramParameter(a,e.LINK_STATUS))return e.deleteProgram(a),null;let o={},s=e.getProgramParameter(a,e.ACTIVE_UNIFORMS);for(let t=0;t<s;t++){let n=e.getActiveUniform(a,t);n&&(o[n.name]=e.getUniformLocation(a,n.name))}return{program:a,uniforms:o}},S=e=>{let t=[...e].sort((e,t)=>e[0]-t[0]||e[1]-t[1]);if(t.length<3)return t;let n=(e,t,n)=>(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0]),r=[];t.forEach(e=>{for(;r.length>=2&&n(r[r.length-2],r[r.length-1],e)<=0;)r.pop();r.push(e)});let i=[];for(let e=t.length-1;e>=0;e--){let r=t[e];for(;i.length>=2&&n(i[i.length-2],i[i.length-1],r)<=0;)i.pop();i.push(r)}return r.slice(0,-1).concat(i.slice(0,-1))},C=({imageSrc:e,width:t=200,rotate:n=0,peelDirection:b=0,peelBackHoverPct:C=25,peelBackActivePct:w=40,curlRadius:ee=12,finish:T=`gloss`,backColor:E=`#d4d4d8`,lightingIntensity:D=.5,shadowIntensity:O=.6,followPointer:k=!0,draggable:A=!0,swing:j=1,friction:M=.5,bounce:N=.35,intro:P=!0,initialPosition:F=`center`,onDragStart:te,onDragEnd:I,dpr:L,className:R=``,style:z,...B})=>{let ne=(0,r.useRef)(null),re=(0,r.useRef)(null),ie=(0,r.useRef)(null),V=(0,r.useRef)(null),H={imageSrc:e,width:Math.max(16,t),rotate:v(n),peelDirection:v(b),hoverPeel:g(C,0,100)/100,activePeel:g(w,0,100)/100,curlRadius:Math.max(2,ee),finish:u[T]??0,backColor:E,lighting:g(D,0,1),shadow:g(O,0,1),followPointer:k,draggable:A,swing:g(j,0,3),friction:g(M,0,1),bounce:g(N,0,1),intro:P,initialPosition:F,onDragStart:te,onDragEnd:I,dpr:L},U=(0,r.useRef)(H);return U.current=H,(0,r.useEffect)(()=>{let e=ne.current,t=re.current,n=ie.current,r=e?.parentElement,i=t?.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!0,depth:!0,stencil:!1});if(!e||!t||!n||!r||!i)return;let u=x(i,f,p),v=x(i,m,h);if(!u||!v)return;let b=u.uniforms,C=v.uniforms,w=[0,1].map(()=>{let e=i.createTexture();return i.bindTexture(i.TEXTURE_2D,e),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),{texture:e,buffer:i.createFramebuffer(),width:0,height:0}}),ee=()=>{let e=Math.max(1,Math.round(R.size/2)),t=e;w.forEach(n=>{(n.width!==e||n.height!==t)&&(n.width=e,n.height=t,i.bindTexture(i.TEXTURE_2D,n.texture),i.texImage2D(i.TEXTURE_2D,0,i.RGBA8,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null),i.bindFramebuffer(i.FRAMEBUFFER,n.buffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,n.texture,0))}),i.bindFramebuffer(i.FRAMEBUFFER,null)},T=new Float32Array(18818);for(let e=0;e<=a;e++)for(let t=0;t<=a;t++){let n=(e*97+t)*2;T[n]=t/a,T[n+1]=e/a}let E=new Uint16Array(55296),D=0;for(let e=0;e<a;e++)for(let t=0;t<a;t++){let n=e*97+t,r=n+1,i=n+a+1,o=i+1;E.set([n,r,o,n,o,i],D),D+=6}let O=i.createVertexArray();i.bindVertexArray(O);let k=i.createBuffer();i.bindBuffer(i.ARRAY_BUFFER,k),i.bufferData(i.ARRAY_BUFFER,T,i.STATIC_DRAW),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0);let A=i.createBuffer();i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,A),i.bufferData(i.ELEMENT_ARRAY_BUFFER,E,i.STATIC_DRAW);let j=i.createTexture(),M=document.createElement(`canvas`),N=M.getContext(`2d`,{willReadFrequently:!0}),P=document.createElement(`canvas`).getContext(`2d`,{willReadFrequently:!0}),F=new Map,te=e=>{let t=String(e),n=F.get(t);if(n)return n;let r=[.83,.83,.85];if(P){P.clearRect(0,0,1,1),P.fillStyle=`#d4d4d8`,P.fillStyle=t,P.fillRect(0,0,1,1);let[e,n,i]=P.getImageData(0,0,1,1).data;r=[e/255,n/255,i/255]}return F.set(t,r),r},I=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,L={ready:!1,aspect:1,meshX:1,meshY:1,texel:1,mask:null,maskW:1,maskH:1,hull:[]},R={ratio:1,size:1,density:0},z={width:1,height:1},B={x:0,y:0,vx:0,vy:0,placed:!1,swing:0,swingV:0,peel:0,peelV:0,lift:0,liftV:0,dir:U.current.peelDirection,hover:!1,local:{x:0,y:0},press:null,pivotV:{x:0,y:0},light:{x:0,y:0,z:l},pointer:{x:0,y:0,inside:!1},intro:U.current.intro&&!I?0:1};B.intro<1&&(B.lift=1.5,B.peel=.3,B.swing=.1,B.dir+=.6);let H=0,W=0,G=!0,K=null,ae=!0,q=()=>U.current.width*L.aspect,oe=(e,t)=>{let n=U.current.width,r=q();if(!L.hull.length){let i=(Math.abs(e)*n+Math.abs(t)*r)/2;return[-i,i]}let i=1/0,a=-1/0;return L.hull.forEach(([o,s])=>{let c=o*n*e+s*r*t;c<i&&(i=c),c>a&&(a=c)}),[i,a]},se=e=>{if(K=e,L.ready=!1,!e)return;let t=new Image;t.crossOrigin=`anonymous`,t.decoding=`async`,t.onload=()=>{if(!ae||K!==e||!N)return;let n=t.naturalWidth||1,r=t.naturalHeight||1,a=Math.min(1,s/(Math.max(n,r)*1.3599999999999999)),l=Math.max(1,Math.round(n*a)),u=Math.max(1,Math.round(r*a)),d=Math.round(l*o),f=Math.round(u*o);M.width=l+d*2,M.height=u+f*2,N.clearRect(0,0,M.width,M.height),N.drawImage(t,d,f,l,u),i.bindTexture(i.TEXTURE_2D,j),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,M),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.generateMipmap(i.TEXTURE_2D),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),L.aspect=r/n,L.meshX=M.width/l,L.meshY=M.height/u,L.texel=M.width;let p=Math.max(8,Math.round(c*Math.min(1,n/r))),m=Math.max(8,Math.round(c*Math.min(1,r/n)));M.width=p,M.height=m,N.clearRect(0,0,p,m),N.drawImage(t,0,0,p,m);let h=N.getImageData(0,0,p,m).data,g=new Uint8Array(p*m).fill(255),_=[],v=(e,t)=>{let n=t*p+e;g[n]===0||h[n*4+3]>100||(g[n]=0,_.push(n))};for(let e=0;e<p;e++)v(e,0),v(e,m-1);for(let e=0;e<m;e++)v(0,e),v(p-1,e);for(;_.length;){let e=_.pop(),t=e%p,n=(e-t)/p;t>0&&v(t-1,n),t<p-1&&v(t+1,n),n>0&&v(t,n-1),n<m-1&&v(t,n+1)}let y=[];for(let e=0;e<m;e++)for(let t=0;t<p;t++)h[(e*p+t)*4+3]>127&&y.push([(t+.5)/p-.5,(e+.5)/m-.5]);L.mask=g,L.maskW=p,L.maskH=m,L.hull=S(y),L.ready=!0,Y(),Q()},t.src=e},J=!1,ce=()=>{let i=U.current;R.ratio=Math.min(i.dpr||window.devicePixelRatio||1,2),z.width=Math.max(1,r.clientWidth),z.height=Math.max(1,r.clientHeight);let a=q(),o=Math.ceil(Math.hypot(i.width,a)*1.16+2*(36+i.curlRadius));if((o!==R.size||R.ratio!==R.density)&&(R.size=o,R.density=R.ratio,e.style.width=`${o}px`,e.style.height=`${o}px`,t.width=Math.round(o*R.ratio),t.height=Math.round(o*R.ratio)),n.style.width=`${i.width}px`,n.style.height=`${a}px`,!B.placed){let e=i.initialPosition,t=e&&typeof e==`object`?e:{x:0,y:0};B.x=z.width/2+(t.x||0),B.y=z.height/2+(t.y||0),B.light={x:B.x-i.width*.45,y:B.y-a*.9,z:l*1.6},B.placed=!0}X()},Y=()=>{J=!0,Q()},le=()=>{let e=U.current,t=e.rotate+B.swing,n=1+.07*Math.max(0,B.lift),r=e.width/2*n,i=q()/2*n,a=Math.abs(Math.cos(t)),o=Math.abs(Math.sin(t));return{x:r*a+i*o,y:r*o+i*a}},X=()=>{let e=U.current,t=le(),n=Math.min(t.x,z.width/2),r=Math.max(z.width-t.x,z.width/2),i=Math.min(t.y,z.height/2),a=Math.max(z.height-t.y,z.height/2);B.x<n?(B.x=n,B.vx<0&&(B.vx=-B.vx*e.bounce)):B.x>r&&(B.x=r,B.vx>0&&(B.vx=-B.vx*e.bounce)),B.y<i?(B.y=i,B.vy<0&&(B.vy=-B.vy*e.bounce)):B.y>a&&(B.y=a,B.vy>0&&(B.vy=-B.vy*e.bounce))},Z=e=>{let t=r.getBoundingClientRect();return{x:e.clientX-t.left-r.clientLeft,y:e.clientY-t.top-r.clientTop}},ue=e=>{let t=-(U.current.rotate+B.swing),n=1+.07*Math.max(0,B.lift),r=e.x-B.x,i=e.y-B.y;return{x:(Math.cos(t)*r-Math.sin(t)*i)/n,y:(Math.sin(t)*r+Math.cos(t)*i)/n}},de=e=>{if(!L.mask)return!1;let t=U.current,n=Math.floor((e.x/t.width+.5)*L.maskW),r=Math.floor((e.y/q()+.5)*L.maskH);return n<0||r<0||n>=L.maskW||r>=L.maskH?!1:L.mask[r*L.maskW+n]>100},fe=()=>{let r=U.current,a=R.size;e.style.transform=`translate3d(${B.x-a/2}px, ${B.y-a/2}px, 0)`;let o=r.rotate+B.swing,s=1+.07*Math.max(0,B.lift);if(n.style.transform=`translate(-50%, -50%) rotate(${o}rad) scale(${s})`,i.bindFramebuffer(i.FRAMEBUFFER,null),i.viewport(0,0,t.width,t.height),i.clearColor(0,0,0,0),i.clearDepth(1),i.clear(i.COLOR_BUFFER_BIT|i.DEPTH_BUFFER_BIT),!L.ready)return;let c=r.width,l=q(),d=-Math.sin(B.dir),f=Math.cos(B.dir),[p,m]=oe(d,f),h=g(B.peel,0,1),_=p+h*(m-p),y=Math.max(0,B.lift),x=a/2,S=55296,T=h>.001;i.useProgram(u.program),i.bindVertexArray(O),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,j),i.uniform1i(b.uImage,0),i.uniform2f(b.uCanvas,a,a),i.uniform2f(b.uMesh,c*L.meshX,l*L.meshY),i.uniform2f(b.uCenter,x,x),i.uniform2f(b.uDir,d,f),i.uniform1f(b.uFold,_),i.uniform1f(b.uRadius,r.curlRadius),i.uniform1f(b.uAngle,o),i.uniform1f(b.uScale,s),i.uniform1f(b.uLift,y*26),i.uniform2f(b.uShadowOffset,1.2,2.4),i.uniform2f(b.uShadowSlope,.28,.55),i.uniform1i(b.uFinish,r.finish),i.uniform3fv(b.uBack,te(r.backColor)),i.uniform3f(b.uLight,B.light.x-(B.x-x),B.light.y-(B.y-x),B.light.z),i.uniform1f(b.uShine,r.lighting),i.uniform1f(b.uShadow,r.shadow*.55),i.uniform1f(b.uTexel,L.texel/(c*L.meshX)),i.uniform1f(b.uLod,Math.max(0,Math.log2(L.texel/(c*L.meshX*s*R.ratio))));let E=ue(B.light);if(i.uniform2f(b.uGlint,E.x/(c*L.meshX)+.5,E.y/(l*L.meshY)+.5),i.disable(i.DEPTH_TEST),T){ee();let[e,n]=w;i.bindFramebuffer(i.FRAMEBUFFER,e.buffer),i.viewport(0,0,e.width,e.height),i.clear(i.COLOR_BUFFER_BIT),i.disable(i.BLEND),i.uniform1i(b.uPass,2),i.drawElements(i.TRIANGLES,S,i.UNSIGNED_SHORT,0),i.useProgram(v.program),i.uniform1i(C.uSource,1),i.uniform1i(C.uMode,0),i.uniform1f(C.uSigma,Math.min(4,(2.5+r.curlRadius*.15)/2)),i.activeTexture(i.TEXTURE1),i.bindFramebuffer(i.FRAMEBUFFER,n.buffer),i.bindTexture(i.TEXTURE_2D,e.texture),i.uniform2f(C.uStep,1/e.width,0),i.drawArrays(i.TRIANGLES,0,3),i.bindFramebuffer(i.FRAMEBUFFER,e.buffer),i.bindTexture(i.TEXTURE_2D,n.texture),i.uniform2f(C.uStep,0,1/e.height),i.drawArrays(i.TRIANGLES,0,3),i.bindFramebuffer(i.FRAMEBUFFER,null),i.viewport(0,0,t.width,t.height),i.useProgram(u.program),i.activeTexture(i.TEXTURE0)}i.enable(i.BLEND),i.blendFunc(i.ONE,i.ONE_MINUS_SRC_ALPHA),i.uniform1i(b.uPass,0),i.drawElements(i.TRIANGLES,S,i.UNSIGNED_SHORT,0),i.uniform1i(b.uPass,1),i.drawElements(i.TRIANGLES,S,i.UNSIGNED_SHORT,0),T&&(i.useProgram(v.program),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,w[0].texture),i.uniform1i(C.uMode,1),i.uniform1f(C.uStrength,r.shadow*.6),i.drawArrays(i.TRIANGLES,0,3),i.useProgram(u.program),i.activeTexture(i.TEXTURE0),i.enable(i.DEPTH_TEST),i.depthFunc(i.LESS),i.uniform1i(b.uPass,3),i.drawElements(i.TRIANGLES,S,i.UNSIGNED_SHORT,0),i.disable(i.DEPTH_TEST))},pe=e=>{if(H=0,J&&(J=!1,ce()),!G||document.hidden)return;let n=U.current,r=W?g((e-W)/1e3,.001,1/30):1/60;W=e,n.imageSrc!==K&&se(n.imageSrc);let i=q();B.intro<1&&L.ready&&(B.intro=Math.min(1,B.intro+r/1.1));let a=B.press,o=a&&a.moving?a:null;if(o){let e=o.pointer,t=o.pivot,a=1-Math.exp(-r/.045),s=B.pivotV.x+((e.x-t.x)/r-B.pivotV.x)*a,c=B.pivotV.y+((e.y-t.y)/r-B.pivotV.y)*a,l=(s-B.pivotV.x)/r,u=(c-B.pivotV.y)/r;B.pivotV.x=s,B.pivotV.y=c,o.pivot={x:e.x,y:e.y};let d=n.rotate+B.swing,f=-(Math.cos(d)*o.grab.x-Math.sin(d)*o.grab.y),p=-(Math.sin(d)*o.grab.x+Math.cos(d)*o.grab.y),m=(n.width*n.width+i*i)/12+f*f+p*p,h=(f*-g(u,-24e3,24e3)-p*-g(l,-24e3,24e3))/m,_=2*Math.PI*1.5;B.swingV+=(h*1.1*n.swing-_*_*B.swing-.9*_*B.swingV)*r,B.swing=g(B.swing+B.swingV*r,-1.2,1.2);let v=n.rotate+B.swing,y=1+.07*Math.max(0,B.lift);B.x=e.x-(Math.cos(v)*o.grab.x-Math.sin(v)*o.grab.y)*y,B.y=e.y-(Math.sin(v)*o.grab.x+Math.cos(v)*o.grab.y)*y,X()}else{y(B,`swing`,0,1.4,.32,r);let e=Math.exp(-r*(1.5+9*n.friction));B.vx*=e,B.vy*=e,Math.hypot(B.vx,B.vy)<4&&(B.vx=0,B.vy=0),B.x+=B.vx*r,B.y+=B.vy*r,X()}let s=B.intro<.2,c=s?.3:a?n.activePeel:B.hover?n.hoverPeel:0;y(B,`peel`,c,a||B.hover?3:3.6,a||B.hover?.7:.62,r),y(B,`lift`,+!!o,3.2,.55,r);let u=n.peelDirection;a&&Math.hypot(a.grab.x,a.grab.y)>Math.min(n.width,i)*.12?u=Math.atan2(a.grab.x,-a.grab.y):n.followPointer&&B.hover&&Math.hypot(B.local.x,B.local.y)>Math.min(n.width,i)*.12&&(u=Math.atan2(B.local.x,-B.local.y)),s||(B.dir+=_(u-B.dir)*(1-Math.exp(-r/.12)));let d=B.pointer.inside?{x:B.pointer.x,y:B.pointer.y,z:l}:{x:B.x-n.width*.45,y:B.y-i*.9,z:l*1.6},f=1-Math.exp(-r/.08);B.light.x+=(d.x-B.light.x)*f,B.light.y+=(d.y-B.light.y)*f,B.light.z+=(d.z-B.light.z)*f,t.style.opacity=String(g(B.intro/.12,0,1)),fe(),B.intro<1&&L.ready||a||Math.abs(B.peel-c)>5e-4||Math.abs(B.peelV)>5e-4||Math.abs(B.lift-+!!o)>5e-4||Math.abs(B.liftV)>5e-4||Math.abs(B.swing)>5e-4||Math.abs(B.swingV)>5e-4||B.vx!==0||B.vy!==0||Math.abs(_(u-B.dir))>.002||Math.hypot(d.x-B.light.x,d.y-B.light.y,d.z-B.light.z)>.5?H=requestAnimationFrame(pe):W=0};function Q(){!H&&G&&!document.hidden&&(H=requestAnimationFrame(pe))}let me=e=>{let t=Z(e);B.local=ue(t);let r=de(B.local);r!==B.hover&&(B.hover=r),n.style.cursor=r&&U.current.draggable?B.press?`grabbing`:`grab`:``},he=e=>{let t=Z(e);B.pointer.x=t.x,B.pointer.y=t.y,B.pointer.inside=t.x>=0&&t.y>=0&&t.x<=z.width&&t.y<=z.height,Q()},ge=e=>{let t=B.press;if(!t)me(e);else if(t.id===e.pointerId){let n=Z(e);t.pointer=n,!t.moving&&Math.hypot(n.x-t.origin.x,n.y-t.origin.y)>3&&(t.moving=U.current.draggable,t.moving&&U.current.onDragStart?.()),t.samples.push({x:n.x,y:n.y,t:performance.now()}),t.samples.length>8&&t.samples.shift()}Q()},_e=()=>{B.press||(B.hover=!1,n.style.cursor=``,Q())},ve=t=>{let r=U.current;if(t.button!==0||!L.ready||(me(t),!B.hover))return;let i=Z(t);B.press={id:t.pointerId,grab:ue(i),origin:i,pointer:i,pivot:i,moving:!1,samples:[]},B.pivotV={x:0,y:0},B.vx=0,B.vy=0,n.setPointerCapture?.(t.pointerId),r.draggable&&(n.style.cursor=`grabbing`,d+=1,e.style.zIndex=String(d)),t.preventDefault(),Q()},$=e=>{let t=B.press;if(!t||t.id!==e.pointerId)return;B.press=null,n.hasPointerCapture?.(e.pointerId)&&n.releasePointerCapture(e.pointerId);let r=performance.now(),i=t.samples.filter(e=>r-e.t<90);if(t.moving&&i.length>1&&!I){let e=i[0],t=i[i.length-1],n=Math.max(t.t-e.t,16)/1e3,r=2600;B.vx=g((t.x-e.x)/n,-2600,r),B.vy=g((t.y-e.y)/n,-2600,r)}me(e),e.pointerType!==`mouse`&&(B.hover=!1),t.moving&&U.current.onDragEnd?.(),Q()},ye=()=>{B.pointer.inside=!1,Q()},be=()=>{W=0,Q()},xe=new ResizeObserver(()=>{Y(),Q()});xe.observe(r);let Se=new IntersectionObserver(e=>{G=e.some(e=>e.isIntersecting),G&&(W=0,Q())});return Se.observe(r),window.addEventListener(`pointermove`,he,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,ye),document.addEventListener(`visibilitychange`,be),n.addEventListener(`pointermove`,ge),n.addEventListener(`pointerleave`,_e),n.addEventListener(`pointerdown`,ve),n.addEventListener(`pointerup`,$),n.addEventListener(`pointercancel`,$),se(U.current.imageSrc),Y(),V.current=()=>{Y(),Q()},Q(),()=>{ae=!1,cancelAnimationFrame(H),V.current=null,xe.disconnect(),Se.disconnect(),window.removeEventListener(`pointermove`,he),document.documentElement.removeEventListener(`pointerleave`,ye),document.removeEventListener(`visibilitychange`,be),n.removeEventListener(`pointermove`,ge),n.removeEventListener(`pointerleave`,_e),n.removeEventListener(`pointerdown`,ve),n.removeEventListener(`pointerup`,$),n.removeEventListener(`pointercancel`,$),i.deleteTexture(j),w.forEach(e=>{i.deleteTexture(e.texture),i.deleteFramebuffer(e.buffer)}),i.deleteProgram(v.program),i.deleteBuffer(k),i.deleteBuffer(A),i.deleteVertexArray(O),i.deleteProgram(u.program),t.isConnected||i.getExtension(`WEBGL_lose_context`)?.loseContext()}},[]),(0,r.useEffect)(()=>{V.current?.()}),(0,i.jsxs)(`div`,{ref:ne,className:`sticker-peel${R?` ${R}`:``}`,style:z,...B,children:[(0,i.jsx)(`canvas`,{ref:re,className:`sticker-peel-canvas`,"aria-hidden":`true`}),(0,i.jsx)(`div`,{ref:ie,className:`sticker-peel-hit`})]})};export{C as default};