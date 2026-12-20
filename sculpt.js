"use strict";
// 関節座標で形と材質を作る。マテリアルの番号は bake で頂点に引き継ぐ。
const Sculpt = (() => {
  const sides = [-1, 1],
    cache = new Map();
  const hides = 1,
    bronze = 2,
    pelt = 3,
    crag = 4,
    scale = 5,
    barkType = 6,
    gel = 7,
    clothType = 8;
  function finish(c, t = 0) {
    let k = c + ":" + t;
    if (cache.has(k)) return cache.get(k);
    let m = mat(c, null, {
      side: T.DoubleSide,
      roughness: t === bronze ? 0.36 : t === gel ? 0.22 : 0.76,
      metalness: t === bronze ? 0.48 : 0.02,
    });
    m.userData.layer = t;
    cache.set(k, m);
    return m;
  }
  const soft = new T.SphereGeometry(1, 10, 7),
    stoneChip = new T.IcosahedronGeometry(1, 0),
    seedPod = new T.OctahedronGeometry();
  function peb(p, m, ...a) {
    return part(p, soft, m, ...a);
  }
  function stonelet(p, m, ...a) {
    return part(p, stoneChip, m, ...a);
  }
  function drop(p, m, ...a) {
    return part(p, seedPod, m, ...a);
  }
  function grid(p, m, n, k, fn) {
    const pts = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= k; i++)
      for (let j = 0; j <= n; j++) {
        pts.push(...fn(j / n, i / k, j, i));
        uv.push(j / n, i / k);
        let h = i * (n + 1) + j;
        if (i && j) idx.push(h - n - 2, h - n - 1, h, h - n - 2, h, h - 1);
      }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(p, g, m);
  }
  // 断面の長径と短径を別々に制御し、曲がりに合わせて断面を平行移動する。
  function sweep(p, m, path, n = 7) {
    let points = path.map(([x, y, z]) => V(x, y, z)),
      side = [],
      up = [];
    for (let i = 0; i < points.length; i++) {
      let d = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize();
      let a = i
        ? side[i - 1].clone()
        : Math.abs(d.x) < 0.91
          ? V(1, 0, 0)
          : V(0, 0, 1);
      a.addScaledVector(d, -a.dot(d)).normalize();
      side.push(a);
      up.push(d.clone().cross(a));
    }
    return grid(p, m, n, path.length - 1, (u, v, j, i) => {
      let r = path[i][3],
        s = path[i][4] ?? r;
      return points[i]
        .clone()
        .addScaledVector(side[i], cos(TAU * u) * r)
        .addScaledVector(up[i], sin(TAU * u) * s)
        .toArray();
    });
  }
  function tuft(p, m, a, b, r, curve = 0, flat = 0.46, n = 5) {
    const row = (t, s) => [
      ...a.map(
        (x, i) => lerp(x, b[i], t) + (i === 1 ? sin(PI * t) * curve : 0),
      ),
      r * s,
      r * s * flat,
    ];
    return sweep(
      p,
      m,
      [row(0, 0.55), row(0.32, 1), row(0.68, 0.58), row(1, 0.01)],
      n,
    );
  }
  function halo(p, m, x, y, z, r, w, n = 24) {
    return mesh(p, new T.TorusGeometry(r, w, 5, n), m, x, y, z);
  }
  function layer(m) {
    return (
      m.userData.layer ??
      (m === gold || m === metal || m === steel || m.metalness > 0.24
        ? bronze
        : m === rawhide || m === leather
          ? hides
          : m.roughness < 0.25
            ? gel
            : 0)
    );
  }
  function shader(s, fade = true) {
    if (fade === true) seeThrough(s);
    if (fade === true)
      s.fragmentShader = s.fragmentShader.replace(
        "if(fract(52.98",
        "if(sight>.25 && fract(52.98",
      );
    s.uniforms.leatherTexture = { value: tex.hide };
    s.uniforms.rockTexture = { value: tex.rock };
    s.vertexShader =
      "attribute float surfaceID; varying float surface; varying vec3 jointXYZ;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n surface=surfaceID; jointXYZ=position;",
      );
    s.fragmentShader =
      "uniform sampler2D leatherTexture,rockTexture; varying float surface; varying vec3 jointXYZ;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
   vec3 jp=jointXYZ;
   vec2 tc=vec2(jp.x+jp.z*.61,jp.y-jp.z*.38);
   vec3 fibers=texture2D(leatherTexture,tc*1.68).rgb;
   float dust=texture2D(rockTexture,tc*.88).r;
   float detail=clamp(.78+fibers.r*1.32+dust*.36,.68,1.46);
   float id=floor(surface+.5);
   float plates=0.;
   bool alloy=(id==2.||id>=11.);
   // 反復する波形をずらした唐草の彫金。画素より細い線は距離に応じて弱める。
   vec2 leafUV=tc*vec2(23.,14.);
   float distLine=abs(cos(leafUV.x*3.14159)+.69*cos(leafUV.y*6.28318+sin(leafUV.x*3.14159)));
   float shapeCut=(1.-smoothstep(.02,.18,distLine))*(1.-smoothstep(.055,.35,fwidth(distLine)));
   float cut10=id==13.?shapeCut:id==12.?.21*shapeCut:0.;
   if(id==10.){
     float grain=jp.y*197.+jp.x*74.+sin(jp.z*10.+jp.y*24.)*.55+1.3*dust;
     detail=.85+.14*sin(grain)+.072*sin(3.*grain)+.15*fibers.r;
   }else if(id>=11.){
     detail=.70+.36*dust+fibers.r*.29+.048*sin(tc.y*410.+3.1*dust)-cut10*.41;
   }else if(id==2.){
     detail=.89+.055*sin(tc.x*420.+dust*8.)+.24*dust+.18*fibers.r;
   }else if(id==3.||id==6.) {
     vec2 cv=id==3.?vec2(jp.x+.6*jp.z,jp.y-.51*jp.z):tc;
     float hair=texture2D(rockTexture,vec2(cv.x*8.+.43*sin(cv.y*11.+cv.x*7.),cv.y*1.25)).g;
     detail=.69+hair*2.32+fibers.r*.57;
   } else if(id==4.) {detail=.52+2.7*dust+fibers.r;}
   else if(id==5.){
     vec2 uv=tc*vec2(11.,16.);
     uv.x+=mod(floor(uv.y),2.)*.5;
     vec2 cell=fract(uv)-.5;
     plates=pow(1.-smoothstep(.025,.18,abs(cell.y+.27-.9*cell.x*cell.x)),2.);
     detail=.88+cell.y*.36+fibers.r-plates*.38;
   }
   else if(id==9.){
     vec2 eye=vec2(abs(jp.x)-.042,jp.y-.024);
     float warmth=exp(-dot(eye+vec2(-.012,.038),eye+vec2(-.012,.038))*950.);
     float socket=exp(-dot(eye,eye)*1470.);
     float front=smoothstep(.056,.104,jp.z);
     diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.76,.73),warmth*front);
     float sideFace=smoothstep(.059,.102,abs(jp.x));
     float cheekbone=exp(-dot(eye-vec2(.022,-.032),eye-vec2(.022,-.032))*1700.);
     detail=.96+front*(-.58*socket-.17*sideFace+.12*cheekbone)+.108*(dust-.2)+.09*(fibers.r-.2);
   }
   else if(id==0.)detail=mix(1.,detail,.24);
   else if(id==8.)detail=.88+.13*sin(tc.x*520.)*sin(tc.y*465.)+fibers.r;
   diffuseColor.rgb*=clamp(detail,.36,1.48);
   `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
   roughnessFactor=alloy?clamp((id==11.?.20:id==12.?.29:.24)+.48*dust+.24*cut10,.18,.57):id==7.?.18:id==5.?.45+plates*.32:id==1.?.62:.79;
   `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
   metalnessFactor=alloy?(id==11.?.78:id==13.?.57:.52):.015;
   `,
        )
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
   vec3 du10=dFdx(-vViewPosition), dv10=dFdy(-vViewPosition);
   vec3 tu10=cross(dv10,normal),tv10=cross(normal,du10);
   float det10=dot(du10,tu10);
   vec3 emboss10=dFdx(cut10)*tu10+dFdy(cut10)*tv10;
   normal=normalize(normal+(.0013*sign(det10)/max(abs(det10),1e-8))*emboss10);
   `)
        .replace(
          "#include <opaque_fragment>",
          `
   float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
   outgoingLight+=edge*(id==7.?.31:id==2.?.22:id==3.?.145:.056)*vec3(.67,.81,1.);
   vec3 key=normalize(vec3(.56,.71,.52));
   float fill=max(0.,dot(normal,key));
   vec3 halfV=normalize(key+normalize(vViewPosition));
   float sp=pow(max(0.,dot(normal,halfV)),id==2.?35.:12.);
   outgoingLight*=.79+.29*fill;
   outgoingLight+=diffuseColor.rgb*fill*vec3(.48,.39,.32)+vec3(1.,.91,.75)*sp*(id==2.?.45:id==7.?.37:.029);
   if(id==9.)outgoingLight+=diffuseColor.rgb*vec3(.10,.041,.031);
   if(alloy){
      // 冷たい天光と暖かい地面の反射を分け、稜線に細いハイライトを入れる。
      vec3 mir=reflect(-normalize(vViewPosition),normal);
      float width10=.05+.32*roughnessFactor;
      float upper=smoothstep(.1,.72,mir.y);
      float strip=1.-smoothstep(.021,width10,abs(mir.y-.26*mir.x-.21));
      float strip2=1.-smoothstep(.012,.7*width10,abs(mir.x-.27*mir.y+.67));
      vec3 sky10=mix(vec3(.24,.137,.089),vec3(.42,.65,.96),upper);
      sky10+=vec3(1.12,1.,.78)*strip+vec3(.64,.86,1.16)*strip2;
      vec3 metalTint=mix(diffuseColor.rgb,vec3(1.),.097+edge*.31);
      outgoingLight*=id==11.?.84:.67;
      outgoingLight+=metalTint*sky10*(id==11.?1.12:.84)*(1.-.53*cut10);
      outgoingLight+=edge*vec3(.23,.31,.43);
      outgoingLight+=.16*cut10*vec3(.58,.41,.23);
   }
   #include <opaque_fragment>`,
        );
  }
  // 顔の輪郭と頬、眼窩。口元と目尻の位置は種族ごとに変える。
  function face(head, skin, role, look) {
    const v153=look.custom, eye153=v153?.[5]||0, brow153=v153?.[4]||0;
    const eyeScale=[1,.76,1.32,.92,1,.57][eye153],noseScale=[1,.76,1.04,1.32,.66][v153?.[13]||0];
    let gob = !!look.goblin,
      elder = role === "elder",
      lady =
        look.lady || look.helm === "hat" || role === "shop" || role === "job",
      monster = role === "foe";
    const hair = finish(
        elder
          ? 0xc5b598
          : look.helm === "none" || look.helm === "hat"
            ? 0xdacbf3
            : role === "shop"
              ? 0x963c1e
              : role === "job"
                ? 0xd8aa64
                : 0x39251c,
        pelt,
      ),
      shade = finish(
        elder
          ? 0x907d61
          : look.helm === "none" || look.helm === "hat"
            ? 0x8976a6
            : 0x26181a,
        pelt,
      ),
      lip = finish(v153?.[14]?[0,0xb96063,0x952031,0xcf8164,0x682944][v153[14]]:gob ? 0x37412d : lady ? 0x893e48 : 0x793d32),
      iris = finish(v153?Looks153.options[3][v153[3]]:gob?0xb38316:lady ? 0x2c6071 : 0x523621, gel),
      white = finish(0xe2d6bc),
      ink = finish(0x160f13),
      tooth = finish(0xf2dfb9);
    const rows = [
      [-0.113, 0.014, 0.016, 0.077],
      [-0.104, 0.046, 0.044, 0.067],
      [-0.08, lady ? 0.059 : 0.076, 0.073, 0.044],
      [-0.048, 0.087, 0.094, 0.027],
      [-0.021, 0.095, 0.107, 0.015],
      [0.003, 0.104, 0.112, 0.009],
      [0.023, 0.105, 0.114, 0.006],
      [0.049, 0.104, 0.118, 0.006],
      [0.076, 0.104, 0.116, 0.001],
      [0.111, 0.102, 0.108, -0.005],
      [0.147, 0.081, 0.084, -0.011],
      [0.169, 0.051, 0.057, -0.013],
      [0.18, 0.008, 0.011, -0.01],
    ];
    // 頬骨、眼窩、下顎の間を曲線で補間する。
    if(v153){
      const [width,length]=[[1,1],[1.095,.93],[.96,1.15],[.81,1.03],[1.135,1.05],[.90,.91]][v153[6]];
      for(let r of rows)if(r[0]<0){
        let w=Math.min(1,-r[0]/.071);
        r[1]*=1+(width-1)*w;
        if(r[0]<-.055)r[0]=-.055+(r[0]+.055)*length;
      }
    }
    let sections=rows;
    if(!low&&role==="person"){
      sections=[];
      for(let i=0;i<rows.length-1;i++){
        let a=rows[i],b=rows[i+1],p=rows[i-1]||a,q=rows[i+2]||b;
        sections.push(a,a.map((x,k)=>(9*(x+b[k])-p[k]-q[k])/16))
      }
      sections.push(rows.at(-1))
    }
    grid(head, skin, !low&&role==="person"?52:32, sections.length - 1, (t, v, j, i) => {
      let [y, w, r, z] = sections[i],
        x = w * sin(t * TAU),
        f = cos(t * TAU);
      let socket = Math.exp(
        -(((Math.abs(x) - 0.043) / 0.026) ** 2 + ((y - 0.023) / 0.022) ** 2),
      );
      return [
        x,
        y,
        z +
          r * f +
          Math.max(0, f) *
            (0.009 * sin((PI * Math.abs(x)) / 0.105) - 0.01 * socket
            + (gob?0:.005*Math.exp(-(((Math.abs(x)-.061)/.03)**2+((y+.007)/.019)**2))
              +.006*Math.exp(-(((Math.abs(x)-.034)/.038)**2+((y-.043)/.012)**2))
              -.004*Math.exp(-(((Math.abs(x)-.067)/.02)**2+((y+.046)/.021)**2)))),
      ];
    });
    if (gob) {
      head.scale.set(1.32, 1.12, 1.27);
      head.position.z += 0.04;
    }
    let eyeY = 0.023;
    for (let d of sides) {
      let x = d * 0.042;
      let angry = monster || gob,
        dy = angry ? 0.01 : 0.003;
      if(!gob){
        let center=eyeY+.0007,slant=monster?.006:[.0036,.002,.001,.009,-.005,0][eye153];
        // 杏仁形の眼球。外眼角を奥に寄せ、瞼の際と虹彩に厚みをつける。
        const eyeAt=(u,v)=>{let t=2*u-1;return [x+d*.023*t,center+t*slant+(v-.47)*.0137*eyeScale*(1-t*t),.121-.007*t-.0056*t*t+.002*sin(PI*v)]};
        grid(head,white,12,4,eyeAt);
        let limbus=finish(0x251820,7);
        for(let [mm,r,z] of [[limbus,.0076,.123],[iris,.00645,.124],[ink,.00354,.125]]){
          let e=peb(head,mm,x,center,z,r*Math.sqrt(eyeScale),r*.96*eyeScale,.0019);e.rotation.y=d*.31
        }
        peb(head,white,x-.0018,center+.002,.127,.0014,.0014,.0008);
        for(let k of [0,1]){
          let pts=Array.from({length:9},(_,i)=>{let [a,b,c]=eyeAt(i/8,k);return [a,b+(k?.0016:-.0018),c+.001,.001+.0016*sin(i*PI/8)]});
          sweep(head,skin,pts,6);
          if(k)sweep(head,ink,pts.map(([a,b,c,r])=>[a,b-.0014,c+.0013,r*.6]),5)
        }
        const brow=look.brow===undefined?shade:finish(tinted(look.brow,0x160f13,.46),3);
        sweep(head,brow,[[d*.014,.034,.13,.0028],[d*.033,.041,.127,.0057],[d*.059,.047,.115,.0054],[d*.077,.043,.096,.0032],[d*.088,.036,.078,.0009]].map(([a,b,c,r],i)=>[a,b+([0,.006,-.004,.012,0,.004][brow153])+i*[0,-.002,.004,-.006,0,0][brow153],c,r*[1,.91,1,1,1.62,.56][brow153]]),7);
        if(!low&&!brow153)for(let i=0;i<7;i++){
          let a=i/7;tuft(head,brow,[d*(.018+.038*a),.033+.01*a,.131-.012*a],[d*(.022+.042*a),.043+.009*a,.129-.016*a],.0014,.0005)
        }
      }else{
      peb(head, ink, x, eyeY, 0.112, 0.025, 0.009, 0.008).rotation.z =
        d * (angry ? 0.27 : 0.05);
      peb(
        head,
        gob ? windows : white,
        x,
        eyeY,
        0.116,
        0.022,
        0.0083,
        0.007,
      ).rotation.z = d * (angry ? 0.23 : 0.04);
      peb(head, iris, x, eyeY, 0.121, 0.0087, 0.0092, 0.003);
      peb(head, ink, x, eyeY, 0.124, 0.0046, 0.006, 0.002);
      peb(head, white, x - 0.002, eyeY + 0.003, 0.126, 0.0019, 0.002, 0.001);
      sweep(
        head,
        skin,
        [
          [d * 0.019, 0.023, 0.121, 0.002],
          [x, 0.032, 0.119, 0.0042],
          [d * 0.064, 0.023 + dy, 0.104, 0.003],
        ],
        5,
      );
      sweep(
        head,
        elder ? shade : ink,
        [
          [d * 0.014, 0.047 - (angry ? 0.014 : 0), 0.128, 0.002],
          [x, 0.05, 0.124, 0.005],
          [d * 0.067, 0.053, 0.104, 0.005],
          [d * 0.084, 0.042, 0.086, 0.001],
        ],
        6,
      );
      }
      if (gob) {
        sweep(head, skin, [
          [d * 0.08, 0.028, 0.01, 0.048],
          [d * 0.135, 0.051, -0.01, 0.041],
          [d * 0.204, 0.096, -0.044, 0.021],
          [d * 0.25, 0.148, -0.085, 0.001],
        ]);
        tuft(
          head,
          finish(0x75533b),
          [d * 0.104, 0.027, 0.052],
          [d * 0.206, 0.103, -0.022],
          0.018,
          -0.003,
        );
        sweep(head, tooth, [
          [d * 0.044, -0.077, 0.13, 0.014],
          [d * 0.052, -0.05, 0.147, 0.009],
          [d * 0.061, -0.025, 0.141, 0.001],
        ]);
        for(let i=0;i<3;i++)sweep(head,finish(0x4f331c,1),[[d*.056,-.009-i*.011,.112,.002],[d*.086,-.018-i*.011,.082,.003],[d*.099,-.022-i*.011,.059,.001]],4);
        halo(head, gold, d * 0.133, 0.011, 0.019, 0.021, 0.003, 12);
      } else {
        peb(head, skin, d * 0.103, 0.002, 0, 0.018, 0.034, 0.019);
        peb(head, lip, d * 0.113, 0.004, 0.011, 0.008, 0.022, 0.008);
      }
      peb(head, skin, 0.014 * d*noseScale, -0.017, 0.139, 0.012*noseScale, 0.008, 0.011);
      peb(head, lip, 0.012 * d*noseScale, -0.022, 0.148, 0.005*noseScale, 0.0026, 0.003);
    }
    sweep(
      head,
      skin,
      [
        [0, -0.025, 0.132, 0.009, 0.009],
        [0, -0.013, 0.137, 0.015*noseScale, v153?.[13]===2?.031:.018],
        [0, 0.02, 0.121, 0.014*noseScale, v153?.[13]===2?.021:.012],
        [0, 0.062, 0.117, 0.01, 0.009],
      ],
      10,
    );
    if(role==="person"){
      let lowTone=finish(0x48281f);
      sweep(head,lowTone,[[-.031,-.053,.119,.0008],[0,-.053,.126,.0012],[.031,-.053,.119,.0008]],4);
      for(let i=0;i<6;i++)for(let d of sides)peb(head,finish(0xb57452),d*(.038+i*.0056),-.008+.005*sin(i*11),.12-.0038*i,.0012,.0012,.001);
    }
    if (gob) peb(head, skin, 0, -0.052, 0.106, 0.068, 0.037, 0.037);
    for (let k of [-1, 1]) {
      let z = gob ? 0.146 : 0.123;
      sweep(
        head,
        lip,
        [
          [-0.033, -0.052, z - 0.01, 0.001],
          [-0.012, -0.052 + k * 0.003, z, 0.003],
          [0, -0.053 + k * 0.003, z + 0.001, 0.003],
          [0.012, -0.052 + k * 0.003, z, 0.003],
          [0.033, -0.052, z - 0.01, 0.001],
        ],
        6,
      );
    }
    if (!gob && look.helm !== "full") {
      let r = seed(93);
      peb(head, hair, 0, 0.092, -0.036, 0.112, 0.101, 0.113);
      for (let i = 0; i < 31; i++) {
        let angle = 0.79 + i * 0.157;
        let x = sin(angle),
          z = cos(angle);
        tuft(
          head,
          i % 4 ? hair : shade,
          [x * 0.061, 0.152, z * 0.053 - 0.021],
          [x * 0.119, -0.026 - r() * (lady ? 0.27 : 0.069), z * 0.114 - 0.022],
          0.025,
          0.041,
          0.72,
        );
      }
      if (!elder)
        for (let i = 0; i < 24; i++) {
          let x = (i - 11.5) / 12;
          tuft(
            head,
            i % 3 ? hair : shade,
            [x * 0.078 - 0.026, 0.145, 0.067],
            [
              x * 0.097 + 0.013 + 0.008 * sin(i),
              0.055 + 0.045 * r(),
              0.134 - 0.048 * x * x,
            ],
            0.012,
            0.023,
            0.79,
          );
        }
    }
    if (elder || role === "smith" || role === "auction") {
      const r = seed(138);
      for (let i = -14; i <= 14; i++) {
        let u = i / 15,
          v = Math.abs(u);
        tuft(
          head,
          i % 4 ? hair : shade,
          [u * 0.083, -0.064 + 0.065 * v * v, 0.111 - 0.048 * v * v],
          [
            u * 0.061,
            -0.142 - (elder ? 0.144 : 0.048) * (1 - v) + r() * 0.026,
            0.137 - 0.058 * v * v,
          ],
          0.014,
          0.002,
          0.79,
        );
      }
      for (let d of sides)
        for (let n = 0; n < 6; n++)
          tuft(
            head,
            n % 2 ? hair : shade,
            [0.006 * d, -0.032 + n * 0.001, 0.141],
            [0.071 * d, -0.074 + n * 0.005, 0.137 - n * 0.003],
            0.009,
            0.008,
            0.9,
          );
    }
  }

  // 外套の縁、胸当て、鋲、手指、靴。手足に付けた飾りは屈伸に追従する。
  const liveries = {
    elder: 0x615043,
    smith: 0x6d3724,
    shop: 0x246554,
    job: 0x485581,
    auction: 0x67334c,
  };
  function hood(head, m) {
    const path = (u, t) => {
      let a = lerp(0.93, TAU - 0.93, u),
        f = cos(a),
        w = 0.16 + 0.028 * (1 - t) + 0.006 * cos(13 * a + t * 2);
      return [
        w * sin(a),
        -0.151 + t * 0.27 + 0.041 * f,
        f * (0.18 + 0.022 * t) - 0.013 + 0.013 * cos(11 * a),
      ];
    };
    grid(head, m, 42, 12, path);
    for (let u of [0, 1]) {
      let pts = Array.from({ length: 9 }, (_, i) => [...path(u, i / 8), 0.005]);
      sweep(head, gold, pts, 5);
    }
    for (let d of sides) {
      let curve = Array.from({ length: 10 }, (_, i) => {
        let a = (i / 9) * 1.12;
        return [
          d * 0.161 * sin(a),
          0.11 + 0.026 * cos(a),
          0.179 * cos(a),
          0.0045,
        ];
      });
      sweep(head, gold, curve, 5);
    }
  }
  function torso(rig, head, role, look, plate, fabric) {
    const npc = role in liveries,
      chief = role === "elder",
      heroic = role === "hero",
      helm = look.helm,
      shaman = helm === "hood" || helm === "hat";
    const hide = finish(0x603622, hides),
      trim = finish(npc && !chief ? 0xc69756 : 0xd6a05b, bronze);
    const guard = npc ? fabric : plate,
      edge = finish(npc ? 0xd2af83 : 0x292a33, hides);
    let rows = [
      [0.073, 0.161, 0.13],
      [0.12, 0.176, 0.129],
      [0.25, 0.193, 0.156],
      [0.366, 0.238, 0.179],
      [0.433, 0.246, 0.159],
      [0.491, 0.176, 0.131],
      [0.518, 0.114, 0.096],
    ];
    form(rig, guard, rows, npc ? 0.04 : 0.009, 28);
    for (let s of [0, 1, 2]) {
      let a = 0.127 + s * 0.067;
      form(
        rig,
        npc ? hide : metal,
        [
          [a - 0.032, 0.182 + s * 0.012, 0.151 + s * 0.012],
          [a + 0.024, 0.173 + s * 0.012, 0.149 + s * 0.012],
        ],
        0.01,
      );
      form(rig, trim, [
        [a - 0.029, 0.185 + s * 0.012, 0.155 + s * 0.012],
        [a - 0.022, 0.185 + s * 0.012, 0.155 + s * 0.012],
      ]);
    }
    for (let d of sides) {
      sweep(rig, trim, [
        [d * 0.204, 0.447, 0.105, 0.011],
        [d * 0.154, 0.396, 0.146, 0.012],
        [d * 0.083, 0.344, 0.182, 0.011],
        [0, 0.302, 0.19, 0.005],
      ]);
      sweep(rig, hide, [
        [d * 0.163, 0.467, 0.109, 0.03],
        [d * 0.111, 0.378, 0.166, 0.028],
        [d * 0.043, 0.317, 0.189, 0.023],
        [0, 0.3, 0.182, 0.014],
      ]);
      for (let j = 0; j < 4; j++)
        peb(
          rig,
          trim,
          d * (0.16 - j * 0.03),
          0.451 - 0.031 * j,
          0.142 + j * 0.018,
          0.007,
          0.007,
          0.006,
        );
      if (!npc)
        for (let j = 0; j < 3; j++) {
          let x = d * (0.117 + j * 0.042);
          let strip = grid(rig, j % 2 ? guard : hide, 5, 4, (u, v) => [
            x + 0.054 * (u - 0.5) + d * v * 0.024,
            -0.017 - v * (0.28 + 0.03 * sin(u * PI) - 0.035 * j),
            0.172 - j * 0.026 + v * 0.04 + 0.009 * sin(u * PI),
          ]);
          strip.material.side = T.DoubleSide;
          drop(
            rig,
            trim,
            x + d * 0.021,
            -0.236 + 0.035 * j,
            0.217 - j * 0.026,
            0.017,
            0.034,
            0.012,
          );
        }
    }
    halo(rig, trim, 0, 0.321, 0.199, 0.055, 0.009);
    drop(
      rig,
      heroic ? lightGlass : shaman ? abyssGlass : trim,
      0,
      0.323,
      0.2,
      0.033,
      0.047,
      0.024,
    );
    if (npc) {
      if (role === "job" || role === "shop") {
        for (let d of sides) {
          for (let i = 0; i < 9; i++) {
            let hue = finish(
              role === "job"
                ? i % 2
                  ? 0x9d6c37
                  : 0xce975e
                : i % 2
                  ? 0x693528
                  : 0x9d4a2c,
              pelt,
            );
            sweep(
              head,
              hue,
              [
                [d * 0.093, 0.081, -0.06, 0.018],
                [d * (0.107 + i * 0.003), -0.006, 0.034 - i * 0.015, 0.012],
                [d * (0.118 + 0.003 * i), -0.133, 0.111 - i * 0.019, 0.019],
                [d * 0.151, -0.219 - 0.014 * i, 0.139 - i * 0.009, 0.011],
                [d * 0.156, -0.237 - 0.014 * i, 0.143 - i * 0.009, 0.001],
              ],
              5,
            );
          }
        }
      }
      let mantle = finish(
        chief
          ? 0x8b3021
          : role === "job"
            ? 0xe3d6b7
            : role === "shop"
              ? 0x9e6331
              : role === "auction"
                ? 0x391e32
                : 0x472b1b,
        clothType,
      );
      let cut =
        role === "smith"
          ? 0.39
          : role === "job"
            ? 0.84
            : role === "auction"
              ? 0.525
              : 0.66;
      const drape = (u, v) => {
        let a = TAU * u,
          r =
            0.187 +
            0.163 * v +
            0.013 * v * cos(18 * a + v * 1.5) +
            0.004 * sin(7 * a),
          z = 0.173 + 0.146 * v + 0.015 * v * cos(18 * a + v * 1.5);
        return [
          r * sin(a),
          0.04 - (cut + 0.04) * v + 0.009 * v * cos(a * 9),
          z * cos(a) - 0.007 * v,
        ];
      };
      grid(rig, mantle, 84, 8, drape);
      for (let b of [0.943, 0.988])
        grid(rig, trim, 84, 1, (u, v) => {
          let [x, y, z] = drape(u, b + v * 0.013);
          return [x * 1.015, y, z * 1.015];
        });
      form(
        rig,
        mantle,
        [
          [0.346, 0.294, 0.192],
          [0.43, 0.269, 0.18],
          [0.486, 0.207, 0.15],
          [0.536, 0.146, 0.132],
        ],
        0.062,
      );
      if (role === "shop" || role === "smith") {
        const apron =
          role === "shop"
            ? finish(0xd9b988, clothType)
            : finish(0x46251a, hides);
        const front = (u, v) => {
          let [x, y, z] = drape((u - 0.5) * 0.24, v * 0.864);
          return [x, y, z + 0.026 + 0.006 * cos(u * 32)];
        };
        grid(rig, apron, 30, 12, front);
        for (let v of [0.86, 0.91])
          grid(rig, plate, 30, 1, (u, k) => {
            let [x, y, z] = front(u, v + 0.025 * k);
            return [x, y, z + 0.005];
          });
        grid(rig, hide, 24, 6, (u, v) => {
          let [x, y, z] = front(0.2 + 0.6 * u, 0.17 + 0.35 * v);
          return [x, y, z + 0.012 + 0.014 * sin(u * PI)];
        });
        for (let j = 0; j < 6; j++)
          peb(
            rig,
            trim,
            0.145 * (j / 5 - 0.5),
            -0.085,
            0.252 - 0.003 * (j - 2.5) ** 2,
            0.004,
            0.004,
            0.004,
          );
      }
      if (role === "job" || role === "auction" || chief) {
        for (let d of sides) {
          const stole = (u, v) => {
            let x =
                0.088 + u * 0.086 - 0.044 * sin(PI * v) + 0.013 * sin(13 * v),
              y = 0.508 - v * (0.435 + cut),
              z = v < 0.11 ? 0.129 + 0.89 * v : 0.222 + Math.max(0, -y) * 0.17;
            return [x * d, y, z - 0.048 * u + 0.009 * cos(8 * u)];
          };
          grid(rig, plate, 10, 26, stole);
          for (let k of [0, 0.922])
            grid(rig, trim, 1, 26, (u, v) => {
              let [x, y, z] = stole(k + u * 0.073, v);
              return [x, y, z + 0.006];
            });
          for (let j = 0; j < 8; j++) {
            let [x, y, z] = stole(0.5, 0.4 + j * 0.075);
            drop(
              rig,
              trim,
              x,
              y,
              z + 0.008,
              0.014,
              j % 2 ? 0.012 : 0.031,
              0.005,
            );
          }
        }
      }
      if (chief) {
        sweep(rig, wood, [
          [0.373, -0.95, 0.24, 0.024],
          [0.374, 0.19, 0.24, 0.018],
          [0.37, 0.59, 0.23, 0.024],
          [0.346, 0.708, 0.23, 0.031],
          [0.373, 0.791, 0.23, 0.013],
        ]);
        halo(rig, gold, 0.367, 0.716, 0.23, 0.074, 0.011);
        drop(rig, lightGlass, 0.383, 0.724, 0.235, 0.032, 0.055, 0.026);
      }
      if (role === "smith") {
        form(
          rig,
          hide,
          [
            [-0.503, 0.317, 0.232],
            [0.03, 0.197, 0.193],
            [0.37, 0.245, 0.207],
          ],
          0.012,
        );
        for (let d of sides)
          halo(head, trim, 0.043 * d, 0.072, 0.122, 0.035, 0.006, 18);
      }
      if (role === "job" || role === "auction") {
        form(
          head,
          role === "job" ? trim : mantle,
          [
            [0.095, 0.118, 0.118],
            [0.12, 0.126, 0.13],
            [0.17, 0.114, 0.112],
            [0.222, 0.048, 0.05],
          ],
          0.02,
          22,
        );
        drop(
          head,
          role === "job" ? lightGlass : gold,
          0,
          0.139,
          0.124,
          0.018,
          0.044,
          0.016,
        );
      }
      if (role === "shop") {
        for (let d of sides)
          halo(head, trim, 0.109 * d, -0.039, 0.012, 0.025, 0.004, 14);
        for (let j = 0; j < 3; j++)
          peb(
            rig,
            j === 1 ? lightGlass : windows,
            j * 0.067 - 0.067,
            0.011,
            0.17,
            0.025,
            0.043,
            0.023,
          );
      }
    }
    if (heroic || chief || helm === "horn" || helm === "crown") {
      let hair = [
          finish(0x482b20, pelt),
          finish(0x88624a, pelt),
          finish(0xb5946d, pelt),
        ],
        r = seed(302);
      for (let j = 0; j < 74; j++) {
        let a = 0.72 + j * 0.066,
          w = 0.202 + r() * 0.054,
          u = sin(a),
          v = cos(a);
        tuft(
          rig,
          hair[j % 3],
          [0.154 * u, 0.524, 0.142 * v],
          [u * (w + 0.072), 0.411 - r() * 0.108, v * (w + 0.017)],
          0.019 + r() * 0.017,
          0.037,
          0.67,
        );
      }
    }
    if (helm === "full") {
      for (let d of sides) {
        sweep(head, plate, [
          [d * 0.116, 0.109, 0.085, 0.045],
          [d * 0.108, 0.026, 0.096, 0.044],
          [d * 0.081, -0.094, 0.121, 0.023],
          [d * 0.055, -0.15, 0.14, 0.002],
        ]);
        sweep(head, trim, [
          [d * 0.132, 0.084, 0.066, 0.008],
          [d * 0.079, 0.069, 0.132, 0.009],
          [0, 0.058, 0.168, 0.011],
        ]);
        for (let i = 0; i < 4; i++)
          rod(
            head,
            dark,
            [d * (0.025 + 0.014 * i), -0.069, 0.147 - i * 0.005],
            [d * (0.025 + 0.014 * i), -0.009, 0.163 - i * 0.005],
            0.004,
          );
      }
      drop(head, trim, 0, 0.037, 0.166, 0.013, 0.134, 0.013);
    }
  }
  function limbs(arm, elbow, knee, d, plate, role, foot) {
    const leather = finish(0x4b2b20, hides),
      brass = finish(0xc99b50, bronze),
      boot = finish(0x372628, hides);
    if (role === "shop" || role === "job" || role === "auction") {
      const edge = finish(role === "job" ? 0xe8d7a3 : 0xc0915e, clothType);
      sweep(
        arm,
        plate,
        [
          [0, 0.072, 0, 0.023],
          [0.009 * d, 0.035, 0, 0.083],
          [0.021 * d, -0.06, 0, 0.109],
          [d * 0.053, -0.152, 0.004, 0.103],
          [d * 0.058, -0.19, 0.007, 0.078],
        ],
        16,
      );
      for (let i = 0; i < 2; i++)
        rod(
          arm,
          edge,
          [d * 0.058, -0.156 - i * 0.021, 0.007],
          [d * 0.059, -0.165 - i * 0.021, 0.008],
          0.104 - i * 0.01,
          0.101 - i * 0.01,
          16,
        );
      if (role === "job") {
        sweep(
          elbow,
          plate,
          [
            [0, 0.013, 0, 0.077],
            [0, -0.108, 0.019, 0.119],
            [0, -0.21, 0.02, 0.132],
          ],
          18,
        );
        rod(elbow, edge, [0, -0.21, 0.02], [0, -0.228, 0.02], 0.134, 0.134, 18);
      }
    } else
      for (let i = 0; i < 3; i++) {
        let a = 0.024 + i * 0.025,
          y = -0.03 - i * 0.053;
        peb(
          arm,
          plate,
          d * a,
          y,
          0,
          0.135 - i * 0.008,
          0.075,
          0.153 - i * 0.012,
        );
        for (let j = 0; j < 5; j++) {
          let t = j * 0.64 + 0.27;
          peb(
            arm,
            brass,
            d * (a + (0.132 - i * 0.008) * sin(t)),
            y - 0.024,
            (0.149 - i * 0.012) * cos(t),
            0.009,
            0.009,
            0.009,
          );
        }
      }
    sweep(
      elbow,
      leather,
      [
        [0, -0.256, 0.022, 0.062],
        [0, -0.199, 0.013, 0.074],
        [0, -0.09, 0.004, 0.082],
        [0, -0.045, 0, 0.074],
      ],
      12,
    );
    for (let i = 0; i < 3; i++)
      rod(
        elbow,
        brass,
        [0, -0.11 - i * 0.033, 0.012],
        [0, -0.115 - i * 0.033, 0.012],
        0.082 - i * 0.004,
      );
    for (let j = 0; j < 4; j++) {
      let y = -0.264 - j * 0.026;
      sweep(
        elbow,
        boot,
        [
          [d * 0.035, y, 0.053, 0.018],
          [d * 0.022, y, 0.102, 0.017],
          [-d * 0.015, y, 0.113, 0.016],
          [-d * 0.039, y, 0.104, 0.011],
        ],
        6,
      );
    }
    peb(elbow, leather, -d * 0.042, -0.284, 0.071, 0.024, 0.049, 0.031);
    sweep(
      knee,
      boot,
      [
        [0, -0.416, -0.016, 0.078, 0.083],
        [0, -0.338, -0.023, 0.069, 0.067],
        [0, -0.21, -0.02, 0.089, 0.093],
        [0, -0.084, 0, 0.105, 0.104],
      ],
      12,
    );
    for (let j = 0; j < 3; j++) {
      let y = -0.15 - j * 0.075;
      rod(
        knee,
        leather,
        [0, y, -0.015],
        [0, y - 0.027, -0.015],
        0.105 - j * 0.008,
        0.1 - j * 0.008,
        12,
      );
      box(
        knee,
        brass,
        d * (0.093 - j * 0.008),
        y - 0.013,
        0.013,
        0.018,
        0.026,
        0.036,
      );
    }
    peb(foot || knee, boot, 0, foot ? 0 : -0.407, 0.049, 0.083, 0.074, 0.147);
    peb(
      foot || knee,
      dark,
      0,
      foot ? -0.054 : -0.461,
      0.04,
      0.087,
      0.024,
      0.156,
    );
    for (let d of sides)
      rod(knee, brass, [d * 0.052, -0.023, 0.086], [0, -0.084, 0.095], 0.005);
  }
  return {
    finish,
    sides,
    face,
    hood,
    torso,
    limbs,
    liveries,
    shader,
    layer,
    sweep,
    tuft,
    peb,
    stonelet,
    drop,
    grid,
    halo,
    hides,
    bronze,
    pelt,
    crag,
    scale,
    barkType,
    gel,
    clothType,
  };
})();
