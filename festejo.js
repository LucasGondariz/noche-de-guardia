// FESTEJO (broma temporal): figura heroica en una terraza, de espaldas al que mira, y cohetes.
// Se activa solo si existe la sección #fiesta en index.html.
window.crearFestejo = function (T, scene, u, px, LUZ) {
  const V = (x, y, z) => new T.Vector3(x, y, z), TX = 40, TZ = 8, TY = 12.5;
  const g = new T.Group(); g.visible = false; scene.add(g);

  // Material a contraluz: casi negro, con borde encendido por el sol
  const vs = `varying vec3 w,n; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
  const sil = (c, borde) => new T.ShaderMaterial({ uniforms: Object.assign({ c: { value: V(...c) }, b: { value: borde } }, u), side: T.DoubleSide, vertexShader: vs,
    fragmentShader: `uniform vec3 c; uniform float b; varying vec3 w,n; void main(){ vec3 v=normalize(w-cameraPosition); float r=pow(1.-abs(dot(normalize(n),v)),3.); gl_FragColor=vec4(c*(.8+.4*abs(n.y))+vec3(1.,.62,.32)*r*b,1.); }` });
  const M = sil([0.03, 0.045, 0.08], 0.75), techo = sil([0.10, 0.12, 0.17], 0.12);

  // Figura: mira al este (+x); el ancho del cuerpo va en z
  const h = new T.Group(); h.position.set(TX + 1.3, TY + 0.34, TZ); h.scale.setScalar(1.32); g.add(h);
  const tubo = (a, b, r1, r2, s = 1) => { const d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r2, r1, d.length(), 14), M); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.x = s; h.add(m); };
  const bola = (p, r, sx = 1, sy = 1, sz = 1) => { const m = new T.Mesh(new T.SphereGeometry(r, 18, 14), M); m.position.copy(p); m.scale.set(sx, sy, sz); h.add(m); };
  for (const s of [-1, 1]) {
    tubo(V(0, 0.92, 0.10 * s), V(0, 0.50, 0.19 * s), 0.105, 0.072); bola(V(0, 0.5, 0.19 * s), 0.073);
    tubo(V(0, 0.50, 0.19 * s), V(-0.02, 0.07, 0.25 * s), 0.074, 0.046); bola(V(0.05, 0.04, 0.265 * s), 0.07, 1.8, 0.65, 0.9);
    bola(V(0, 1.44, 0.235 * s), 0.088);
    tubo(V(0, 1.44, 0.245 * s), V(-0.05, 1.17, 0.44 * s), 0.07, 0.05); bola(V(-0.05, 1.17, 0.44 * s), 0.052);
    tubo(V(-0.05, 1.17, 0.44 * s), V(0.03, 0.99, 0.20 * s), 0.05, 0.038); bola(V(0.03, 0.985, 0.19 * s), 0.055);
  }
  const torso = new T.Mesh(new T.CylinderGeometry(0.245, 0.15, 0.50, 20), M); torso.position.set(0, 1.23, 0); torso.scale.x = 0.55; h.add(torso);
  bola(V(0, 0.95, 0), 0.165, 0.75, 0.72, 1); bola(V(0, 1.47, 0), 0.2, 0.6, 0.36, 1.12);
  tubo(V(0, 1.5, 0), V(0.01, 1.64, 0), 0.066, 0.058); bola(V(0.015, 1.74, 0), 0.108, 1.05, 1.2, 0.92); bola(V(-0.005, 1.80, 0), 0.108, 1.05, 0.85, 0.98);

  // Capa al viento
  const capa = new T.Mesh(new T.PlaneGeometry(1, 1, 26, 30), new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide,
    vertexShader: `uniform float t; varying float s,o; void main(){ float x=uv.x-.5, y=1.-uv.y; s=y; float on=sin(y*5.5-t*4.2+x*4.)*.09*y+sin(y*9.-t*6.3-x*7.)*.035*y; o=cos(y*5.5-t*4.2+x*6.)*.5+.5;
      vec3 p=vec3(-.13-.30*y+on, 1.50-y*(.98-.30*y)+sin(x*6.+t*3.)*.03*y, x*(.44+.42*y)+.80*y*y+on*.8); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float s,o; void main(){ gl_FragColor=vec4(mix(vec3(.30,.035,.045),vec3(.74,.13,.08),o*(.35+.65*s)),1.); }` }));
  capa.frustumCulled = false; h.add(capa);

  // Terraza: pretil, tanque y antena
  const caja = (x, y, z, a, b, c) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), techo); m.position.set(TX + x, TY + y, TZ + z); g.add(m); };
  caja(2.4, 0.12, 0, 0.2, 0.24, 5); caja(0, 0.12, 2.4, 5, 0.24, 0.2); caja(0, 0.12, -2.4, 5, 0.24, 0.2); caja(1.3, 0.17, 0, 1, 0.34, 1.5);
  caja(1.2, 0.5, -1.75, 0.8, 1, 0.8); caja(1.2, 1.3, -1.6, 0.035, 1.0, 0.035); caja(1.2, 1.1, -1.9, 0.035, 0.6, 0.035);

  // Cohetes: salen de las terrazas del fondo, dejan estela y estallan. Todo se calcula en la GPU.
  const NC = 40, E = 60, X = 210, n = NC * (E + X), a = new Float32Array(n * 3), o = new Float32Array(n * 4), d = new Float32Array(n * 4);
  const f = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let c = 0, i = 0; c < NC; c++) for (let p = 0; p < E + X; p++, i++) {
    const lado = c % 2 ? 1 : -1; // a ambos lados de la figura
    o.set([TX + 14 + f(c) * 22, TZ - 2 + lado * (2.5 + f(c + 40) * 22), 17.5 + f(c + 80) * 13, c], i * 4);
    const z = f(i) * 2 - 1, q = f(i + 0.5) * 6.2832, r = Math.sqrt(1 - z * z);
    d.set(p < E ? [p / E, f(i + 0.2) - 0.5, f(i + 0.7) - 0.5, 0] : [r * Math.cos(q), z, r * Math.sin(q), 0.72 + f(i + 0.3) * 0.28], i * 4);
  }
  const gc = new T.BufferGeometry(); gc.setAttribute("position", new T.BufferAttribute(a, 3)); gc.setAttribute("o", new T.BufferAttribute(o, 4)); gc.setAttribute("d", new T.BufferAttribute(d, 4));
  const coh = new T.Points(gc, new T.ShaderMaterial({ uniforms: Object.assign({ px, fi: { value: 0 } }, u), transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 o,d; uniform float t,px; varying vec4 c;
      void main(){ float per=3.4+fract(o.w*.37)*1.6, cy=fract(t/per+fract(o.w*.618)), S=.36; vec3 A=vec3(o.x,5.,o.y), B=vec3(o.x+3.*sin(o.w*2.),o.z,o.y+4.*cos(o.w*3.)), p; float sz;
        float k=mod(o.w,4.); vec3 col=k<1.?vec3(1.,.86,.30):k<2.?vec3(.93,.10,.16):k<3.?vec3(1.,.98,.92):vec3(.20,.72,1.);
        if(d.w<.5){ float s=cy/S-d.x*.42; float e=1.-pow(1.-clamp(s,0.,1.),1.7); p=mix(A,B,e); p.xz+=vec2(sin(e*9.+o.w),cos(e*8.+o.w))*.35+d.yz*d.x*1.1; float v=step(0.,s)*step(s,1.); sz=mix(.62,1.15,d.x); c=vec4(mix(vec3(1.,.93,.70),vec3(.80,.74,.74),smoothstep(0.,.22,d.x)), v*mix(1.,.0,d.x)*(1.-smoothstep(.36,.5,cy))); }
        else { float b=(cy-S)/(1.-S); float v=step(0.,b); b=max(b,0.); p=B+d.xyz*d.w*6.4*(1.-exp(-4.5*b)); p.y-=5.*b*b; sz=.6*(1.-.35*b); c=vec4(mix(vec3(1.,1.,.92),col,smoothstep(0.,.12,b)), v*pow(1.-b,.9)*(.75+.25*sin(t*22.+d.x*40.))); }
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(px*980.*sz/-m.z,1.5,34.); }`,
    fragmentShader: `uniform float fi; varying vec4 c; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(c.rgb,c.a*fi*smoothstep(.5,.12,r)); }` }));
  coh.frustumCulled = false; coh.renderOrder = 7; g.add(coh);

  return {
    toma: [V(TX - 5.4, TY + 1.05, TZ + 0.68), V(TX + 1.3, TY + 1.62, TZ)],
    ver(k) { g.visible = k > 5.4 && k < 8.6; coh.visible = k > 6.35; coh.material.uniforms.fi.value = Math.min(1, Math.max(0, (k - 6.35) * 2.2)); },
  };
};
