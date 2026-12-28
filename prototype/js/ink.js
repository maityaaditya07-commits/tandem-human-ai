// Liquid ink. Your pointer pours yellow, the AI's blue comes after it, and the shader prints green only where both are.
// Drawn on white and laid over the page with "multiply", exactly like a second pass through a press.
const N = 32;
const FRAG = `precision highp float; uniform vec2 R; uniform float T, D, EB, EY; uniform vec3 B[${N}], Y[${N}];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float blobs(vec2 p, vec3 q[${N}]){float s=0.;for(int i=0;i<${N};i++){vec2 d=p-q[i].xy;s+=q[i].z*q[i].z/(dot(d,d)+1.);}return s;}
float edge(float y,float k){return (sin(y*.011+T*1.3+k)*26.+sin(y*.027-T*1.9+k*2.)*13.+(n(vec2(y*.02+k*9.,T*.5))-.5)*40.);}
float print(float f, vec2 p, float a){ // solid inside, breaking into dots at the rim
  float solid=smoothstep(.96,1.04,f); mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 g=fract(m*p/9.)-.5; float r=clamp((f-.42)/.58,0.,1.)*.62; return max(solid, smoothstep(r+.06,r-.06,length(g))*step(.42,f)); }
void main(){ vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D; vec2 q=p+(vec2(n(p*.012+T*.3),n(p*.012-T*.3+7.))-.5)*22.; float W=R.x/D;
  float fb=blobs(q-vec2(5.,4.),B), fy=blobs(q,Y);
  float sb=(EB*(W+160.)-80.-(p.x-5.)+edge(p.y,1.))/60., sy=(EY*(W+160.)-80.-(W-p.x)+edge(p.y,4.))/60.;
  if(EB>.002) fb=max(fb, .42+clamp(sb,0.,1.)*.7); if(EY>.002) fy=max(fy, .42+clamp(sy,0.,1.)*.7);
  float b=print(fb,p,.26), y=print(fy,p,1.31), g=(h(floor(p*1.4))-.5)*.055;
  vec3 c=mix(vec3(1.),vec3(.498,.831,.969)+g,b)*mix(vec3(1.),vec3(1.,.898,.239)+g,y); gl_FragColor=vec4(c,1.); }`;
export function makeInk(canvas) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram();
  try { gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); } catch { return null; }
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
  gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = {}; for (const k of ['R', 'T', 'D', 'EB', 'EY', 'B', 'Y']) u[k] = gl.getUniformLocation(P, k);
  let D = 1, wasDry = false; const drops = { you: [], ai: [] }, buf = { you: new Float32Array(N * 3), ai: new Float32Array(N * 3) };
  const trail = []; let blue = null, last = null, idle = 9;
  const drop = (w, x, y, r, life, vx = 0, vy = 0) => { const d = drops[w]; d.push({ x, y, r, life, age: 0, vx, vy }); if (d.length > N) d.shift(); };
  return {
    size(w, h, dpr) { D = min(dpr, 1); wasDry = false; canvas.width = w * D; canvas.height = h * D; gl.viewport(0, 0, canvas.width, canvas.height); },
    move(x, y) { idle = 0; pour(x, y); },
    // both inks thrown out from one spot: what a yes looks like
    burst(x, y, who, size = 1) { for (const w of who === 'both' ? ['you', 'ai'] : [who]) for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + (w === 'ai' ? 0.2 : 0), v = (170 + 260 * ((i * 7) % 5) / 5) * size; drop(w, x, y, (13 + (i % 4) * 7) * size, 0.9 + (i % 3) * 0.25, Math.cos(q) * v, Math.sin(q) * v * 0.7); } },
    clear() { drops.you.length = drops.ai.length = trail.length = 0; blue = last = null; },
    draw(s, t, dt, w, h) {
      idle += dt; if (s.pour > 0.5 && idle > 2.2) pour(w * (0.5 + 0.3 * Math.sin(t * 0.8)), h * (0.42 + 0.2 * Math.sin(t * 1.31)), true); // show the idea until someone takes over
      if (trail.length) { const goal = trail.find(p => t - p.t < 0.42) || trail.at(-1); blue ||= { x: goal.x + 90, y: goal.y + 60, dx: 0, dy: 0 }; const k = Math.min(1, dt * 7); blue.x += (goal.x + Math.sin(t * 3.1) * 34 - blue.x) * k; blue.y += (goal.y + Math.cos(t * 2.3) * 26 - blue.y) * k; blue.d = (blue.d || 0) + dt; if (blue.d > 0.03 && s.pour > 0.02) { blue.d = 0; drop('ai', blue.x, blue.y, 40 * s.pour, 1.5); } while (trail.length && t - trail[0].t > 1.2) trail.shift(); }
      for (const w2 of ['you', 'ai']) { const d = drops[w2]; for (const p of d) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * 3.4); p.vx *= f; p.vy = p.vy * f + 60 * dt; } drops[w2] = d.filter(p => p.age < p.life); const B = buf[w2].fill(0); for (let i = 0; i < N; i++) { const p = drops[w2][i]; B[i * 3] = p ? p.x : -9999; B[i * 3 + 1] = p ? p.y : -9999; B[i * 3 + 2] = p ? p.r * 0.62 * Math.min(1, p.age * 14) * (1 - (p.age / p.life) ** 2) : 0; } }
      const dry = s.blue < 0.004 && s.yellow < 0.004 && !drops.you.length && !drops.ai.length;
      if (dry) { if (!wasDry) { gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); wasDry = true; } return; } wasDry = false; // nothing wet: cost nothing
      gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, t % 1000); gl.uniform1f(u.D, D); gl.uniform1f(u.EB, s.blue); gl.uniform1f(u.EY, s.yellow); gl.uniform3fv(u.B, buf.ai); gl.uniform3fv(u.Y, buf.you); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    now: 0,
    set clockNow(v) { this.now = v; clockT = v; },
  };
  function pour(x, y, soft) { trail.push({ x, y, t: clockT }); const d = last ? Math.hypot(x - last.x, y - last.y) : 99; if (d < 9 && !soft) return; const steps = Math.min(5, Math.ceil(d / 26)); for (let i = 1; i <= steps; i++) drop('you', last ? last.x + (x - last.x) * i / steps : x, last ? last.y + (y - last.y) * i / steps : y, Math.min(62, 34 + d * 0.35), 1.5); last = { x, y }; }
}
let clockT = 0; const min = Math.min;
