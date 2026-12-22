// FESTEJO (broma temporal): el equipo en una terraza, de espaldas al que mira, y cohetes.
// Se activa solo si existe la sección #fiesta en index.html.
window.crearFestejo = function (T, scene, u, px, LUZ) {
  const V = (x, y, z) => new T.Vector3(x, y, z), TX = 40, TZ = 8, TY = 12.5;
  const g = new T.Group(); g.visible = false; scene.add(g);

  // Material a contraluz: casi negro, con borde encendido por el sol
  const sil = (borde) => new T.ShaderMaterial({ uniforms: Object.assign({ b: { value: borde } }, u), side: T.DoubleSide,
    vertexShader: `attribute vec3 tono; varying vec3 w,n,c; void main(){ c=tono; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform float b; varying vec3 w,n,c; void main(){ vec3 v=normalize(w-cameraPosition); float r=pow(1.-abs(dot(normalize(n),v)),3.); gl_FragColor=vec4(c*(.8+.4*abs(n.y))+vec3(1.,.62,.32)*r*b,1.); }` });
  // Junta muchas piezas en una sola malla
  const juntar = (piezas, mat) => {
    const P = [], N = [], C = [];
    piezas.forEach(([geo, m, c]) => { const q = geo.toNonIndexed(); q.applyMatrix4(m); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...c); });
    const s = new T.BufferGeometry();
    [["position", P], ["normal", N], ["tono", C]].forEach(([k, v]) => s.setAttribute(k, new T.BufferAttribute(new Float32Array(v), 3)));
    const me = new T.Mesh(s, mat); me.frustumCulled = false; g.add(me);
  };

  // Equipo: todos miran al este (+x), de espaldas a la cámara; el ancho del cuerpo va en z
  const gente = [];
  const persona = ({ x, z, alto = 1, ancho = 1, izq = "abajo", der = "abajo", pelo = "corto", tono = 0 }) => {
    const R = [[0.028, 0.042, 0.075], [0.055, 0.040, 0.060], [0.030, 0.060, 0.075], [0.065, 0.050, 0.045]], ropa = R[tono], piel = [0.05, 0.035, 0.035];
    const base = new T.Matrix4().compose(V(TX + 1.3 + x, TY, TZ + z), new T.Quaternion(), V(1.32 * alto, 1.32 * alto, 1.32 * alto * ancho));
    const add = (geo, p, q, e, c) => gente.push([geo, base.clone().multiply(new T.Matrix4().compose(p, q || new T.Quaternion(), e || V(1, 1, 1))), c || ropa]);
    const tubo = (a, b, r1, r2, c) => { const d = b.clone().sub(a), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); add(new T.CylinderGeometry(r2, r1, d.length(), 12), a.clone().addScaledVector(d, 0.5), q, null, c); };
    const bola = (p, r, sx = 1, sy = 1, sz = 1, c) => add(new T.SphereGeometry(r, 14, 10), p, null, V(sx, sy, sz), c);
    for (const s of [-1, 1]) {
      const abre = izq === "cintura" && der === "cintura" ? 1 : 0.62;
      tubo(V(0, 0.92, 0.10 * s), V(0, 0.50, 0.17 * abre * s + 0.02 * s), 0.108, 0.076); bola(V(0, 0.5, 0.17 * abre * s + 0.02 * s), 0.077);
      tubo(V(0, 0.50, 0.17 * abre * s + 0.02 * s), V(-0.02, 0.07, 0.25 * abre * s), 0.078, 0.056); bola(V(0.05, 0.04, 0.26 * abre * s), 0.07, 1.8, 0.65, 0.9);
      const h = V(0, 1.44, 0.24 * s); bola(h, 0.09);
      const [codo, mano] = {
        abajo: [V(-0.03, 1.17, 0.315 * s), V(0.03, 0.92, 0.30 * s)],
        cintura: [V(-0.05, 1.17, 0.44 * s), V(0.03, 0.99, 0.20 * s)],
        cruzado: [V(0.02, 1.18, 0.33 * s), V(0.20, 1.25, 0.02 * s)],
        bolsillo: [V(-0.07, 1.17, 0.36 * s), V(0.05, 0.94, 0.20 * s)],
        hombro: [V(-0.04, 1.40, 0.46 * s), V(-0.07, 1.49, 0.66 * s)],
        arriba: [V(0.02, 1.66, 0.36 * s), V(0.03, 1.93, 0.29 * s)],
      }[s < 0 ? izq : der];
      tubo(h, codo, 0.073, 0.054); bola(codo, 0.056); tubo(codo, mano, 0.054, 0.04); bola(mano, 0.055, 1, 1, 1, piel);
    }
    add(new T.CylinderGeometry(0.245, 0.17, 0.52, 18), V(0, 1.22, 0), null, V(0.55, 1, 1));
    bola(V(0, 0.95, 0), 0.172, 0.75, 0.72, 1); bola(V(0, 1.47, 0), 0.2, 0.6, 0.36, 1.12);
    tubo(V(0, 1.5, 0), V(0.01, 1.64, 0), 0.066, 0.058, piel); bola(V(0.015, 1.74, 0), 0.108, 1.05, 1.2, 0.92, piel);
    for (const s of [-1, 1]) bola(V(0.01, 1.735, 0.1 * s), 0.024, 0.8, 1.3, 0.7, piel);
    const cab = [0.022, 0.018, 0.022];
    if (pelo !== "pelado") bola(V(-0.008, 1.79, 0), 0.113, 1.05, 0.95, 0.99, cab);
    if (pelo === "largo") { bola(V(-0.05, 1.67, 0), 0.115, 0.7, 1.5, 1.02, cab); bola(V(-0.06, 1.54, 0), 0.105, 0.55, 1.1, 1.05, cab); }
    if (pelo === "rodete") bola(V(-0.05, 1.92, 0), 0.058, 1, 1, 1, cab);
    if (pelo === "cola") { bola(V(-0.12, 1.76, 0), 0.045, 1, 1, 1, cab); tubo(V(-0.13, 1.76, 0), V(-0.13, 1.50, 0.02), 0.045, 0.02, cab); }
    if (pelo === "rulos") for (let i = 0; i < 9; i++) bola(V(-0.02 + 0.06 * Math.cos(i * 2.4), 1.80 + 0.055 * Math.sin(i * 1.7), 0.095 * Math.cos(i * 0.7 + 0.2)), 0.062, 1, 1, 1, cab);
  };
  // Lucas, al centro
  persona({ x: -0.3, z: 0, alto: 1.03, izq: "cintura", der: "cintura" });
  // Los otros diez
  [
    { x: 0.25, z: -0.62, alto: 0.94, pelo: "largo", tono: 1, der: "abajo", izq: "bolsillo" },
    { x: 0.25, z: 0.64, alto: 1.02, ancho: 1.1, tono: 2, izq: "cruzado", der: "cruzado", pelo: "pelado" },
    { x: -0.12, z: -1.08, alto: 1.0, ancho: 1.06, tono: 3, izq: "cruzado", der: "cruzado" },
    { x: -0.12, z: 1.12, alto: 0.92, tono: 1, pelo: "cola", izq: "abajo", der: "cintura" },
    { x: 0.3, z: -1.50, alto: 1.06, tono: 0, izq: "arriba", der: "abajo" },
    { x: 0.3, z: 1.58, alto: 1.05, tono: 0, izq: "abajo", der: "arriba", pelo: "rulos" },
    { x: -0.1, z: -1.92, alto: 0.9, tono: 2, pelo: "rodete", izq: "cintura", der: "abajo" },
    { x: -0.1, z: 2.02, alto: 0.98, ancho: 1.12, tono: 3, izq: "bolsillo", der: "bolsillo" },
    { x: 0.25, z: -2.36, alto: 1.0, tono: 1, pelo: "rulos", izq: "abajo", der: "hombro" },
    { x: 0.25, z: 2.44, alto: 0.93, tono: 2, pelo: "largo", izq: "hombro", der: "abajo" },
  ].forEach(persona);
  juntar(gente, sil(0.75));

  // Terraza: pretil
  const pretil = [], caja = (x, y, z, a, b, c) => pretil.push([new T.BoxGeometry(a, b, c), new T.Matrix4().makeTranslation(TX + x, TY + y, TZ + z), [0.10, 0.12, 0.17]]);
  caja(2.8, 0.12, 0, 0.2, 0.24, 5.8); caja(0, 0.12, 2.8, 5.8, 0.24, 0.2); caja(0, 0.12, -2.8, 5.8, 0.24, 0.2);
  juntar(pretil, sil(0.12));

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
    // más lejos en celular, para que entre todo el equipo; el sol queda detrás de la cabeza del centro
    toma(movil, asp) { const d = movil ? Math.max(7.7, 5.5 / asp) : Math.max(7.7, 14 / asp); this.sol = 1.32 / d - 0.084; return [V(TX + 1 - d, TY + 1.05, TZ + d * 0.1), V(TX + 1, TY + (movil ? 1.5 : 1.45), TZ)]; },
    ver(k) { g.visible = k > 5.4 && k < 8.6; coh.visible = k > 6.35; coh.material.uniforms.fi.value = Math.min(1, Math.max(0, (k - 6.35) * 2.2)); },
  };
};
