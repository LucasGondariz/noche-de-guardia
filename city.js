// Ciudad en 3D: cuadrícula de manzanas, sucursales conectadas al NOC, noche -> amanecer.
// Uso: const c = crearCiudad(canvas); c.set({k, dia, falla, tiempo}); c.draw()
function crearCiudad(canvas, festejo) {
  const T = THREE;
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.5, 600);
  const u = { dia: { value: 0 }, t: { value: 0 }, falla: { value: 0 }, tgt: { value: new T.Vector3(28, 0, -20) }, enc: { value: 400 }, onda: { value: -99 }, solY: { value: 0 } };
  const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(77);

  // Color del aire: compartido por cielo, niebla y suelo
  const AIRE = `
    uniform float dia;
    vec3 horizonte(vec3 d){
      float s = max(dot(normalize(vec3(d.x,0.,d.z)), normalize(vec3(1.,0.,-.1))), 0.);
      vec3 noche = mix(vec3(.045,.085,.155), vec3(.085,.125,.20), s);
      vec3 alba = mix(vec3(.42,.50,.66), vec3(.98,.58,.40), pow(s,2.));
      vec3 dd = mix(vec3(.72,.83,.92), vec3(.98,.84,.72), pow(s,3.));
      return dia < .5 ? mix(noche, alba, smoothstep(0.,.5,dia)) : mix(alba, dd, smoothstep(.5,1.,dia));
    }`;
  const NIEBLA = `
    vec3 niebla(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float f = 1. - exp(-pow(length(v)/140., 2.)); return mix(c, horizonte(v), f); }`;

  // Cielo
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: Object.assign({ inv: { value: new T.Matrix4() }, cw: { value: new T.Matrix4() } }, u), depthTest: false, depthWrite: false,
    vertexShader: `uniform mat4 inv, cw; varying vec3 d; void main(){ vec4 v = inv*vec4(position.xy,1.,1.); d = (cw*vec4(v.xyz/v.w,0.)).xyz; gl_Position = vec4(position.xy,1.,1.); }`,
    fragmentShader: AIRE + `
      varying vec3 d; uniform float t, solY;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      void main(){
        vec3 n = normalize(d); float y = max(n.y,0.);
        vec3 alto = dia < .5 ? mix(vec3(.012,.026,.062), vec3(.13,.22,.42), dia*2.) : mix(vec3(.13,.22,.42), vec3(.36,.60,.83), dia*2.-1.);
        vec3 c = mix(horizonte(n), alto, pow(smoothstep(0.,.62,y), .62));
        vec2 g = vec2(atan(n.z,n.x)*70., n.y*110.); vec2 id = floor(g);
        float s = step(.965, h(id)) * smoothstep(.32,.0,length(fract(g)-.5));
        c += s * (.35+.65*h(id+3.)) * (.8+.2*sin(t*1.6+h(id)*40.)) * (1.-smoothstep(0.,.35,dia)) * smoothstep(.04,.3,y);
        float sol = max(dot(n, normalize(vec3(1.,.02+.10*dia+solY,-.1))),0.);
        c += vec3(1.,.55,.28)*pow(sol,30.)*mix(.42,.10,smoothstep(.6,1.,dia))*smoothstep(.1,.6,dia) + vec3(.7,.6,.5)*smoothstep(.9990,.9994,sol)*smoothstep(.45,.7,dia);
        gl_FragColor = vec4(c,1.);
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // Suelo: calles, avenida y río
  const suelo = new T.Mesh(new T.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: u, vertexShader: `varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: AIRE + NIEBLA + `
      varying vec3 w; uniform float t;
      void main(){
        vec2 q = abs(mod(w.xz+4.,8.)-4.);               // distancia al centro de la manzana
        float calle = smoothstep(3.0,3.15,max(q.x,q.y));
        float av = 1.-smoothstep(4.2,4.5,abs(w.x)); calle = max(calle,av);
        vec3 noche = mix(vec3(.030,.048,.080), vec3(.33,.20,.09)*.62, calle);
        vec3 dd = mix(vec3(.62,.63,.60), vec3(.42,.44,.48), calle);
        float l = min(abs(abs(w.x)-1.5), 9.); noche += vec3(.5,.3,.12)*av*exp(-l*l*3.)*.6;
        vec3 c = mix(noche, dd, smoothstep(.1,.95,dia));
        float rio = smoothstep(74.,74.6,w.x);
        vec3 v = normalize(w-cameraPosition);
        float ola = sin(w.x*1.3+t*.7)*sin(w.z*.9-t*.5)*.5+.5;
        vec3 agua = horizonte(vec3(v.x,0.,v.z))*(.62+.22*ola) + vec3(1.,.6,.3)*pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(1.,0.,-.1))),0.),160.)*dia*.5*ola;
        c = mix(c, agua, rio);
        gl_FragColor = vec4(niebla(c,w),1.);
      }` }));
  scene.add(suelo);

  // Edificios
  const NOC = new T.Vector3(-20, 0, 12), TG = u.tgt.value;
  const suc = [[28, -20], [52, 4], [44, 28], [20, 36], [-12, 44], [-44, 36], [-52, 4], [-36, -28], [-12, -44], [12, -36], [52, -36], [12, 12]];
  const B = [];
  const altura = (x, z) => { const c = Math.exp(-(x * x + z * z) / 1500); return 0.9 + rnd() * 1.6 + c * (rnd() * rnd() * 7 + rnd() * 1.6); };
  for (let i = -16; i <= 9; i++) for (let j = -15; j <= 15; j++) {
    if (i === 0) continue;
    const X = i * 8, Z = j * 8, s = suc.findIndex((q) => Math.abs(q[0] - X) < 5 && Math.abs(q[1] - Z) < 5 && Math.round(q[0] / 8) === i && Math.round(q[1] / 8) === j);
    const esNoc = Math.round(NOC.x / 8) === i && Math.round(NOC.z / 8) === j;
    if (s >= 0) { suc[s] = [X, Z]; B.push([X, Z, 3.6, 3.6, s ? 2.6 + rnd() * 1.4 : 3.4, s ? 1 : 2]); continue; }
    if (esNoc) { NOC.set(X, 0, Z); B.push([X, Z, 3.4, 3.4, 9.5, 3]); continue; }
    if (festejo && i === 5 && j === 1) { B.push([X, Z, 5.8, 5.8, 12.5, 0]); continue; } // terraza del festejo
    if (rnd() < 0.05) continue; // plaza
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const wx = 2.1 + rnd() * 0.7, wz = 2.1 + rnd() * 0.7;
      B.push([X + a * 1.45, Z + b * 1.45, wx, wz, altura(X, Z), 0]);
    }
  }
  TG.set(suc[0][0], 0, suc[0][1]);
  const geo = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const inf = new Float32Array(B.length * 2);
  const mat = new T.ShaderMaterial({
    uniforms: u, extensions: { derivatives: true },
    vertexShader: `attribute vec2 inf; varying vec3 w,n; varying vec2 f; void main(){ f=inf; n=normal; vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: AIRE + NIEBLA + `
      varying vec3 w,n; varying vec2 f; uniform float falla,t,enc,onda;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        float D = smoothstep(.1,.95,dia);
        vec3 sol = normalize(vec3(1.,.55,-.35));
        float seed = floor(f.x+.5); float R0 = distance(w.xz, vec2(-20.,16.));
        vec3 pared = mix(vec3(.80,.78,.74), vec3(.90,.84,.76), h(vec2(seed,2.)));
        pared = mix(pared, vec3(.66,.70,.76), step(.72,h(vec2(seed,5.))));
        vec3 dd = pared*(.50+.62*max(dot(n,sol),0.)*vec3(1.,.90,.78)+.14*n.y);
        vec3 nn = vec3(.040,.066,.112)*(1.+.35*n.y+.25*n.x) + vec3(.34,.19,.07)*exp(-w.y*1.7)*(1.-n.y);
        float luz = 0.; vec3 col = vec3(1.,.74,.40);
        if(n.y < .5){
          vec2 q = vec2(abs(n.x)>.5 ? w.z : w.x, w.y)/vec2(.40,.46);
          vec2 id = floor(q), c = fract(q);
          float ven = step(.22,c.x)*step(c.x,.78)*step(.25,c.y)*step(c.y,.78);
          float r = h(id+seed*17.+floor(n.xz*3.+.5)*3.);
          float tipo = f.y;
          float p = tipo>2.5 ? .82 : tipo>.5 ? .92 : .27;
          float on = step(r,p);
          vec2 fw = fwidth(q); float lej = smoothstep(.35,1.1,max(fw.x,fw.y));
          luz = mix(ven*on, .42*p, lej); luz *= smoothstep(0.,7.,enc-R0-r*9.); luz += ven*exp(-pow((R0-onda)/6.,2.))*(1.-lej*.6);
          col = mix(vec3(1.,.66,.30), vec3(1.,.86,.62), h(id.yx+seed));
          if(tipo>.5) col = vec3(.74,.90,1.);
          if(tipo>1.5 && tipo<2.5){
            col = falla>.5 ? (falla>1.5 ? vec3(1.,.62,.12) : vec3(1.,.16,.10)) : col;
            if(falla>.5 && falla<1.5) luz *= .55+.45*step(.0,sin(t*5.));
          }
          vec3 vid = mix(vec3(.30,.42,.54), horizonte(vec3(n.x,0.,n.z)), .35);
          dd = mix(dd, vid, mix(ven, .31, lej)*.75);
        } else { dd *= .96; if(f.y>1.5 && f.y<2.5 && falla>.5) nn += (falla>1.5?vec3(1.,.6,.1):vec3(1.,.12,.08))*.55; else if(f.y>.5) nn += vec3(.24,.34,.42); }
        nn = mix(nn, col, min(luz,1.)*.95); nn += vec3(.30,.46,.60)*exp(-pow((R0-onda)/4.,2.))*.5;
        gl_FragColor = vec4(niebla(mix(nn,dd,D),w),1.);
      }` });
  const im = new T.InstancedMesh(geo, mat, B.length), M = new T.Matrix4();
  B.forEach((b, i) => { M.makeScale(b[2], b[4], b[3]); M.setPosition(b[0], 0, b[1]); im.setMatrixAt(i, M); inf[i * 2] = Math.floor(rnd() * 60); inf[i * 2 + 1] = b[5]; });
  geo.setAttribute("inf", new T.InstancedBufferAttribute(inf, 2)); im.frustumCulled = false; scene.add(im);

  // Obelisco, en la avenida
  const ob = new T.ShaderMaterial({
    uniforms: u, vertexShader: `varying vec3 w,n; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: AIRE + NIEBLA + `varying vec3 w,n; void main(){ float D=smoothstep(.1,.95,dia); vec3 nn=vec3(.80,.72,.60)*(.35+.65*exp(-w.y*.13))*(.75+.25*n.x); vec3 dd=vec3(.95,.93,.90)*(.55+.5*max(dot(n,normalize(vec3(1.,.55,-.35))),0.)); gl_FragColor=vec4(niebla(mix(nn,dd,D),w),1.); }` });
  const o1 = new T.Mesh(new T.CylinderGeometry(0.62, 0.95, 11, 4).toNonIndexed(), ob), o2 = new T.Mesh(new T.ConeGeometry(0.62, 1.1, 4).toNonIndexed(), ob);
  [o1, o2].forEach((m) => { m.geometry.computeVertexNormals(); m.rotation.y = Math.PI / 4; scene.add(m); }); o1.position.y = 5.5; o2.position.y = 11.55;

  // Autos
  const nA = 2600, pA = new Float32Array(nA * 3), iA = new Float32Array(nA * 3);
  for (let i = 0; i < nA; i++) { const eje = i % 2, av = i % 9 === 0 && !eje; iA.set([eje, av ? (rnd() - 0.5) * 6 : (Math.floor(rnd() * 24) - 15) * 8 + 4 + (rnd() < 0.5 ? -0.32 : 0.32), rnd()], i * 3); }
  const gA = new T.BufferGeometry(); gA.setAttribute("position", new T.BufferAttribute(pA, 3)); gA.setAttribute("a", new T.BufferAttribute(iA, 3));
  const px = { value: 1 };
  const autos = new T.Points(gA, new T.ShaderMaterial({
    uniforms: Object.assign({ px }, u), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 a; uniform float t,px,dia; varying vec4 c; void main(){ float s = fract(a.y*7.3)>.5?1.:-1.; float l = mod(a.z*240.+t*(2.2+a.z*2.6),240.)-120.; vec3 p = a.x<.5 ? vec3(a.y,.12,l*s) : vec3(l*s,.12,a.y); if(p.x>72.) p.y=-9.; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(px*150./-v.z,1.6,13.); float f=exp(-pow(length(v.xyz)/95.,2.)); c=vec4(fract(a.z*13.)>.5?vec3(1.,.88,.66):vec3(1.,.22,.12), f*(1.-dia*.95)); }`,
    fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c.rgb, c.a*smoothstep(.5,.12,d)); }` }));
  autos.frustumCulled = false; scene.add(autos);

  // Enlaces NOC -> sucursales, con pulsos de datos
  const enl = suc.map((s, i) => {
    const a = new T.Vector3(NOC.x, 9.6, NOC.z), b = new T.Vector3(s[0], i ? 3.4 : 3.5, s[1]), m = a.clone().lerp(b, 0.5); m.y = 9 + a.distanceTo(b) * 0.24;
    const mt = new T.ShaderMaterial({
      uniforms: Object.assign({ es: { value: i ? 0 : 1 }, ph: { value: i * 0.37 } }, u), transparent: true, depthWrite: false,
      vertexShader: `varying float x; varying vec3 w; void main(){ x=uv.x; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float t,ph,es,falla,dia; varying float x; varying vec3 w; void main(){
        float q=fract(x*1.-t*.22-ph); float p=smoothstep(.90,1.,q);
        vec3 c=mix(vec3(.46,.70,.92),vec3(.95,1.,1.),p); float a=.34+.66*p;
        c=mix(c,vec3(.05,.27,.48),smoothstep(.6,1.,dia));
        if(es>.5&&falla>.5){ if(falla<1.5){ c=vec3(1.,.20,.13); a=step(.5,fract(x*26.))*(.55+.45*sin(t*5.)); } else { c=vec3(1.,.64,.15); a=step(.35,fract(x*26.-t*2.)); } }
        gl_FragColor=vec4(c,a*exp(-pow(distance(w,cameraPosition)/120.,2.))); }` });
    const me = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 60, i ? 0.07 : 0.11, 6), mt); me.renderOrder = 5; scene.add(me); return me;
  });

  // Haz sobre la sucursal con la falla
  const haz = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 34, 28, 1, true).translate(0, 17, 0), new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 q; varying float b; void main(){ q=uv; vec4 v=modelViewMatrix*vec4(position,1.); b=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz))); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform float falla,t; varying vec2 q; varying float b; void main(){ float a=pow(1.-q.y,2.)*b*b*(falla<1.5?.62+.2*sin(t*5.):.42); gl_FragColor=vec4(falla<1.5?vec3(1.,.16,.10):vec3(1.,.55,.10), falla>.5?a:0.); }` }));
  haz.position.set(TG.x, 3.4, TG.z); haz.renderOrder = 6; scene.add(haz);

  // Cámara: una toma por momento de la historia
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const K = [
    [V(-50, 23, 44), V(0, 3, -2)],
    [V(TG.x - 22, 24, TG.z + 30), V(TG.x, 5, TG.z)],
    [V(TG.x - 11, 12.5, TG.z + 15), V(TG.x, 4, TG.z)],
    [V(NOC.x - 17, 17, NOC.z + 19), V(NOC.x + 1, 7, NOC.z)],
    [V(TG.x + 15, 13, TG.z + 13), V(TG.x, 4, TG.z)],
    [V(-34, 36, 56), V(2, 0, -2)],
    [V(-46, 15, 9), V(40, 7, -3)],
    [V(-46, 15, 9), V(40, 7, -3)],
    [V(-50, 24, 40), V(6, 4, -6)],
  ];
  const fiesta = festejo && festejo(T, scene, u, px, AIRE + NIEBLA);
  if (fiesta) K.splice(7, 1, fiesta.toma(false, 1.7), fiesta.toma(false, 1.7));
  const cp = new T.Vector3(), ct = new T.Vector3(); let W = 0, H = 0, mov = false;
  const api = {
    low() { r.setPixelRatio(1); r.setSize(W, H, false); px.value = H / 900; },
    tomas: K.length,
    size(w, h) {
      W = w; H = h; mov = w < 900; if (fiesta) K[7] = K[8] = fiesta.toma(mov, w / h); const dpr = Math.min(devicePixelRatio || 1, mov ? 1.6 : 1.75);
      r.setPixelRatio(dpr); r.setSize(w, h, false); px.value = dpr * (h / 900);
      cam.aspect = w / h; cam.fov = mov ? 58 : 42;
      // el sujeto queda a la derecha (compu) o arriba (celular), libre del texto
      mov ? cam.setViewOffset(w, h, 0, h * 0.17, w, h) : cam.setViewOffset(w, h, -w * 0.17, 0, w, h);
      cam.updateProjectionMatrix();
    },
    draw(k, dia, falla, t, mx, my, enc, onda) {
      u.enc.value = enc; u.onda.value = onda;
      const i = Math.max(0, Math.min(K.length - 2, Math.floor(k))); let f = Math.max(0, Math.min(1, k - i)); f = f * f * (3 - 2 * f);
      cp.lerpVectors(K[i][0], K[i + 1][0], f); ct.lerpVectors(K[i][1], K[i + 1][1], f);
      cp.y += Math.sin(f * Math.PI) * Math.min(14, K[i][0].distanceTo(K[i + 1][0]) * 0.16);
      const q = fiesta ? 1 - 0.85 * Math.max(0, 1 - Math.abs(k - 7)) : 1; // menos deriva en la toma cercana
      cp.x += (mx * 1.6 + Math.sin(t * 0.11) * 0.7) * q; cp.y += my * 0.9 * q;
      if (fiesta) { fiesta.ver(k); enl.forEach((m) => (m.visible = k < 6.6 || k > 7.9)); u.solY.value = fiesta.sol * Math.max(0, 1 - Math.abs(k - 7)); }
      cam.position.copy(cp); cam.lookAt(ct); cam.updateMatrixWorld();
      sky.material.uniforms.inv.value.copy(cam.projectionMatrixInverse); sky.material.uniforms.cw.value.copy(cam.matrixWorld);
      u.dia.value = dia; u.falla.value = falla; u.t.value = t; r.render(scene, cam);
    },
  };
  return api;
}
