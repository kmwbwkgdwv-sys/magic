"use strict";
// 装備の見た目。薄着の体に、頭・胴・膝・靴・装飾・武器を重ねて1人分の姿にする。
// 見た目は短い文字列（装い）で表し、そのまま仲間へ送って同じ姿を再現する。
const Wardrobe = (() => {
  const joints = [
    "rig",
    "head",
    "arm-1",
    "arm1",
    "elbow-1",
    "elbow1",
    "hip-1",
    "hip1",
    "knee-1",
    "knee1",
    "foot-1",
    "foot1",
  ];
  const { finish, sweep, tuft, peb, drop, halo, grid } = Sculpt;
  const sides = [-1, 1],
    glows = new Map();
  const glow = (c) => {
    if (!glows.has(c))
      glows.set(c, mat(c, null, { emissive: c, emissiveIntensity: 1 }));
    return glows.get(c);
  };
  const [skins,hairNames,hairs]=Looks153.options;
  // [頭, 胴, 肩, 膝, 靴, 外套, 主色, 副色, 縁, 石]
  const plain = ["band", "shirt", "", "shorts", "sandal", "", 0xd8c7a4, 0xa98f66, 0x8b6a3e, 0x9a7a4a];
  const setLooks = [
    ["hood", "coat", "leather", "leather", "leather", "long", 0x28516b, 0x8a5a38, 0xc99b50, 0x70cddb],
    ["cap", "jerkin", "leather", "leather", "leather", "", 0x6b5532, 0x94713f, 0x5e7a3a, 0x9fd06a],
    ["helm", "plate", "plate", "plate", "plate", "", 0x93a1af, 0x4a3d36, 0x6e7a86, 0xbfd9ef],
    ["circlet", "scale", "leather", "scale", "leather", "short", 0x2f8f6a, 0x244c3e, 0xd8b45a, 0x6dffc0],
    ["turban", "robe", "cloth", "robe", "leather", "", 0xc27a2a, 0x6e3c1c, 0xf0c66a, 0xffb347],
    ["wing", "plate", "plate", "plate", "plate", "long", 0xdfe7ee, 0x3c5a8a, 0xf4e9c8, 0x8fd0ff],
    ["horn", "plate", "spike", "plate", "plate", "torn", 0x33303e, 0x4b3a5e, 0x7c68a0, 0xa86bff],
    ["hat", "robe", "cloth", "robe", "pointed", "long", 0x27305e, 0x171d3c, 0xf0cf6a, 0xfff0a0],
    ["moon", "garb", "leather", "wrap", "pointed", "short", 0xb9aee0, 0x5c5194, 0xf2f0ff, 0xd8c8ff],
    ["wing", "plate", "wing", "plate", "wing", "long", 0xeaf6ff, 0x4c9bd6, 0xf4d27a, 0x86e6ff],
    ["halo", "royal", "wing", "plate", "wing", "long", 0xfff6e0, 0xc08a34, 0xffd56e, 0xfff7c0],
    ["wolf", "fur", "fur", "fur", "fur", "", 0xe4f0f7, 0x5b7f9e, 0x9fd8f4, 0x8ff0ff],
    ["visor", "plate", "plate", "plate", "plate", "torn", 0x46666a, 0x26363a, 0x8fb8b4, 0x70ffe0],
    ["crest", "scale", "spike", "leather", "leather", "short", 0x4a4a92, 0x2c2c54, 0xffe14f, 0xfff27a],
    ["antler", "leaf", "leaf", "leather", "leather", "leafy", 0x5c8a42, 0x6b4f30, 0x9fc25a, 0xb8ff8a],
    ["horncap", "jerkin", "bone", "fur", "leather", "", 0x6f5a3a, 0x4c3a26, 0xd9cfae, 0xff6a3a],
    ["turban", "vest", "leather", "baggy", "pointed", "short", 0xb4472e, 0xe0c48a, 0xe8b04a, 0x3fd0c8],
    ["cobra", "scale", "scale", "scale", "leather", "", 0x2f6e62, 0x25463e, 0xb9cf6a, 0xc8ff5a],
    ["wolf", "fur", "fur", "fur", "fur", "", 0xc0452a, 0x4a2018, 0xff9a3c, 0xffb03a],
    ["mask", "garb", "cloth", "wrap", "wrap", "torn", 0x352c52, 0x191528, 0x8a76c8, 0xc29bff],
    ["wolf", "plate", "fur", "plate", "fur", "long", 0xbfe4f5, 0x41607e, 0xe8f7ff, 0x60e6ff],
    ["visor", "plate", "crystal", "plate", "plate", "", 0x67547a, 0x2e2540, 0xb48ad8, 0xd08aff],
    ["crown", "royal", "gold", "royal", "plate", "long", 0xfdf3da, 0x9a3a2c, 0xffcf62, 0xffb070],
    ["antler", "bark", "leaf", "bark", "bark", "leafy", 0x7a6040, 0x3f6a30, 0xa6c35a, 0xb8ff70],
    ["horn", "plate", "spike", "fur", "fur", "torn", 0x6a3c3c, 0x3b2a22, 0xd0a04a, 0xff5a3a],
    ["turban", "vest", "gold", "baggy", "pointed", "short", 0x1f8f94, 0x6e3d86, 0xffd06a, 0xff8a3a],
    ["cobra", "scale", "scale", "scale", "scale", "long", 0x2b8a7e, 0x1d3f4c, 0xd8e07a, 0x8affd0],
    ["flame", "plate", "spike", "plate", "plate", "torn", 0x3d2024, 0x8d2a1e, 0xff8a3c, 0xff5a1c],
    ["hat", "robe", "cloth", "robe", "pointed", "long", 0x452c70, 0x211638, 0xc78bff, 0xff9cf0],
    ["dragon", "scale", "dragon", "scale", "claw", "wings", 0x2b2738, 0x5a1e3e, 0xb84a5e, 0xff3a5e],
    ["fallen", "royal", "feather", "plate", "plate", "feathers", 0xf2f2f8, 0x2a2a38, 0xc9ccd8, 0xa8d0ff],
    ["abyss", "plate", "crystal", "plate", "plate", "torn", 0x241b36, 0x3a1f66, 0x8a4dff, 0xc58aff],
  ];
  // 一点物の防具。[元になる姿, 差し替える形, 主色, 副色, 縁, 石]
  const relicLooks = {
    1: [11, "fluff", 0xf6fafd, 0x7fa3c0, 0xffd56e, 0x8ff0ff],
    2: [11, "", 0xdff4ff, 0x7fa3c0, 0xbfe8ff, 0x7ae8ff],
    4: [0, "coat", 0x6c5a78, 0x3c2f48, 0xd2b0e0, 0xd08aff],
    5: [30, "", 0x2a2a38, 0x191528, 0x8a76c8, 0xb07aff],
    7: [9, "wing", 0xffffff, 0x9fd0f0, 0xffe6a0, 0xb0f0ff],
    8: [9, "", 0xffffff, 0x9fd0f0, 0xffe6a0, 0xffe36a],
    10: [14, "leafcrown", 0x7aa04c, 0x6b4f30, 0xd8c25a, 0xd8ff8a],
    11: [14, "", 0x7aa04c, 0x6b4f30, 0xd8c25a, 0x8effb3],
    13: [3, "", 0xe0c070, 0x6b4f30, 0xffd56e, 0xffe27a],
    14: [1, "leather", 0x7fa04a, 0x6b4a2c, 0xe8c860, 0xbfe07a],
    16: [25, "mask", 0xf0c060, 0x8a4a2a, 0xffe6a0, 0x3fd0c8],
    17: [25, "", 0xf0c060, 0x8a4a2a, 0xffe6a0, 0xffa52a],
    19: [17, "scale", 0x4a8a8e, 0x25463e, 0xd8e07a, 0x8affd0],
    20: [17, "", 0x4a8a8e, 0x25463e, 0xd8e07a, 0x5cb8ff],
    22: [27, "scale", 0xb03420, 0x4a1512, 0xffb04a, 0xff6a2a],
    23: [27, "", 0xb03420, 0x4a1512, 0xffb04a, 0xff7a2a],
    25: [19, "hood", 0x3a2c5c, 0x191528, 0xc2a0ff, 0xd8c8ff],
    26: [8, "", 0xb9aee0, 0x5c5194, 0xf2f0ff, 0xfff2ae],
  };
  // 番号から姿を引く。0 は初期装備、1〜32 はセット、40〜66 は一点物、80〜119 は専用武器、140〜163 は外縁シリーズ。
  function styleOf(code, slot = 0) {
    if(code>=200){
      const q=Herald152.look(code),s=styleOf(q.base,slot).slice();
      if(q.el)s[9]=parseInt(elementColors[q.el].slice(1),16);
      if(q.crest)s[8]=0xf2b86c;
      return s;
    }
    if(code>=140&&code<164){
      const item=setList[code-140+32],r=rims12[item.rim],k=item.path;
      const original=setLooks[r.look],form=original.slice(0,6);
      if(k===0){form[0]=["hood","cap","leafcrown","hood","turban","hood","cap","hood"][r.id];form[1]=["coat","robe","royal","leaf","garb","robe","coat","garb"][r.id];form[2]="cloth";}
      if(k===1){form[0]=["wolf","crest","wing","horncap","cobra","visor","horn","mask"][r.id];form[1]="scale";form[2]="scale";}
      if(k===2){form[0]=["wing","abyss","crown","leafcrown","crest","cobra","flame","mask"][r.id];form[1]=r.id===5?"royal":"plate";form[2]="crystal";}
      return [...form,[r.tone,r.ink,tinted(r.tone,0xfff0cf,.31)][k],tinted(r.ink,r.tone,k===1?.42:.075),
        [tinted(r.gem,0xffffff,.48),r.gem,0xffbf5d][k],r.gem];
    }
    if(code===2 && slot===2)return ["cap","bark","leaf","leather","leather","",0x825128,0x55361b,0xc4934d,0xc0a56a];
    if(code===136)return [...setLooks[6].slice(0,6),0x471766,0x150f2d,0xe7b65b,0xc964ff];
    if(code>=120 && code<=135){
      const t=code%10, base=setLooks[[2,3,5,6,9,31][t]??0];
      return [...base.slice(0,6),...([[0xd4d5cf,0x394659,0xe6b16a,0xffffff],[0x1c9060,0x14383e,0xf3c879,0x70ffc6],[0x346da9,0x152244,0xd3eeff,0x80dfff],[0x713dae,0x241440,0xd9a1ff,0xfa9fff],[0xb84e25,0x361923,0xffda66,0xff8840],[0x36bbc3,0x182c54,0xffcf6d,0x9cffff]][t]??plain.slice(6))];
    }
    if(code>=70&&code<=78) return setLooks[[2,27,25,11,13,14,17,9,19][code-70]];

    if (code >= 40 && code < 67) {
      let r = relicLooks[code - 40];
      if (r) {
        let s = setLooks[r[0]].slice();
        if (r[1]) s[[0, 0, 1, 3, 4][slot]] = r[1];
        s.splice(6, 4, ...r.slice(2));
        return s;
      }
    }
    return setLooks[code - 1] || plain;
  }
  // 低レアでは角・外套を共用しない。生地や地金に元のシリーズ色を残す。
  function tierLook(code,slot,r) {
    const s=styleOf(code,slot).slice();
    code=Herald152.unpack(code).base;
    if(!code || code===137)return s;
    const wood=code===2 || (!slot&&code===49), fabric=["coat","robe","royal","garb","vest"].includes(s[1]);
    const magic=["hood","hat","turban","cobra","leafcrown"].includes(s[0]);
    const metal=["helm","wing","horn","crest","visor","abyss","flame","dragon","mask","crown"].includes(s[0]);
    if(code>=140&&code<164){
      const a=setList[code-140+32],id=a.rim,k=a.path;
      const main=[0x699ac5,0x372161,0xfdf0d7,0x175632,0xad4728,0x12887e,0x372026,0x61244d][id];
      const edge=[0xcaf8ff,0xb796ff,0xffd04d,0xf0af47,0xf9c66e,0x9bf4db,0xd3541e,0xffb2d8][id];
      s[6]=tinted(main,s[6],k===0?.45:.12);
      s[8]=edge;
      s[5]=k===0?"short":k===1?"torn":["long","long","long","leafy","short","leafy","torn","long"][id];
      if(k===2){
        s[2]=["crystal","spike","wing","leaf","gold","feather","dragon","cloth"][id];
        s[1]=["plate","royal","plate","leaf","scale","royal","plate","garb"][id];
      }
      return s;
    }
    const base=s[6],trim=s[8],stone=s[9];
    if (!wood) {
      const colors=[
        [0x635447,0x422f24,0x987751,0x936141],
        [0x325454,0x11534d,0xe7a961,0x63ecc2],
        [0x486797,0x143b81,0xd8f3ff,0x48deff],
        [0x421222,0x981126,0xf48736,0xff4317],
        [0xf7ddad,0x30205c,0xffc550,0xffe09b]
      ][r];
      s[6]=tinted(base,colors[0],[.26,.36,.38,.27,.35][r]);
      s[7]=tinted(s[7],colors[1],[.46,.78,.78,.88,.66][r]);
      s[8]=tinted(trim,colors[2],r>0?.84:.62);
      s[9]=code>=120?stone:tinted(stone,colors[3],r===4?.14:.84);
    }
    // 保持するのはシリーズ固有の形。等級は重ね板、縁、紋章の展開度で表現。
    if(!r){s[5]="";if(!wood)s[2]=fabric?"cloth":"leather"}
    else if(r===1)s[5]="short";
    else if(!s[5])s[5]=r===3?"torn":"long";
    s[6]=tinted(s[6],base,.52);
    s[8]=tinted(s[8],trim,.46);
    s[9]=tinted(s[9],stone,.65);
    return s;
  }
  const relicCode = {};
  relics.forEach((list, z) => list.forEach(([name], i) => (relicCode[name] = 40 + z * 3 + i)));
  const codeOf=g=>g?Herald152.code(g,baseCode152(g)):0;
  const baseCode152 = (g) => {
    if (!g || g.plain || g.initial9) return 0;
    if(g.eclipse)return 136;
    if(g.forged!==undefined)return (g.axe?130:120)+g.forged;
    if (g.sig !== undefined) return 80 + g.sig;
    if (g.artisan144) return g.brand144 || 9;
    if (relicCode[g.name]) return relicCode[g.name];
    if (g.set !== undefined) return setCode12(g.set);
    return g.gift ? 70 + (g.el || 0) : 1;
  };
  const pack = (n) => n.toString(36);
  // 既存の外見は短い旧形式を保持。変更後は22項目をまとめて配信する。
  function fitOf(p) {
    const gear=p.equip.map(g=>Temper.broken(g)?(g.slot?0:137*5):codeOf(g)*5+g.rank);
    return Array.isArray(p.face)&&p.face.length>3 ? Looks153.pack(gear,p.face) :
      gear.map(pack).join(".")+"-"+Looks153.clean(p.face).slice(0,3).map(pack).join("");
  }
  const decoded=new Map();
  function parseFit(s) {
    if(typeof s==="string"&&s.length===27&&s[3]==="."){
      if(decoded.has(s))return decoded.get(s);
      let spec=Looks153.unpack(s);
      if(spec){
        if(decoded.size>=64)decoded.delete(decoded.keys().next().value);
        decoded.set(s,spec);
        return spec;
      }
    }
    let [a = "", b = ""] = String(s || "").split("-");
    let codes = a.split(".").map((v) => parseInt(v, 36) || 0);
    while (codes.length < 6) codes.push(0);
    return {
      gear: codes.map((v) => [Math.floor(v / 5), v % 5]),
      skin: clamp(parseInt(b[0], 36) || 0, 0, skins.length - 1),
      hair: clamp(parseInt(b[1], 36) || 0, 0, hairNames.length - 1),
      tint: clamp(parseInt(b[2], 36) || 0, 0, hairs.length - 1),
    };
  }
  // 部位ごとの形を1度だけ作り、色と材質を頂点に焼き込んで使い回す。
  const molds = new Map();
  function mold(key, fn) {
    let hit = molds.get(key);
    if (hit) {
      hit.used = clock;
      return hit;
    }
    let root = new T.Group(),
      j = {};
    for (let n of joints) j[n] = group(root);
    fn(j);
    bake(root);
    let out = { used: clock, parts: {} };
    for (let n of joints)
      for (let m of j[n].children)
        (out.parts[n] ??= {})[m.material === glowMat ? "glow" : "solid"] = m.geometry;
    molds.set(key, out);
    if (molds.size > (low ? 85 : 124)) {
      let old = [...molds.entries()].sort((a, b) => a[1].used - b[1].used)[0];
      for (let p of Object.values(old[1].parts)) for (let g of Object.values(p)) g.dispose();
      molds.delete(old[0]);
    }
    return out;
  }
  // ---- 体 ----
  // 服に隠れる部分は作らず、重なりのちらつきと頂点の数を減らす。
  function flesh(j, skin, lady, { arms, legs, feet }) {
    let s = finish(skin, 9),
      k = lady ? 0.93 : 1,
      nail = finish(tinted(skin, 0xffd8c8, 0.4), 9);
    form(
      j.rig,
      s,
      [
        [-0.15, 0.166, 0.122],
        [-0.05, 0.156 * k, 0.112],
        [0.07, 0.144 * k, 0.102],
        [0.21, 0.162 * k, 0.117],
        [0.33, 0.203 * k, 0.134],
        [0.41, 0.219 * k, 0.133],
        [0.47, 0.19 * k, 0.117],
        [0.512, 0.114, 0.094],
        [0.54, 0.074, 0.074],
      ],
      0.002,
      24,
    );
    rod(j.rig, s, [0, 0.47, 0], [0, 0.663, 0.015], 0.086, 0.076, 16);
    for (let d of sides) {
      // 鎖骨と首筋
      sweep(j.rig, s, [
        [d * 0.018, 0.483, 0.105, 0.004],
        [d * 0.09, 0.493, 0.092, 0.007],
        [d * 0.18, 0.472, 0.045, 0.006],
      ], 6);
      sweep(j.rig, s, [
        [d * 0.03, 0.486, 0.084, 0.008],
        [d * 0.055, 0.56, 0.066, 0.009],
        [d * 0.075, 0.625, 0.012, 0.012],
      ], 6);
      let arm = j["arm" + d],
        elbow = j["elbow" + d],
        hip = j["hip" + d],
        knee = j["knee" + d],
        foot = j["foot" + d],
        w = lady ? 0.86 : 1;
      if (arms) sweep(arm, s, [
        [-d * 0.02, 0.062, 0, 0.03 * w],
        [0, 0.036, 0, 0.073 * w],
        [d * 0.013, -0.02, 0.002, 0.088 * w, 0.092 * w],
        [d * 0.026, -0.085, 0.006, 0.083 * w, 0.087 * w],
        [d * 0.041, -0.15, 0.013, 0.079 * w, 0.087 * w],
        [d * 0.055, -0.215, 0.018, 0.072 * w, 0.076 * w],
        [d * 0.069, -0.272, 0.017, 0.06 * w, 0.06 * w],
        [d * 0.074, -0.306, 0.017, 0.059 * w, 0.057 * w],
      ], 16);
      if (arms) sweep(elbow, s, [
        [0, 0.02, -0.002, 0.056 * w],
        [0, -0.035, 0.002, 0.066 * w, 0.064 * w],
        [0, -0.088, 0.006, 0.067 * w, 0.062 * w],
        [0, -0.17, 0.012, 0.054 * w, 0.048 * w],
        [0, -0.238, 0.018, 0.041 * w, 0.035 * w],
        [0, -0.27, 0.022, 0.039 * w, 0.033 * w],
      ], 14);
      peb(elbow, s, 0, -0.306, 0.034, 0.041 * w, 0.053, 0.032);
      for (let n = 0; n < 4; n++) {
        let x = (n - 1.5) * 0.0185;
        sweep(elbow, s, [
          [x, -0.332, 0.04, 0.0125],
          [x * 1.04, -0.358, 0.056, 0.0118],
          [x * 1.04, -0.366, 0.079, 0.0106],
          [x, -0.355, 0.095, 0.006],
        ], 6);
        peb(elbow, nail, x, -0.352, 0.099, 0.006, 0.005, 0.004);
      }
      sweep(elbow, s, [
        [-d * 0.034, -0.288, 0.044, 0.014],
        [-d * 0.05, -0.318, 0.066, 0.013],
        [-d * 0.038, -0.338, 0.088, 0.008],
      ], 6);
      if (legs) sweep(hip, s, [
        [0, 0.06, 0, 0.096],
        [d * 0.006, -0.06, 0.002, 0.104],
        [d * 0.01, -0.18, 0.008, 0.096, 0.1],
        [d * 0.014, -0.31, 0.011, 0.08, 0.084],
        [d * 0.005, -0.42, 0.006, 0.066, 0.068],
        [0, -0.455, 0, 0.06],
      ], 16);
      if (legs) peb(knee, s, 0, 0.004, 0.028, 0.056, 0.064, 0.05);
      if (legs || feet) sweep(knee, s, [
        [0, 0.03, -0.004, 0.058],
        [0, -0.05, -0.008, 0.063, 0.064],
        [d * 0.003, -0.13, -0.02, 0.068, 0.073],
        [d * 0.002, -0.23, -0.016, 0.056, 0.06],
        [0, -0.33, -0.008, 0.041, 0.044],
        [0, -0.405, -0.004, 0.039, 0.044],
      ], 14);
      if (!feet) continue;
      sweep(foot, s, [
        [0, 0.022, -0.026, 0.03],
        [0, -0.012, -0.034, 0.041, 0.04],
        [0, -0.028, 0.02, 0.041, 0.034],
        [d * 0.004, -0.04, 0.085, 0.043, 0.024],
        [d * 0.005, -0.047, 0.125, 0.04, 0.018],
      ], 12);
      for (let n = 0; n < 5; n++)
        peb(foot, s, d * (0.034 - n * 0.018) * -1 + d * 0.004, -0.05, 0.142 - n * 0.006, n ? 0.0095 : 0.0135, 0.0095, 0.016);
    }
  }
  // 髪。兜の種類に合わせて、前髪だけ残すか、全部隠す。
  function locks(head, style, tint, cover = "", fringe=0) {
    if (cover === "all" || style === 5) return;
    let a = finish(tint, 3),
      b = finish(tinted(tint, 0x000000, 0.42), 3),
      r = seed(93);
    const strand = (i, p, q, w, c = 0.02, f = 0.74) => tuft(head, i % 4 ? a : b, p, q, w, c, f);
    if (!cover) {
      peb(head, a, 0, 0.093, -0.018, 0.117, 0.111, 0.126);
      // 分け目から後頭部へ流れる束を立体化する。
      for(let i=0;i<(low?14:26);i++){
        let t=i/(low?13:25),x=t*2-1;
        sweep(head,i%3?a:b,[
          [x*.095,.091,.116-x*x*.042,.002],
          [x*.089-.009,.152+.013*r(),.096-.036*x*x,.013,.018],
          [x*.087-.017,.205-.036*x*x+.01*r(),.011,.018,.017],
          [x*.087,.166-.03*x*x,-.095,.016,.015],
          [x*.092,.054,-.143+.036*x*x,.002]
        ],5)
      }
      if(style>=6)Looks153.hair(head,style,a,b);
      else {
      let long = style === 1 ? 0.36 : style === 4 ? 0.1 : 0.07;
      for (let ring = 0; ring < 2; ring++)
        for (let i = 0; i < 30; i++) {
          let t = 0.86 + i * 0.157,
            x = sin(t),
            z = cos(t),
            up = style === 3 ? 0.14 + r() * 0.08 : 0;
          if (style === 3)
            strand(i, [x * 0.07, 0.1 + ring * 0.05, z * 0.07 - 0.02], [x * (0.15 + ring * 0.02), 0.13 + ring * 0.05 + up, z * 0.15 - 0.05], 0.026, 0.02);
          else
            strand(
              i + ring,
              [x * 0.058, 0.158 - ring * 0.012, z * 0.05 - 0.022],
              [x * (0.12 + ring * 0.006), -0.03 - r() * long - (style === 1 ? 0.1 * (z < 0.2) : 0), z * 0.116 - 0.024 - (style === 1 && z < 0 ? 0.02 : 0)],
              0.026,
              0.042,
            );
        }
      if (style === 2) {
        peb(head, b, 0, 0.1, -0.15, 0.04, 0.04, 0.034);
        for (let i = 0; i < 9; i++)
          strand(i, [0.01 * (i - 4), 0.1, -0.16], [0.016 * (i - 4), -0.22 - 0.03 * (i % 3), -0.2 + 0.01 * (i % 2)], 0.026, 0.05);
      }
      if (style === 4)
        for (let d of sides)
          for (let i = 0; i < 6; i++)
            peb(head, i % 2 ? a : b, d * (0.112 + 0.006 * i), -0.02 - i * 0.042, 0.02 + i * 0.012, 0.026 - i * 0.002, 0.029, 0.026 - i * 0.002);
      }
    }
    // 前髪
    if(fringe)Looks153.bangs(head,fringe,a,b);
    else for (let i = 0; i < 22; i++) {
      let x = (i - 10.5) / 11,
        rise = style === 3 ? 0.06 : 0;
      strand(i, [x * 0.078 - 0.02, 0.154+.022*r(), 0.085], [x * 0.1 + 0.012 + 0.008 * sin(i), 0.048 + 0.051 * r() + rise, 0.135 - 0.05 * x * x], 0.013, 0.022, 0.8);
    }
    for (let d of sides)
      for (let i = 0; i < 4; i++)
        strand(i, [d * 0.1, 0.11, 0.05 - i * 0.02], [d * 0.112, -0.03 - i * 0.02 - (style === 1 ? 0.12 : 0), 0.062 - i * 0.022], 0.015, 0.01);
  }
  function beard(head, tint, long) {
    let a = finish(tint, 3),
      b = finish(tinted(tint, 0x000000, 0.35), 3),
      r = seed(138);
    for (let i = -13; i <= 13; i++) {
      let u = i / 14,
        v = Math.abs(u);
      tuft(head, i % 4 ? a : b, [u * 0.083, -0.064 + 0.065 * v * v, 0.111 - 0.048 * v * v], [u * 0.061, -0.142 - (long ? 0.17 : 0.03) * (1 - v) + r() * 0.026, 0.137 - 0.058 * v * v], 0.015, 0.002, 0.79);
    }
    for (let d of sides)
      for (let n = 0; n < 5; n++)
        tuft(head, n % 2 ? a : b, [0.006 * d, -0.032, 0.141], [0.068 * d, -0.072 + n * 0.005, 0.137 - n * 0.003], 0.009, 0.008, 0.9);
  }
  // ---- 頭 ----
  const helmCover = {
    hood: "front",
    helm: "all",
    wing: "all",
    horn: "all",
    abyss: "all",
    visor: "all",
    wolf: "front",
    cobra: "front",
    turban: "front",
    cap: "front",
    horncap: "front",
    fluff: "front",
    dragon: "all",
    flame: "all",
    crest: "all",
  };
  const ringAt = (head, m, y, rx, rz, r, n = 22, z0 = -0.012) =>
    sweep(head, m, Array.from({ length: n + 1 }, (_, i) => {
      let a = (i / n) * TAU;
      return [rx * sin(a), y, rz * cos(a) + z0, r];
    }), 6);
  function dome(head, m, k = 1, low = 0.07) {
    form(head, m, [
      [low, 0.128 * k, 0.14 * k, -0.012],
      [0.12, 0.129 * k, 0.142 * k, -0.013],
      [0.165, 0.113 * k, 0.126 * k, -0.016],
      [0.2, 0.08 * k, 0.092 * k, -0.019],
      [0.222, 0.036 * k, 0.044 * k, -0.02],
      [0.228, 0.003, 0.004, -0.02],
    ], 0, 24);
  }
  function headgear(j, kind, m) {
    let h = j.head;
    const gem = (x, y, z, k = 1) => {
      drop(h, m.t, x, y, z - 0.006, 0.024 * k, 0.036 * k, 0.014);
      drop(h, m.g, x, y, z, 0.015 * k, 0.025 * k, 0.014);
    };
    const cheeks = (mm = m.a) => {
      for (let d of sides) {
        sweep(h, mm, [
          [d * 0.122, 0.11, 0.036, 0.03, 0.014],
          [d * 0.124, 0.03, 0.05, 0.034, 0.013],
          [d * 0.108, -0.05, 0.07, 0.028, 0.011],
          [d * 0.086, -0.1, 0.086, 0.01, 0.006],
        ], 8);
        rod(h, m.t, [d * 0.128, 0.1, 0.064], [d * 0.116, -0.05, 0.094], 0.005, 0.004, 5);
      }
    };
    const back = (mm = m.a, deep = -0.09) =>
      grid(h, mm, 18, 5, (u, v) => {
        let a = lerp(1.35, TAU - 1.35, u);
        return [(0.131 + 0.016 * v) * sin(a), 0.1 + (deep - 0.1) * v, (0.142 + 0.03 * v) * cos(a) - 0.014];
      });
    const horn = (a, b, c, w, mm = m.h) => {
      for (let d of sides)
        sweep(h, mm, [
          [d * a[0], a[1], a[2], w],
          [d * b[0], b[1], b[2], w * 0.78],
          [d * lerp(b[0], c[0], 0.6), lerp(b[1], c[1], 0.5), lerp(b[2], c[2], 0.5), w * 0.5],
          [d * c[0], c[1], c[2], 0.002],
        ], 8);
    };
    const feathers = (n, size, mm = m.a, y = 0.09, z = -0.01) => {
      for (let d of sides)
        for (let i = 0; i < n; i++)
          tuft(h, i % 2 ? mm : m.f, [d * 0.126, y - i * 0.012, z], [d * (0.17 + i * 0.006), y + size * (1 - i / (n * 1.25)), z - 0.1 - size * 0.4 - i * 0.012], 0.026, 0.02, 0.3);
    };
    const shapes = {
      band() {
        ringAt(h, m.b, 0.104, 0.122, 0.136, 0.0085);
        for (let d of sides) sweep(h, m.b, [[d * 0.012, 0.104, -0.15, 0.009], [d * 0.03, 0.06, -0.168, 0.011, 0.004], [d * 0.04, -0.03, -0.17, 0.01, 0.003]], 6);
      },
      hood() {
        Sculpt.hood(h, m.a);
        form(h, m.a, [
          [0.106, 0.154, 0.188, 0],
          [0.155, 0.142, 0.162, -0.016],
          [0.2, 0.1, 0.128, -0.025],
          [0.23, 0.049, 0.071, -0.031],
          [0.237, 0.002, 0.003, -0.03],
        ], 0.053);
        for (let i = 0; i < 12; i++) {
          let a = 0.4 + (i / 11) * (TAU - 0.8);
          drop(h, m.t, 0.163 * sin(a), 0.112, 0.19 * cos(a) - 0.003, 0.008, 0.015, 0.008);
        }
        gem(0, 0.15, 0.172, 0.8);
      },
      cap() {
        dome(h, m.a, 1.02, 0.078);
        ringAt(h, m.b, 0.082, 0.133, 0.146, 0.012);
        sweep(h, m.b, [[-0.09, 0.078, 0.1, 0.012], [0, 0.074, 0.168, 0.016, 0.006], [0.09, 0.078, 0.1, 0.012]], 6);
        tuft(h, m.t, [0.12, 0.1, 0.02], [0.17, 0.3, -0.13], 0.03, 0.03, 0.3);
        tuft(h, m.f, [0.122, 0.1, 0.0], [0.19, 0.25, -0.15], 0.024, 0.03, 0.3);
      },
      helm() {
        dome(h, m.a, 1.05);
        back();
        cheeks();
        ringAt(h, m.t, 0.075, 0.136, 0.15, 0.009);
        sweep(h, m.t, [[0, 0.07, 0.146, 0.012], [0, 0.16, 0.118, 0.013], [0, 0.236, -0.02, 0.013], [0, 0.17, -0.148, 0.012]], 6);
        rod(h, m.a, [0, 0.08, 0.142], [0, -0.004, 0.152], 0.012, 0.008, 6);
      },
      wing() {
        shapes.helm();
        feathers(5, 0.2);
        gem(0, 0.1, 0.15);
      },
      crest() {
        dome(h, m.a, 1.04);
        back(m.b, -0.05);
        ringAt(h, m.t, 0.076, 0.135, 0.149, 0.01);
        for (let i = 0; i < 9; i++) {
          let a = i / 8;
          tuft(h, i % 2 ? m.t : m.a, [0, 0.16 + 0.07 * sin(a * PI), 0.11 - a * 0.23], [0, 0.3 + 0.07 * sin(a * PI), -0.02 - a * 0.28], 0.03, 0.02, 0.35);
        }
        gem(0, 0.1, 0.15);
      },
      horn() {
        shapes.helm();
        horn([0.1, 0.13, -0.01], [0.23, 0.16, -0.02], [0.27, 0.37, 0.03], 0.036);
        for (let d of sides) ringAt2(h, m.t, d * 0.14, 0.138, -0.012);
        gem(0, 0.11, 0.152, 1.1);
      },
      horncap() {
        dome(h, m.a, 1.02, 0.075);
        ringAt(h, m.b, 0.08, 0.133, 0.147, 0.014);
        horn([0.1, 0.14, -0.01], [0.19, 0.16, -0.01], [0.22, 0.29, 0.02], 0.027, m.t);
        for (let i = 0; i < 8; i++) tuft(h, m.b, [0.1 * sin(2.3 + i * 0.22), 0.1, -0.12], [0.14 * sin(2.3 + i * 0.22), -0.06, -0.16], 0.03, 0.01);
      },
      visor() {
        dome(h, m.a, 1.08, 0.03);
        back(m.a, -0.12);
        form(h, m.a, [
          [-0.125, 0.06, 0.09, 0.04],
          [-0.09, 0.098, 0.128, 0.02],
          [-0.02, 0.128, 0.152, 0.002],
          [0.04, 0.136, 0.157, -0.008],
        ], 0, 24);
        for (let d of sides) {
          sweep(h, m.g, [[d * 0.018, 0.018, 0.158, 0.007], [d * 0.05, 0.026, 0.147, 0.0085], [d * 0.088, 0.034, 0.118, 0.004]], 6);
          for (let i = 0; i < 4; i++) rod(h, m.k, [d * (0.018 + i * 0.016), -0.035, 0.15 - i * 0.007], [d * (0.018 + i * 0.016), -0.085, 0.13 - i * 0.008], 0.004);
        }
        sweep(h, m.t, [[0, -0.11, 0.134, 0.008], [0, 0.0, 0.163, 0.012], [0, 0.12, 0.146, 0.013], [0, 0.246, -0.02, 0.015], [0, 0.15, -0.16, 0.012]], 6);
        ringAt(h, m.t, 0.06, 0.141, 0.158, 0.007);
      },
      circlet() {
        ringAt(h, m.t, 0.1, 0.122, 0.136, 0.008);
        for (let d of sides) {
          sweep(h, m.t, [[d * 0.02, 0.1, 0.126, 0.006], [d * 0.06, 0.14, 0.108, 0.005], [d * 0.1, 0.106, 0.066, 0.004]], 5);
          drop(h, m.g, d * 0.062, 0.122, 0.112, 0.009, 0.014, 0.008);
        }
        gem(0, 0.11, 0.132, 1.1);
      },
      leafcrown() {
        ringAt(h, m.b, 0.104, 0.124, 0.138, 0.011);
        for (let i = 0; i < 18; i++) {
          let a = (i / 18) * TAU;
          tuft(h, i % 3 ? m.a : m.t, [0.12 * sin(a), 0.1, 0.136 * cos(a) - 0.012], [0.18 * sin(a + 0.3), 0.17 + 0.03 * (i % 2), 0.19 * cos(a + 0.3) - 0.012], 0.024, 0.01, 0.3);
        }
        gem(0, 0.112, 0.138);
      },
      moon() {
        shapes.circlet();
        sweep(h, m.f, Array.from({ length: 13 }, (_, i) => {
          let a = -2.2 + (i / 12) * 4.4;
          return [0.092 * sin(a), 0.235 - 0.092 * cos(a), 0.1, 0.004 + 0.016 * cos(a * 0.7)];
        }), 6);
      },
      turban() {
        for (let i = 0; i < 4; i++) {
          let g = Array.from({ length: 21 }, (_, n) => {
            let a = (n / 20) * TAU,
              k = 1 - i * 0.13;
            return [0.118 * k * sin(a), 0.095 + i * 0.036 + 0.014 * sin(a + i * 1.6), 0.13 * k * cos(a) - 0.016, 0.034, 0.028];
          });
          sweep(h, i % 2 ? m.b : m.a, g, 8);
        }
        peb(h, m.a, 0, 0.21, -0.02, 0.075, 0.05, 0.08);
        gem(0, 0.13, 0.152, 1.25);
        tuft(h, m.f, [0, 0.16, 0.14], [0.01, 0.33, 0.04], 0.026, 0.03, 0.3);
        for (let i = 0; i < 4; i++) sweep(h, m.b, [[0.05 - i * 0.03, 0.08, -0.14, 0.02, 0.006], [0.06 - i * 0.032, -0.08, -0.17, 0.02, 0.005], [0.06 - i * 0.035, -0.2 - i * 0.02, -0.15, 0.014, 0.004]], 6);
      },
      hat() {
        grid(h, m.a, 34, 4, (u, v) => {
          let a = u * TAU,
            r = 0.1 + v * 0.2;
          return [r * sin(a), 0.108 + 0.02 * v * cos(a * 2 + 1) - 0.02 * v, r * cos(a) * 1.04 - 0.014];
        });
        sweep(h, m.a, [
          [0, 0.1, -0.014, 0.134, 0.142],
          [0, 0.18, -0.02, 0.112, 0.118],
          [0.006, 0.27, -0.04, 0.078, 0.082],
          [0.02, 0.35, -0.085, 0.05],
          [0.03, 0.41, -0.15, 0.028],
          [0.03, 0.41, -0.215, 0.004],
        ], 18);
        ringAt(h, m.t, 0.122, 0.133, 0.142, 0.013);
        ringAt(h, m.t, 0.093, 0.296, 0.31, 0.006, 30, -0.014);
        drop(h, m.g, 0.03, 0.36, -0.215, 0.016, 0.028, 0.016);
        gem(0, 0.135, 0.136, 1.2);
      },
      halo() {
        shapes.circlet();
        halo(h, m.t, 0, 0.14, -0.2, 0.19, 0.0085, 40);
        for (let i = 0; i < 12; i++) {
          let a = (i / 12) * TAU;
          drop(h, i % 3 ? m.t : m.g, 0.215 * sin(a), 0.14 + 0.215 * cos(a), -0.2, i % 3 ? 0.01 : 0.015, i % 3 ? 0.026 : 0.052, 0.008).rotation.z = -a;
        }
        feathers(4, 0.12);
      },
      fallen() {
        shapes.circlet();
        sweep(h, m.f, Array.from({ length: 22 }, (_, i) => {
          let a = 0.5 + (i / 21) * 5;
          return [0.19 * sin(a), 0.15 + 0.19 * cos(a), -0.19, 0.0095];
        }), 6);
        for (let i = 0; i < 5; i++) drop(h, m.b, 0.19 * sin(5.6 + i * 0.13), 0.15 + 0.19 * cos(5.6 + i * 0.13) + 0.012 * i, -0.19, 0.012, 0.016, 0.01);
        feathers(5, 0.14, m.b);
      },
      crown() {
        form(h, m.t, [[0.088, 0.129, 0.142, -0.012], [0.13, 0.137, 0.151, -0.012]], 0, 26);
        for (let i = 0; i < 12; i++) {
          let a = (i / 12) * TAU,
            big = i % 3 === 0;
          tuft(h, m.t, [0.137 * sin(a), 0.125, 0.15 * cos(a) - 0.012], [0.155 * sin(a), big ? 0.25 : 0.19, 0.17 * cos(a) - 0.012], 0.018, 0, 0.5);
          drop(h, big ? m.g : m.f, 0.14 * sin(a), 0.11, 0.156 * cos(a) - 0.012, 0.011, 0.013, 0.009);
          if (big) peb(h, m.f, 0.157 * sin(a), 0.255, 0.172 * cos(a) - 0.012, 0.01, 0.01, 0.01);
        }
        peb(h, m.b, 0, 0.15, -0.014, 0.12, 0.06, 0.13);
      },
      antler() {
        shapes.leafcrown();
        for (let d of sides) {
          sweep(h, m.b, [[d * 0.085, 0.12, 0.02, 0.018], [d * 0.15, 0.23, -0.01, 0.015], [d * 0.18, 0.35, -0.05, 0.011], [d * 0.15, 0.46, -0.07, 0.002]], 7);
          sweep(h, m.b, [[d * 0.15, 0.23, -0.01, 0.012], [d * 0.225, 0.29, 0.04, 0.008], [d * 0.25, 0.36, 0.06, 0.002]], 6);
          sweep(h, m.b, [[d * 0.178, 0.34, -0.045, 0.01], [d * 0.25, 0.4, -0.07, 0.006], [d * 0.27, 0.46, -0.08, 0.002]], 6);
        }
      },
      mask() {
        form(h, m.a, [[0.07, 0.126, 0.14, -0.014], [0.13, 0.125, 0.138, -0.016], [0.18, 0.1, 0.112, -0.02], [0.215, 0.05, 0.06, -0.022], [0.224, 0.003, 0.004, -0.02]], 0.012, 24);
        back(m.a, -0.13);
        grid(h, m.b, 18, 5, (u, v) => {
          let a = -1.36 + u * 2.72,
            y = -0.004 - v * 0.112;
          return [(0.112 - 0.034 * v * v) * sin(a), y, (0.126 + 0.02 * sin(PI * (1 - v) * 0.6) - 0.012 * v) * cos(a) + 0.018 + v * 0.022];
        });
        ringAt(h, m.t, 0.082, 0.129, 0.143, 0.009);
        grid(h, m.t, 8, 1, (u, v) => [(u - 0.5) * 0.12, 0.064 + v * 0.044, 0.14 - 0.5 * ((u - 0.5) * 0.28) ** 2]);
        for (let d of sides) sweep(h, m.b, [[d * 0.02, 0.07, -0.15, 0.014], [d * 0.06, -0.04, -0.2, 0.017, 0.005], [d * 0.08, -0.2, -0.22, 0.01, 0.003]], 6);
      },
      wolf() {
        let r = seed(44);
        dome(h, m.a, 1.06, 0.06);
        back(m.a, -0.16);
        // 狼の鼻面と耳
        sweep(h, m.a, [[0, 0.15, 0.06, 0.078, 0.06], [0, 0.142, 0.14, 0.055, 0.042], [0, 0.126, 0.2, 0.036, 0.028], [0, 0.115, 0.23, 0.014]], 10);
        peb(h, m.k, 0, 0.126, 0.232, 0.016, 0.012, 0.012);
        for (let d of sides) {
          tuft(h, m.a, [d * 0.07, 0.18, 0.0], [d * 0.105, 0.315, -0.02], 0.038, 0, 0.5);
          tuft(h, m.b, [d * 0.072, 0.19, 0.013], [d * 0.1, 0.285, -0.004], 0.022, 0, 0.4);
          peb(h, m.g, d * 0.037, 0.163, 0.147, 0.011, 0.007, 0.007);
          for (let i = 0; i < 3; i++) rod(h, m.f, [d * (0.02 + i * 0.012), 0.103, 0.2 - i * 0.03], [d * (0.02 + i * 0.012), 0.066, 0.198 - i * 0.03], 0.0055, 0.0005, 4);
        }
        for (let i = 0; i < 46; i++) {
          let a = 1.1 + r() * 4.1,
            y = 0.13 - r() * 0.24;
          tuft(h, i % 3 ? m.a : m.b, [0.125 * sin(a), y, 0.142 * cos(a) - 0.015], [0.17 * sin(a), y - 0.07 - r() * 0.05, 0.19 * cos(a) - 0.02], 0.021, 0.014, 0.6);
        }
      },
      fluff() {
        dome(h, m.b, 1.02, 0.07);
        let r = seed(12);
        for (let i = 0; i < 54; i++) {
          let a = (i / 54) * TAU,
            x = sin(a),
            z = cos(a);
          tuft(h, m.a, [0.12 * x, 0.092, 0.134 * z - 0.012], [0.155 * x, 0.095 + 0.05 * (r() - 0.4), 0.172 * z - 0.012], 0.024, 0.01, 0.8);
        }
        for (let d of sides) {
          for (let i = 0; i < 12; i++) {
            let a = (i / 12) * TAU;
            tuft(h, m.a, [d * 0.118, 0.01, 0.0], [d * 0.146, 0.01 + 0.052 * sin(a), 0.052 * cos(a)], 0.022, 0, 0.8);
          }
          peb(h, m.t, d * 0.146, 0.01, 0, 0.012, 0.022, 0.022);
        }
        gem(0, 0.115, 0.16, 0.9);
      },
      cobra() {
        dome(h, m.a, 1.04, 0.06);
        grid(h, m.a, 30, 9, (u, v) => {
          let a = lerp(1.05, TAU - 1.05, u),
            w = 0.14 + 0.085 * sin(PI * Math.min(1, v * 1.15));
          return [w * sin(a), 0.14 - 0.36 * v, (0.15 + 0.03 * v) * cos(a) - 0.014];
        });
        for (let d of sides) {
          peb(h, m.g, d * 0.034, 0.165, 0.118, 0.012, 0.009, 0.01);
          rod(h, m.f, [d * 0.024, 0.104, 0.146], [d * 0.02, 0.05, 0.15], 0.006, 0.0006, 5);
          sweep(h, m.t, [[d * 0.122, 0.12, 0.074, 0.007], [d * 0.186, 0.0, 0.085, 0.008], [d * 0.16, -0.14, 0.08, 0.006], [d * 0.1, -0.215, 0.08, 0.003]], 6);
        }
        sweep(h, m.a, [[0, 0.17, 0.05, 0.07, 0.045], [0, 0.15, 0.125, 0.05, 0.032], [0, 0.125, 0.162, 0.02, 0.014]], 10);
      },
      flame() {
        shapes.helm();
        for (let i = 0; i < 11; i++) {
          let a = (i - 5) * 0.36;
          tuft(h, i % 2 ? m.g : m.gold2, [0.08 * sin(a), 0.19, -0.02 - 0.04 * Math.abs(i - 5) * 0.2], [0.15 * sin(a), 0.42 - 0.03 * Math.abs(i - 5), -0.12 - 0.02 * Math.abs(i - 5)], 0.028, 0.02, 0.5);
        }
        horn([0.1, 0.12, 0], [0.19, 0.14, 0.04], [0.21, 0.3, 0.1], 0.028, m.k);
      },
      dragon() {
        dome(h, m.a, 1.07, 0.04);
        back(m.a, -0.12);
        cheeks();
        sweep(h, m.a, [[0, 0.14, 0.09, 0.08, 0.05], [0, 0.125, 0.16, 0.055, 0.035], [0, 0.1, 0.214, 0.024, 0.016]], 10);
        horn([0.08, 0.17, -0.05], [0.15, 0.28, -0.14], [0.12, 0.42, -0.32], 0.034);
        horn([0.118, 0.07, -0.05], [0.18, 0.06, -0.13], [0.21, 0.12, -0.25], 0.02);
        for (let i = 0; i < 6; i++) tuft(h, m.t, [0, 0.21 - i * 0.04, -0.04 - i * 0.024], [0, 0.29 - i * 0.05, -0.13 - i * 0.03], 0.025, 0, 0.3);
        for (let d of sides) peb(h, m.g, d * 0.05, 0.135, 0.145, 0.018, 0.0075, 0.009).rotation.z = d * 0.35;
      },
      abyss() {
        shapes.circlet();
        for (let i = 0; i < 9; i++) {
          let a = (i / 9) * TAU,
            k = i % 2 ? 0.2 : 0.3;
          drop(h, i % 2 ? m.a : m.g, 0.165 * sin(a), 0.14 + k * 0.42, 0.18 * cos(a) - 0.012, 0.016, k * 0.5, 0.016);
        }
        horn([0.1, 0.11, 0.03], [0.17, 0.16, 0.08], [0.15, 0.27, 0.15], 0.022, m.k);
      },
    };
    shapes[kind]?.();
  }
  function ringAt2(h, m, x, y, z) {
    let o = halo(h, m, x, y, z, 0.034, 0.008, 14);
    o.rotation.y = HALF;
  }
  // ---- 胴 ----
  const depth = { shirt: 0.152, coat: 0.18, jerkin: 0.176, plate: 0.2, scale: 0.19, robe: 0.178, fur: 0.168, garb: 0.172, vest: 0.158, royal: 0.202, leaf: 0.178, bark: 0.202 };
  function chestwear(j, kind, m) {
    let r = j.rig;
    const belt = (mm = m.l, y = 0.02, w = 1, gem = true) => {
      form(r, mm, [
        [y - 0.03, 0.197 * w, 0.158 * w],
        [y + 0.036, 0.189 * w, 0.15 * w],
      ], 0, 26);
      box(r, m.t, 0, y, 0.158 * w, 0.088, 0.072, 0.02);
      if (gem) drop(r, m.g, 0, y, 0.17 * w, 0.022, 0.026, 0.012);
      else box(r, m.k, 0, y, 0.166 * w, 0.056, 0.04, 0.012);
    };
    const sleeves = (mm, long = true, flare = 0) => {
      for (let d of sides) {
        sweep(j["arm" + d], mm, [
          [-d * 0.024, 0.066, 0, 0.034],
          [0, 0.04, 0, 0.084],
          [d * 0.013, -0.02, 0.002, 0.1, 0.104],
          [d * 0.032, -0.1, 0.008, 0.096, 0.1],
          [d * 0.052, -0.19, 0.016, 0.09 + flare * 0.02, 0.093 + flare * 0.02],
          [d * 0.074, long ? -0.31 : -0.22, 0.017, (long ? 0.076 : 0.094) + flare * 0.04],
        ], 16);
        if (long)
          sweep(j["elbow" + d], mm, [
            [0, 0.03, -0.002, 0.068],
            [0, -0.06, 0.003, 0.078 + flare * 0.024, 0.076 + flare * 0.02],
            [0, -0.16, 0.012, 0.066 + flare * 0.06, 0.062 + flare * 0.06],
            [0, flare ? -0.24 : -0.25, 0.02, flare ? 0.06 + flare * 0.1 : 0.046, flare ? 0.06 + flare * 0.1 : 0.042],
          ], 16);
        if (flare)
          rod(j["elbow" + d], m.t, [0, -0.236, 0.02], [0, -0.252, 0.02], 0.064 + flare * 0.1, 0.066 + flare * 0.1, 18);
      }
    };
    const bracer = (mm, rim = m.t, gloves = true) => {
      for (let d of sides) {
        let e = j["elbow" + d];
        sweep(e, mm, [
          [0, -0.258, 0.02, 0.05, 0.045],
          [0, -0.2, 0.014, 0.066, 0.062],
          [0, -0.1, 0.006, 0.08, 0.077],
          [0, -0.055, 0.002, 0.076, 0.073],
        ], 14);
        for (let i = 0; i < 2; i++) rod(e, rim, [0, -0.072 - i * 0.16, 0.004 + i * 0.013], [0, -0.09 - i * 0.16, 0.005 + i * 0.013], 0.083 - i * 0.024, 0.081 - i * 0.024, 14);
        sweep(e, rim, [[0, -0.07, 0.083, 0.01], [0, -0.15, 0.08, 0.012], [0, -0.24, 0.066, 0.005]], 5);
        if (gloves) {
          peb(e, m.l, 0, -0.3, 0.036, 0.048, 0.056, 0.04);
          peb(e, mm, 0, -0.3, 0.066, 0.038, 0.034, 0.017);
        }
      }
    };
    const wraps = (mm) => {
      for (let d of sides)
        for (let i = 0; i < 6; i++) {
          let o = rod(j["elbow" + d], mm, [0, -0.09 - i * 0.03, 0.006 + i * 0.002], [0, -0.115 - i * 0.03, 0.008 + i * 0.002], 0.073 - i * 0.0052, 0.071 - i * 0.0052, 12);
          o.rotation.z += (i % 2 ? 1 : -1) * 0.09;
        }
    };
    const skirt = (mm, y0, y1, r0, r1, pleat = 0.05, slit = 0, rim = m.t) => {
      const path = (u, v) => {
        let a = slit + u * (TAU - slit * 2),
          w = lerp(r0, r1, Math.pow(v, 0.85)),
          f = 1 + pleat * v * cos(a * 13);
        return [w * sin(a) * f, lerp(y0, y1, v) + 0.012 * v * cos(a * 7), w * 0.8 * cos(a) * f - 0.012 * v];
      };
      grid(r, mm, 60, 7, path);
      grid(r, rim, 60, 1, (u, v) => {
        let [x, y, z] = path(u, 0.94 + v * 0.06);
        return [x * 1.015, y, z * 1.015];
      });
      if (slit)
        for (let e of [0, 1]) sweep(r, rim, Array.from({ length: 7 }, (_, i) => {
          let [x, y, z] = path(e, i / 6);
          return [x, y, z + 0.004, 0.007];
        }), 5);
    };
    const tassets = (mm, n = 3, long = 0.24) => {
      for (let d of sides)
        for (let i = 0; i < n; i++) {
          let a = 0.42 + i * 0.78;
          grid(r, mm, 6, 4, (u, v) => {
            let q = d * (a + (u - 0.5) * 0.66),
              w = 0.2 + 0.05 * v + 0.014 * sin(u * PI);
            return [w * sin(q), -0.012 - v * (long - 0.02 * i), w * 0.82 * cos(q)];
          });
          let q = d * a;
          sweep(r, m.t, [
            [0.262 * sin(q - 0.3), -0.004 - long + 0.02 * i, 0.212 * cos(q - 0.3), 0.006],
            [0.272 * sin(q), -0.022 - long + 0.02 * i, 0.222 * cos(q), 0.009],
            [0.262 * sin(q + 0.3), -0.004 - long + 0.02 * i, 0.212 * cos(q + 0.3), 0.006],
          ], 5);
        }
    };
    const cuirass = (mm) => {
      form(r, mm, [
        [0.04, 0.178, 0.14],
        [0.12, 0.181, 0.142, 0.004],
        [0.2, 0.196, 0.156, 0.01],
        [0.3, 0.232, 0.178, 0.014],
        [0.38, 0.248, 0.178, 0.01],
        [0.44, 0.238, 0.158, 0.003],
        [0.49, 0.178, 0.132],
        [0.515, 0.12, 0.103],
      ], 0, 30);
    };
    const gorget = (mm) => form(r, mm, [
      [0.486, 0.152, 0.134, 0.004],
      [0.52, 0.117, 0.11, 0.004],
      [0.565, 0.108, 0.104, 0.008],
      [0.578, 0.114, 0.11, 0.01],
    ], 0, 22);
    const ab = (mm) => {
      for (let i = 0; i < 3; i++) form(r, mm, [
        [0.05 + i * 0.05, 0.187 + i * 0.005, 0.15 + i * 0.006],
        [0.094 + i * 0.05, 0.18 + i * 0.005, 0.142 + i * 0.006],
      ], 0, 26);
    };
    const shapes = {
      shirt() {
        form(r, m.a, [
          [-0.17, 0.246, 0.186, -0.002],
          [-0.1, 0.228, 0.174],
          [-0.03, 0.194, 0.148],
          [0.05, 0.168, 0.122],
          [0.2, 0.178, 0.134],
          [0.32, 0.214, 0.15],
          [0.4, 0.231, 0.15],
          [0.45, 0.21, 0.134],
        ], 0.03, 32);
        for (let d of sides) {
          sweep(r, m.a, [
            [d * 0.135, 0.42, 0.122, 0.05, 0.014],
            [d * 0.142, 0.482, 0.075, 0.046, 0.013],
            [d * 0.142, 0.51, 0, 0.044, 0.013],
            [d * 0.142, 0.485, -0.075, 0.046, 0.013],
            [d * 0.135, 0.42, -0.12, 0.05, 0.014],
          ], 8);
          sweep(r, m.b, [[d * 0.094, 0.472, 0.098, 0.005], [d * 0.052, 0.425, 0.14, 0.005], [0, 0.374, 0.156, 0.005]], 5);
        }
        for (let i = 0; i < 3; i++) for (let d of sides) rod(r, m.t, [-d * 0.026, 0.39 + i * 0.022, 0.153 - i * 0.008], [d * 0.028, 0.41 + i * 0.022, 0.146 - i * 0.008], 0.0028, 0.0028, 4);
        // 斜めの革帯、縁のステッチ、手甲と肩の縫い返し。
        const crossbelt=[[.147,.516,.038],[.144,.461,.105],[.099,.401,.161],[.058,.339,.17],[-.026,.229,.162],[-.101,.125,.131],[-.156,.031,.082]];
        grid(r,m.l,6,crossbelt.length-1,(t,u,x,i)=>{
          let [a,b,c]=crossbelt[i];return [a+(t-.5)*.049,b-(t-.5)*.03,c+.004*sin(t*PI)]
        });
        for(let d of sides){
          sweep(r,m.t,crossbelt.map(([x,y,z])=>[x+d*.022,y-d*.014,z+.002,.0024]),4);
          let a=j["elbow"+d];
          sweep(a,m.l,[[0,-.235,.018,.048],[0,-.181,.014,.06],[0,-.119,.008,.072],[0,-.089,.005,.073]],12);
          for(let i=0;i<3;i++)ringAt(a,m.b,-.114-i*.048,.073-.008*i,.073-.008*i,.006,16,.009+i*.005);
          laceSeam(d)
        }
        function laceSeam(d){
          sweep(r,m.b,[[d*.186,.404,.097,.005],[d*.19,.481,.043,.005],[d*.183,.503,0,.005],[d*.177,.467,-.069,.005]],5)
        }
        for(let k=0;k<5;k++)drop(r,m.t,.092-.013*k,.399-.017*k,.17,.005,.006,.003);
        // 腰ひも
        for (let i = 0; i < 2; i++) ringAt(r, m.t, 0.012 + i * 0.02, 0.18, 0.136, 0.012, 24, 0);
        peb(r, m.t, 0.05, 0.02, 0.134, 0.024, 0.022, 0.018);
        for (let i of [0, 1]) sweep(r, m.t, [[0.05 + i * 0.01, 0.01, 0.14, 0.009], [0.062 + i * 0.026, -0.07, 0.164, 0.009], [0.06 + i * 0.034, -0.16, 0.168, 0.009]], 6);
        box(r, m.b, -0.12, -0.085, 0.16, 0.062, 0.056, 0.012).rotation.y = -0.6;
      },
      coat() {
        form(r, m.a, [
          [-0.3, 0.262, 0.202, -0.006],
          [-0.18, 0.232, 0.178],
          [-0.05, 0.196, 0.15],
          [0.07, 0.178, 0.132],
          [0.22, 0.192, 0.148],
          [0.34, 0.23, 0.17],
          [0.42, 0.244, 0.162],
          [0.48, 0.2, 0.138],
          [0.52, 0.122, 0.104],
        ], 0.034, 32);
        grid(r, m.b, 8, 14, (u, v) => {
          let y = 0.47 - v * 0.76,
            w = 0.052 + 0.02 * v;
          return [(u - 0.5) * 2 * w, y, (y > 0.07 ? 0.158 + 0.028 * sin(PI * clamp((y - 0.07) / 0.5, 0, 1)) : 0.146 - y * 0.22) - 0.5 * ((u - 0.5) * 0.2) ** 2 * 20 * 0.1];
        });
        for (let i = 0; i < 5; i++) peb(r, m.t, 0, 0.4 - i * 0.075, 0.186 - Math.abs(i - 1.4) * 0.006, 0.011, 0.011, 0.007);
        for (let d of sides) sweep(r, m.t, [[d * 0.06, 0.48, 0.12, 0.005], [d * 0.062, 0.3, 0.18, 0.005], [d * 0.06, 0.06, 0.15, 0.005], [d * 0.078, -0.28, 0.2, 0.005]], 5);
        for (let i = 0; i < 3; i++) {
          let o = halo(r, m.r, 0, 0.471 + i * 0.031, 0, 0.15 - i * 0.01, 0.04, 30);
          o.rotation.x = HALF + 0.16;
          o.rotation.y = 0.1 * i;
          o.scale.x = 1.16;
        }
        belt();
        for (let d of sides) {
          box(r, m.l, d * 0.168, -0.04, 0.078, 0.07, 0.094, 0.08).rotation.y = d * 0.9;
          box(r, m.t, d * 0.2, -0.026, 0.1, 0.016, 0.02, 0.02);
        }
        sweep(r, m.l, [[-0.19, 0.44, 0.09, 0.028, 0.009], [-0.06, 0.31, 0.188, 0.028, 0.009], [0.1, 0.14, 0.17, 0.028, 0.009], [0.19, 0.04, 0.06, 0.028, 0.009]], 7);
        sleeves(m.a, false);
        bracer(m.l);
      },
      jerkin() {
        form(r, m.a, [
          [-0.22, 0.234, 0.182],
          [-0.08, 0.198, 0.152],
          [0.06, 0.178, 0.134],
          [0.22, 0.192, 0.15],
          [0.34, 0.228, 0.168],
          [0.42, 0.24, 0.158],
          [0.485, 0.19, 0.13],
          [0.51, 0.128, 0.104],
        ], 0.012, 30);
        for (let i = 0; i < 5; i++) form(r, m.b, [[0.07 + i * 0.066, 0.184 + i * 0.011, 0.14 + i * 0.008, 0.002], [0.094 + i * 0.066, 0.186 + i * 0.011, 0.142 + i * 0.008, 0.002]], 0, 26);
        for (let d of sides) {
          for (let i = 0; i < 6; i++) peb(r, m.t, d * 0.074, 0.08 + i * 0.066, 0.162 + i * 0.005, 0.01, 0.01, 0.008);
          sweep(r, m.l, [[d * 0.15, 0.49, 0.06, 0.03, 0.01], [d * 0.13, 0.4, 0.152, 0.03, 0.01], [d * 0.12, 0.26, 0.17, 0.026, 0.009]], 7);
        }
        for (let i = 0; i < 9; i++) {
          let a = (i - 4) * 0.62;
          tuft(r, i % 2 ? m.b : m.a, [0.21 * sin(a), -0.15, 0.164 * cos(a)], [0.246 * sin(a), -0.32 - 0.03 * (i % 3), 0.2 * cos(a)], 0.062, 0, 0.2);
        }
        belt(m.l, 0.0, 1.02, false);
        sleeves(m.f2, false);
        bracer(m.a);
      },
      plate() {
        sleeves(m.k2);
        cuirass(m.a);
        ab(m.b2);
        gorget(m.a);
        tassets(m.a);
        grid(r, m.b, 9, 6, (u, v) => [(u - 0.5) * 0.15, -0.02 - v * 0.34, 0.176 + v * 0.04 + 0.01 * sin(u * 12)]);
        sweep(r, m.t, [[0, 0.5, 0.128, 0.008], [0, 0.4, 0.19, 0.01], [0, 0.28, 0.198, 0.01], [0, 0.18, 0.168, 0.006]], 6);
        for (let d of sides) {
          sweep(r, m.t, [[d * 0.2, 0.45, 0.098, 0.009], [d * 0.15, 0.39, 0.158, 0.01], [d * 0.07, 0.31, 0.19, 0.01], [0, 0.26, 0.199, 0.006]], 6);
          sweep(r, m.t, [[d * 0.115, 0.505, 0.07, 0.008], [d * 0.14, 0.5, 0, 0.008], [d * 0.115, 0.505, -0.08, 0.008]], 5);
        }
        halo(r, m.t, 0, 0.356, 0.197, 0.042, 0.008, 24);
        drop(r, m.g, 0, 0.356, 0.2, 0.026, 0.037, 0.018);
        belt(m.l, 0.01, 1);
        bracer(m.a);
        for (let d of sides) {
          let e = j["elbow" + d];
          peb(e, m.a, 0, 0.004, -0.02, 0.078, 0.06, 0.07);
          drop(e, m.t, d * 0.06, 0.004, -0.016, 0.03, 0.036, 0.05);
        }
      },
      scale() {
        sleeves(m.b2);
        cuirass(m.s);
        gorget(m.b2);
        for (let k = 0; k < 4; k++)
          for (let i = 0; i < 19; i++) {
            let a = ((i + (k % 2) / 2) / 19) * TAU,
              y = -0.01 - k * 0.062,
              w = 0.2 + k * 0.016;
            tuft(r, k % 2 ? m.s : m.b2, [w * sin(a), y, w * 0.8 * cos(a)], [(w + 0.026) * sin(a), y - 0.092, (w + 0.026) * 0.8 * cos(a)], 0.04, 0, 0.24, 4);
          }
        for (let k = 0; k < 4; k++)
          for (let i = 0; i < 9; i++) {
            let a = ((i - 4) / 4) * 0.94 + (k % 2 ? 0.1 : 0),
              y = 0.45 - k * 0.07,
              w = [0.222, 0.246, 0.24, 0.222][k];
            tuft(r, (i + k) % 2 ? m.s : m.t2, [w * sin(a), y, w * 0.73 * cos(a) + 0.012], [(w + 0.012) * sin(a), y - 0.088, (w + 0.014) * 0.73 * cos(a) + 0.014], 0.036, 0, 0.25, 4);
          }
        belt(m.l, 0.012, 1.02);
        bracer(m.s);
        halo(r, m.t, 0, 0.452, 0.16, 0.034, 0.007, 20);
        drop(r, m.g, 0, 0.452, 0.163, 0.02, 0.028, 0.014);
      },
      robe() {
        form(r, m.a, [
          [-0.06, 0.196, 0.152],
          [0.06, 0.178, 0.134],
          [0.22, 0.19, 0.146],
          [0.34, 0.226, 0.164],
          [0.42, 0.24, 0.156],
          [0.48, 0.196, 0.132],
          [0.52, 0.12, 0.104],
        ], 0.014, 30);
        skirt(m.a, 0.0, -0.66, 0.192, 0.37, 0.055, 0.2);
        skirt(m.b2, -0.02, -0.5, 0.186, 0.3, 0.04, 0);
        for (let d of sides) {
          const stole = (u, v) => {
            let y = 0.5 - v * 0.98,
              x = 0.05 + u * 0.074 + 0.03 * v;
            return [d * x, y, y > 0 ? 0.13 + 0.058 * sin(PI * clamp((0.52 - y) / 0.62, 0, 1)) : 0.168 - y * 0.2];
          };
          grid(r, m.b, 6, 20, stole);
          for (let k of [0, 0.88]) grid(r, m.t, 1, 20, (u, v) => {
            let [x, y, z] = stole(k + u * 0.12, v);
            return [x, y, z + 0.005];
          });
          for (let i = 0; i < 4; i++) {
            let [x, y, z] = stole(0.5, 0.5 + i * 0.13);
            drop(r, i % 2 ? m.g : m.t, x, y, z + 0.008, 0.013, 0.024, 0.006);
          }
        }
        form(r, m.b, [[0.47, 0.212, 0.152], [0.51, 0.15, 0.126], [0.56, 0.122, 0.118, 0.004], [0.6, 0.14, 0.136, -0.004]], 0.02, 26);
        belt(m.b, 0.03, 1.02);
        for (let d of sides) sweep(r, m.t, [[d * 0.03, 0.01, 0.17, 0.008], [d * 0.05, -0.12, 0.2, 0.007], [d * 0.046, -0.3, 0.244, 0.011]], 6);
        sleeves(m.a, true, 0.62);
      },
      fur() {
        let q = seed(17);
        form(r, m.l, [[-0.05, 0.19, 0.148], [0.08, 0.17, 0.126], [0.24, 0.18, 0.138], [0.34, 0.212, 0.152]], 0.006, 28);
        for (let i = 0; i < 120; i++) {
          let a = q() * TAU,
            k = q(),
            w = 0.14 + 0.11 * k;
          tuft(r, i % 3 ? m.a : m.b, [w * sin(a), 0.525 - k * 0.09, w * 0.72 * cos(a)], [(w + 0.075) * sin(a), 0.45 - k * 0.11 - q() * 0.04, (w + 0.075) * 0.74 * cos(a)], 0.03 + q() * 0.014, 0.028, 0.62);
        }
        for (let i = 0; i < 58; i++) {
          let a = (i / 58) * TAU * 2,
            k = i % 2;
          tuft(r, i % 3 ? m.a : m.b, [0.196 * sin(a), -0.0 - k * 0.07, 0.155 * cos(a)], [0.25 * sin(a), -0.17 - k * 0.1 - q() * 0.04, 0.2 * cos(a)], 0.034, 0.01, 0.5);
        }
        for (let d of sides) sweep(r, m.l, [[d * 0.17, 0.42, 0.108, 0.024, 0.009], [d * 0.07, 0.28, 0.152, 0.024, 0.009], [-d * 0.05, 0.12, 0.144, 0.024, 0.009]], 7);
        halo(r, m.t, 0, 0.212, 0.152, 0.036, 0.01, 18);
        for (let i = 0; i < 5; i++) tuft(r, m.h, [(i - 2) * 0.05, 0.44 - Math.abs(i - 2) * -0.012, 0.162], [(i - 2) * 0.06, 0.37 - Math.abs(i - 2) * -0.012, 0.186], 0.012, 0, 0.8);
        belt(m.l, 0.02, 1);
        bracer(m.l, m.t, true);
        for (let d of sides)
          for (let i = 0; i < 15; i++) {
            let a = (i / 15) * TAU;
            tuft(j["elbow" + d], i % 3 ? m.a : m.b, [0.072 * sin(a), -0.07, 0.07 * cos(a)], [0.1 * sin(a), -0.135, 0.098 * cos(a) + 0.008], 0.022, 0.006, 0.6);
          }
      },
      garb() {
        form(r, m.a, [
          [-0.1, 0.2, 0.154],
          [0.05, 0.174, 0.13],
          [0.2, 0.186, 0.142],
          [0.33, 0.222, 0.16],
          [0.42, 0.238, 0.154],
          [0.48, 0.196, 0.13],
          [0.52, 0.118, 0.1],
        ], 0.012, 30);
        // 重ねた襟
        for (let d of sides) sweep(r, d > 0 ? m.b : m.b2, [
          [d * 0.12, 0.525, -0.02, 0.022, 0.011],
          [d * 0.112, 0.5, 0.088, 0.026, 0.01],
          [d * 0.03, 0.38, 0.166 + (d > 0 ? 0.006 : 0), 0.028, 0.009],
          [-d * 0.08, 0.2, 0.152 + (d > 0 ? 0.006 : 0), 0.028, 0.009],
          [-d * 0.15, 0.08, 0.1, 0.024, 0.008],
        ], 7);
        form(r, m.b, [[-0.02, 0.196, 0.156], [0.1, 0.184, 0.142]], 0.018, 28);
        ringAt(r, m.t, 0.044, 0.196, 0.152, 0.011, 24, 0);
        for (let e of [1, -1]) grid(r, m.a, 10, 8, (u, v) => [(u - 0.5) * (0.23 + 0.06 * v), -0.03 - v * 0.42, e * (0.162 + 0.05 * v + 0.012 * cos(u * 16)) ]);
        for (let e of [1, -1]) grid(r, m.t, 10, 1, (u, v) => [(u - 0.5) * 0.292, -0.43 - v * 0.03, e * (0.212 + 0.012 * cos(u * 16))]);
        for (let d of sides) sweep(r, m.t, [[d * 0.1, 0.03, -0.14, 0.016], [d * 0.13, -0.12, -0.2, 0.02, 0.006], [d * 0.12, -0.34, -0.24, 0.016, 0.005]], 6);
        sleeves(m.a, false);
        wraps(m.b);
        for (let d of sides) peb(j["elbow" + d], m.l, 0, -0.3, 0.05, 0.044, 0.04, 0.026);
      },
      vest() {
        for (let d of sides) {
          grid(r, m.a, 12, 12, (u, v) => {
            let a = d * lerp(0.34, PI, u),
              y = lerp(0.49, 0.03, v),
              w = y > 0.44 ? lerp(0.16, 0.232, (0.49 - y) / 0.05) : y > 0.3 ? 0.232 : lerp(0.184, 0.232, (y - 0.03) / 0.27);
            return [w * sin(a) * 1.02, y, w * 0.69 * cos(a) + 0.002];
          });
          sweep(r, m.t, Array.from({ length: 8 }, (_, i) => {
            let y = lerp(0.49, 0.03, i / 7),
              w = y > 0.44 ? 0.2 : y > 0.3 ? 0.232 : lerp(0.184, 0.232, (y - 0.03) / 0.27);
            return [d * w * sin(0.34), y, w * 0.69 * cos(0.34) + 0.008, 0.0085];
          }), 6);
        }
        form(r, m.b, [[-0.06, 0.202, 0.16], [0.0, 0.2, 0.156], [0.075, 0.184, 0.14]], 0.045, 30);
        ringAt(r, m.t, 0.0, 0.208, 0.162, 0.0095, 26, 0);
        for (let i of [0, 1, 2]) sweep(r, i % 2 ? m.b : m.t2, [[0.12, 0.0, 0.14, 0.024, 0.01], [0.15 + i * 0.018, -0.15, 0.17, 0.026, 0.007], [0.14 + i * 0.03, -0.32 - i * 0.03, 0.17, 0.02, 0.005]], 6);
        drop(r, m.g, 0.12, 0.004, 0.162, 0.022, 0.026, 0.016);
        for (let i = 0; i < 9; i++) {
          let a = (i - 4) * 0.23;
          drop(r, i % 2 ? m.t : m.g, 0.13 * sin(a * 1.4), 0.44 - 0.07 * cos(a * 1.4), 0.128 + 0.02 * cos(a), 0.011, 0.02, 0.008);
        }
        for (let d of sides) {
          for (let y of [-0.11, -0.145]) rod(j["arm" + d], m.t, [d * 0.034, y, 0.01], [d * 0.037, y - 0.016, 0.01], 0.086, 0.086, 18);
          drop(j["arm" + d], m.g, d * 0.118, -0.13, 0.02, 0.014, 0.022, 0.014);
        }
        bracer(m.b, m.t, false);
      },
      royal() {
        sleeves(m.b);
        cuirass(m.a);
        gorget(m.t);
        skirt(m.b, 0.0, -0.6, 0.194, 0.35, 0.04, 0.52);
        grid(r, m.a, 10, 12, (u, v) => [(u - 0.5) * (0.13 + v * 0.05), 0.03 - v * 0.56, 0.178 + 0.07 * v + 0.006 * cos(u * 9)]);
        for (let e of [-0.5, 0.5]) sweep(r, m.t, [[e * 0.13, 0.03, 0.183, 0.006], [e * 0.155, -0.25, 0.218, 0.006], [e * 0.18, -0.53, 0.254, 0.006]], 5);
        for (let i = 0; i < 4; i++) drop(r, i % 2 ? m.g : m.t, 0, -0.1 - i * 0.12, 0.206 + i * 0.016, 0.02, 0.042, 0.007);
        tassets(m.a, 2, 0.16);
        for (let d of sides) {
          for (let i = 0; i < 3; i++) sweep(r, m.t, [[d * 0.21, 0.43 - i * 0.05, 0.1, 0.006], [d * 0.12, 0.37 - i * 0.05, 0.178, 0.008], [d * 0.012, 0.31 - i * 0.05, 0.2 - i * 0.007, 0.004]], 5);
          sweep(r, m.t, [[d * 0.12, 0.505, 0.06, 0.009], [d * 0.145, 0.5, 0, 0.009], [d * 0.12, 0.505, -0.08, 0.009]], 5);
        }
        halo(r, m.t, 0, 0.406, 0.186, 0.05, 0.009, 28);
        for (let i = 0; i < 8; i++) {
          let a = (i * PI) / 4;
          drop(r, m.t, 0.068 * sin(a), 0.406 + 0.068 * cos(a), 0.186, 0.009, 0.022, 0.006).rotation.z = -a;
        }
        drop(r, m.g, 0, 0.406, 0.192, 0.028, 0.04, 0.02);
        belt(m.t, 0.014, 1.02);
        bracer(m.a);
      },
      leaf() {
        shapes.jerkin();
        for (let k = 0; k < 4; k++)
          for (let i = 0; i < 16; i++) {
            let a = ((i + (k % 2) / 2) / 16) * TAU,
              y = k < 2 ? 0.49 - k * 0.07 : 0.0 - (k - 2) * 0.09,
              w = k < 2 ? 0.18 + k * 0.05 : 0.212 + (k - 2) * 0.02;
            tuft(r, (i + k) % 3 ? m.a : m.t, [w * sin(a), y, w * 0.74 * cos(a)], [(w + 0.05) * sin(a), y - 0.12, (w + 0.05) * 0.76 * cos(a)], 0.04, 0.012, 0.18, 4);
          }
      },
      bark() {
        sleeves(m.l);
        cuirass(m.w);
        gorget(m.w);
        for (let i = 0; i < 13; i++) {
          let a = (i - 6) * 0.3;
          sweep(r, i % 3 ? m.w : m.t, [[0.236 * sin(a), 0.45, 0.162 * cos(a), 0.014], [0.25 * sin(a + 0.07), 0.3, 0.186 * cos(a) + 0.01, 0.02], [0.2 * sin(a), 0.12, 0.156 * cos(a) + 0.006, 0.013], [0.2 * sin(a - 0.08), 0.02, 0.16 * cos(a), 0.008]], 6);
        }
        tassets(m.w, 3, 0.26);
        for (let i = 0; i < 14; i++) {
          let a = (i / 14) * TAU;
          tuft(r, i % 2 ? m.b : m.t, [0.2 * sin(a), 0.5, 0.15 * cos(a)], [0.28 * sin(a), 0.54 - 0.06 * (i % 2), 0.22 * cos(a)], 0.034, 0.02, 0.2, 4);
        }
        drop(r, m.g, 0, 0.35, 0.204, 0.034, 0.055, 0.02);
        belt(m.l, 0.012, 1.03);
        bracer(m.w);
      },
    };
    shapes[kind]?.();
  }
  function shoulders(j, kind, m) {
    for (let d of sides) {
      let a = j["arm" + d];
      const lames = (mm, n = 3, k = 1) => {
        for (let i = 0; i < n; i++) {
          grid(a, mm, 14, 5, (u, v) => {
            let q = (u - 0.5) * 3.5,
              w = (0.112 - i * 0.005) * k,
              y = 0.078 - i * 0.052 - v * 0.094;
            return [d * (0.006 + i * 0.016 + w * Math.sin(HALF * Math.min(1, v * 0.9 + 0.12)) * cos(q * 0.5) * 1.18), y, w * 1.18 * sin(q * 0.54) * Math.sin(HALF * Math.min(1, v * 0.8 + 0.34))];
          });
          sweep(a, m.t, Array.from({ length: 9 }, (_, n2) => {
            let q = (n2 / 8 - 0.5) * 3.5,
              w = (0.112 - i * 0.005) * k;
            return [d * (0.006 + i * 0.016 + w * cos(q * 0.5) * 1.17), -0.014 - i * 0.052, w * 1.17 * sin(q * 0.54), 0.0055];
          }), 5);
        }
      };
      const kinds = {
        leather() {
          lames(m.l, 2, 0.98);
          peb(a, m.t, d * 0.12, 0.004, 0, 0.012, 0.012, 0.012);
        },
        cloth() {
          grid(a, m.b, 14, 4, (u, v) => {
            let q = (u - 0.5) * 3.6;
            return [d * (0.01 + (0.06 + 0.062 * v) * cos(q * 0.5) * 1.1), 0.08 - v * 0.11, (0.075 + 0.05 * v) * 1.2 * sin(q * 0.54)];
          });
          drop(a, m.g, d * 0.124, -0.012, 0, 0.012, 0.022, 0.014);
        },
        plate() {
          lames(m.a, 3, 1.08);
          drop(a, m.t, d * 0.118, 0.04, 0, 0.02, 0.034, 0.03);
        },
        gold() {
          lames(m.t, 2, 1.1);
          for (let i = 0; i < 10; i++) {
            let q = (i / 9 - 0.5) * 2.4;
            rod(a, m.t, [d * (0.12 * cos(q * 0.6) + 0.02), -0.05, 0.13 * sin(q)], [d * (0.122 * cos(q * 0.6) + 0.02), -0.11, 0.132 * sin(q)], 0.007, 0.004, 5);
          }
          drop(a, m.g, d * 0.126, 0.036, 0, 0.02, 0.03, 0.026);
        },
        spike() {
          lames(m.a, 3, 1.12);
          for (let i = 0; i < 3; i++) sweep(a, i === 1 ? m.t : m.h, [[d * 0.075, 0.06, (i - 1) * 0.062, 0.027], [d * 0.14, 0.12, (i - 1) * 0.08, 0.018], [d * (i === 1 ? 0.2 : 0.17), i === 1 ? 0.25 : 0.2, (i - 1) * 0.11 - 0.02, 0.001]], 7);
        },
        bone() {
          lames(m.l, 2, 0.98);
          peb(a, m.t, d * 0.07, 0.062, 0, 0.062, 0.05, 0.072);
          for (let z of [-0.03, 0.03]) peb(a, m.k, d * 0.12, 0.068, z, 0.016, 0.014, 0.014);
          for (let i = 0; i < 4; i++) rod(a, m.t, [d * 0.12, 0.03, (i - 1.5) * 0.02], [d * 0.13, -0.004, (i - 1.5) * 0.02], 0.007, 0.004, 5);
        },
        fur() {
          let q = seed(60 + d);
          for (let i = 0; i < 44; i++) {
            let t = (q() - 0.5) * 3.2,
              y = 0.075 - q() * 0.1;
            tuft(a, i % 3 ? m.a : m.b, [d * 0.06 * cos(t * 0.5), y, 0.085 * sin(t)], [d * (0.16 * cos(t * 0.5) + 0.01), y - 0.085 - q() * 0.03, 0.14 * sin(t)], 0.032, 0.022, 0.62);
          }
        },
        scale() {
          for (let k = 0; k < 3; k++)
            for (let i = 0; i < 8; i++) {
              let t = (i / 7 - 0.5) * 2.9;
              tuft(a, (i + k) % 2 ? m.s : m.t2, [d * (0.05 + k * 0.024) * cos(t * 0.45), 0.075 - k * 0.04, (0.075 + k * 0.012) * sin(t)], [d * (0.104 + k * 0.016) * cos(t * 0.45), 0.004 - k * 0.046, (0.116 + k * 0.008) * sin(t)], 0.036, 0.016, 0.26, 4);
            }
        },
        wing() {
          lames(m.a, 2, 1.08);
          for (let i = 0; i < 6; i++) tuft(a, i % 2 ? m.f : m.a, [d * 0.07, 0.07, 0.07 - i * 0.026], [d * (0.22 + i * 0.012), 0.2 - i * 0.012, -0.02 - i * 0.05], 0.032, 0.02, 0.28);
          drop(a, m.g, d * 0.11, 0.046, 0.03, 0.02, 0.03, 0.024);
        },
        feather() {
          for (let k = 0; k < 2; k++)
            for (let i = 0; i < 8; i++) {
              let t = (i / 7 - 0.5) * 2.6;
              tuft(a, (i + k) % 2 ? m.a : m.b, [d * 0.05, 0.08, 0.06 * sin(t)], [d * (0.15 - k * 0.02) * cos(t * 0.4), -0.04 - k * 0.07, 0.14 * sin(t)], 0.034, 0.03, 0.26, 4);
            }
          drop(a, m.g, d * 0.1, 0.07, 0, 0.018, 0.026, 0.02);
        },
        leaf() {
          for (let i = 0; i < 15; i++) {
            let t = (i / 14 - 0.5) * 2.9,
              k = i % 3;
            tuft(a, k ? m.b === m.w ? m.t : m.a : m.t, [d * 0.05, 0.08, 0.066 * sin(t)], [d * (0.17 - k * 0.018) * cos(t * 0.45), 0.03 - k * 0.05, 0.15 * sin(t)], 0.04, 0.026, 0.2, 4);
          }
        },
        crystal() {
          lames(m.a, 3, 1.1);
          for (let i = 0; i < 5; i++) drop(a, i % 2 ? m.t : m.g, d * (0.085 + 0.02 * (i % 3)), 0.1 + 0.035 * (i % 2), 0.075 - i * 0.037, 0.02, 0.066 + 0.026 * (i % 2), 0.02).rotation.z = -d * (0.35 + 0.12 * (i % 3));
        },
        dragon() {
          kinds.scale();
          for (let i = 0; i < 3; i++) sweep(a, m.h, [[d * 0.07, 0.065, (i - 1) * 0.05, 0.022], [d * 0.14, 0.12, (i - 1) * 0.066 - 0.02, 0.014], [d * 0.18, 0.21 - i * 0.02, (i - 1) * 0.08 - 0.07, 0.001]], 7);
        },
      };
      kinds[kind]?.();
    }
  }
  // ---- 膝 ----
  function legwear(j, kind, m) {
    for (let d of sides) {
      let h = j["hip" + d],
        k = j["knee" + d];
      const trousers = (mm, loose = 0) => {
        sweep(h, mm, [
          [-d * 0.006, 0.085, 0, 0.1],
          [d * 0.004, -0.04, 0.002, 0.116 + loose],
          [d * 0.01, -0.18, 0.008, 0.11 + loose * 1.5],
          [d * 0.012, -0.32, 0.01, 0.094 + loose * 1.7],
          [0, -0.46, 0.004, 0.076 + loose],
        ], 16);
        sweep(k, mm, [
          [0, 0.034, 0, 0.074 + loose],
          [0, -0.07, -0.008, 0.077 + loose],
          [0, -0.18, -0.016, 0.077 + loose * 1.3],
          [0, -0.3, -0.01, 0.06 + loose * 0.7],
          [0, -0.38, -0.004, 0.053],
        ], 14);
      };
      const guard = (mm, n = 2) => {
        peb(k, mm, 0, 0.004, 0.05, 0.078, 0.086, 0.055);
        drop(k, m.t, 0, 0.004, 0.104, 0.024, 0.042, 0.014);
        for (let i = 0; i < n; i++) rod(k, m.l, [0, -0.07 + i * 0.12, -0.006], [0, -0.094 + i * 0.12, -0.006], 0.083, 0.083, 14);
      };
      const shapes = {
        shorts() {
          m = { ...m, a: finish(0xa08a62, 8), b: finish(0x7a6644, 8) };
          sweep(h, m.a, [
            [-d * 0.006, 0.08, 0, 0.1],
            [d * 0.004, -0.05, 0.002, 0.12],
            [d * 0.012, -0.18, 0.007, 0.119],
            [d * 0.016, -0.33, 0.01, 0.106],
          ], 18);
          rod(h, m.b, [d * 0.015, -0.312, 0.01], [d * 0.016, -0.333, 0.01], 0.109, 0.1075, 18);
          for (let i = 0; i < 8; i++) {
            let a = (i / 8) * TAU;
            rod(h, m.b, [d * 0.016 + 0.104 * sin(a), -0.326, 0.01 + 0.104 * cos(a)], [d * 0.016 + 0.107 * sin(a + 0.1), -0.348 - 0.008 * (i % 2), 0.01 + 0.107 * cos(a + 0.1)], 0.005, 0.001, 4);
          }
        },
        leather() {
          trousers(m.b2);
          guard(m.l);
          for (let i = 0; i < 2; i++) rod(h, m.l, [d * 0.012, -0.16 - i * 0.04, 0.008], [d * 0.013, -0.185 - i * 0.04, 0.009], 0.117 - i * 0.004, 0.115 - i * 0.004, 16);
        },
        plate() {
          trousers(m.k2);
          for (let i = 0; i < 3; i++)
            grid(h, m.a, 12, 4, (u, v) => {
              let a = (u - 0.5) * 3.7 + d * 0.3,
                w = 0.128 - i * 0.011;
              return [d * 0.008 + w * sin(a), -0.07 - i * 0.105 - v * 0.125, 0.006 + w * cos(a) * 1.04];
            });
          peb(k, m.a, 0, 0.006, 0.048, 0.084, 0.092, 0.06);
          tuft(k, m.t, [0, 0.0, 0.1], [0, 0.084, 0.126], 0.03, 0, 0.5);
          drop(k, m.t, d * 0.085, 0.004, 0.02, 0.018, 0.05, 0.05);
          grid(k, m.a, 14, 6, (u, v) => {
            let a = (u - 0.5) * 4.6,
              w = lerp(0.089, 0.067, v) + 0.01 * sin(v * PI);
            return [w * sin(a), -0.05 - v * 0.27, w * cos(a) * 1.06 - 0.008 + 0.006 * Math.pow(Math.max(0, cos(a)), 8)];
          });
          sweep(k, m.t, [[0, -0.05, 0.094, 0.008], [0, -0.18, 0.096, 0.009], [0, -0.31, 0.068, 0.005]], 5);
        },
        scale() {
          trousers(m.b2);
          for (let q = 0; q < 4; q++)
            for (let i = 0; i < 8; i++) {
              let a = (i / 7 - 0.5) * 3 + d * 0.25 + (q % 2) * 0.16,
                w = 0.122 - q * 0.008;
              tuft(h, (i + q) % 2 ? m.s : m.t2, [d * 0.008 + w * sin(a), -0.05 - q * 0.075, 0.006 + w * cos(a)], [d * 0.01 + (w + 0.012) * sin(a), -0.145 - q * 0.075, 0.008 + (w + 0.012) * cos(a)], 0.036, 0, 0.24, 4);
            }
          guard(m.s, 1);
          for (let q = 0; q < 3; q++)
            for (let i = 0; i < 6; i++) {
              let a = (i / 5 - 0.5) * 2.6 + (q % 2) * 0.16,
                w = 0.084 - q * 0.005;
              tuft(k, (i + q) % 2 ? m.s : m.t2, [w * sin(a), -0.08 - q * 0.075, w * cos(a) - 0.01], [(w + 0.01) * sin(a), -0.175 - q * 0.075, (w + 0.01) * cos(a) - 0.01], 0.032, 0, 0.24, 4);
            }
        },
        robe() {
          trousers(m.b2, 0.004);
          for (let i = 0; i < 3; i++) rod(k, m.t, [0, -0.1 - i * 0.08, -0.012], [0, -0.112 - i * 0.08, -0.012], 0.084 - i * 0.004, 0.083 - i * 0.004, 14);
          drop(k, m.g, 0, 0.0, 0.082, 0.014, 0.024, 0.01);
        },
        royal() {
          trousers(m.a);
          sweep(h, m.t, [[d * 0.112, 0.02, 0.01, 0.009], [d * 0.126, -0.18, 0.012, 0.009], [d * 0.096, -0.42, 0.01, 0.007]], 5);
          guard(m.t, 1);
          drop(k, m.g, 0, 0.004, 0.112, 0.013, 0.022, 0.01);
        },
        fur() {
          trousers(m.l);
          let q = seed(30 + d);
          for (let i = 0; i < 46; i++) {
            let a = q() * TAU,
              y = -0.02 - q() * 0.15;
            tuft(k, i % 3 ? m.a : m.b, [0.07 * sin(a), y, 0.07 * cos(a)], [0.108 * sin(a), y - 0.075, 0.108 * cos(a)], 0.026, 0.008, 0.6);
          }
          guard(m.h, 0);
        },
        baggy() {
          trousers(m.b, 0.036);
          rod(k, m.t, [0, -0.32, -0.008], [0, -0.345, -0.007], 0.085, 0.078, 16);
          ringAt(h, m.a, -0.02, 0.15, 0.15, 0.012, 18, 0);
        },
        wrap() {
          trousers(m.a, 0.008);
          for (let i = 0; i < 6; i++) {
            let o = rod(k, i % 2 ? m.b : m.f2, [0, -0.1 - i * 0.042, -0.014], [0, -0.136 - i * 0.042, -0.013], 0.083 - i * 0.004, 0.081 - i * 0.004, 14);
            o.rotation.z += (i % 2 ? 1 : -1) * 0.08;
          }
          guard(m.b, 0);
        },
        bark() {
          trousers(m.l);
          guard(m.w, 1);
          for (let i = 0; i < 9; i++) {
            let a = (i / 8 - 0.5) * 4;
            sweep(k, i % 3 ? m.w : m.t, [[0.084 * sin(a), -0.05, 0.084 * cos(a) - 0.006, 0.014], [0.092 * sin(a + 0.1), -0.17, 0.094 * cos(a) - 0.012, 0.017], [0.07 * sin(a), -0.32, 0.072 * cos(a) - 0.008, 0.008]], 5);
            sweep(h, m.w, [[d * 0.008 + 0.122 * sin(a), -0.06, 0.122 * cos(a), 0.016], [d * 0.01 + 0.124 * sin(a + 0.1), -0.2, 0.126 * cos(a), 0.018], [d * 0.01 + 0.1 * sin(a), -0.36, 0.1 * cos(a), 0.01]], 5);
          }
        },
      };
      shapes[kind]?.();
    }
  }
  // ---- 靴 ----
  function footwear(j, kind, m) {
    for (let d of sides) {
      let k = j["knee" + d],
        f = j["foot" + d];
      const shoe = (mm, sole = m.k, w = 1) => {
        sweep(f, mm, [
          [0, 0.03, -0.034, 0.054 * w, 0.056],
          [0, -0.012, -0.036, 0.06 * w, 0.062],
          [0, -0.022, 0.03, 0.062 * w, 0.052],
          [0, -0.034, 0.1, 0.062 * w, 0.04],
          [0, -0.044, 0.152, 0.05 * w, 0.029],
          [0, -0.05, 0.178, 0.018, 0.014],
        ], 14);
        sweep(f, sole, [
          [0, -0.066, -0.094, 0.034 * w, 0.01],
          [0, -0.066, -0.05, 0.058 * w, 0.013],
          [0, -0.066, 0.06, 0.062 * w, 0.012],
          [0, -0.066, 0.14, 0.056 * w, 0.011],
          [0, -0.064, 0.186, 0.016, 0.008],
        ], 10);
      };
      const shaft = (mm, top = -0.17, w = 1) =>
        sweep(k, mm, [
          [0, -0.425, -0.012, 0.058 * w, 0.064],
          [0, -0.36, -0.012, 0.06 * w, 0.064],
          [0, -0.28, -0.016, 0.073 * w, 0.077],
          [0, top, -0.018, 0.088 * w, 0.092],
        ], 14);
      const shapes = {
        sandal() {
          sweep(f, m.t, [
            [0, -0.066, -0.09, 0.03, 0.009],
            [0, -0.066, -0.04, 0.05, 0.011],
            [0, -0.066, 0.06, 0.052, 0.01],
            [0, -0.066, 0.13, 0.05, 0.01],
            [0, -0.066, 0.168, 0.02, 0.007],
          ], 10);
          for (let e of sides) sweep(f, m.b, [[0.008 * e, -0.045, 0.14, 0.006], [e * 0.034, -0.02, 0.07, 0.007], [e * 0.047, -0.036, 0.01, 0.007], [e * 0.04, -0.055, -0.03, 0.006]], 5);
          sweep(f, m.b, [[-0.044, 0.004, -0.03, 0.007], [0, 0.012, 0.026, 0.008], [0.044, 0.004, -0.03, 0.007], [0, 0.0, -0.08, 0.007], [-0.044, 0.004, -0.03, 0.007]], 5);
          for (let i = 0; i < 3; i++) {
            let o = rod(k, m.b, [0, -0.3 - i * 0.04, -0.008], [0, -0.308 - i * 0.04, -0.008], 0.05 - i * 0.002, 0.05 - i * 0.002, 12);
            o.rotation.z += (i % 2 ? 1 : -1) * 0.16;
          }
        },
        leather() {
          shaft(m.l);
          shoe(m.l);
          rod(k, m.b, [0, -0.17, -0.018], [0, -0.205, -0.018], 0.094, 0.09, 14);
          for (let i = 0; i < 2; i++) {
            rod(k, m.k, [0, -0.27 - i * 0.08, -0.014], [0, -0.288 - i * 0.08, -0.014], 0.079 - i * 0.012, 0.077 - i * 0.012, 14);
            box(k, m.t, d * (0.074 - i * 0.01), -0.279 - i * 0.08, 0.018, 0.014, 0.026, 0.03);
          }
        },
        plate() {
          shaft(m.k2, -0.2);
          shoe(m.a);
          for (let i = 0; i < 4; i++) sweep(f, i % 2 ? m.b2 : m.a, [[-0.062, -0.04, 0.02 + i * 0.037, 0.012, 0.018], [0, 0.026 - i * 0.015, 0.03 + i * 0.037, 0.014, 0.022], [0.062, -0.04, 0.02 + i * 0.037, 0.012, 0.018]], 6);
          rod(k, m.t, [0, -0.34, -0.012], [0, -0.365, -0.012], 0.072, 0.074, 14);
          grid(k, m.a, 10, 4, (u, v) => {
            let a = (u - 0.5) * 3.6,
              w = 0.074;
            return [w * sin(a), -0.31 - v * 0.1, w * cos(a) * 1.08 - 0.01 + 0.012 * v];
          });
        },
        fur() {
          shaft(m.l, -0.19);
          shoe(m.l, m.k, 1.06);
          let q = seed(90 + d);
          for (let i = 0; i < 40; i++) {
            let a = q() * TAU,
              y = -0.18 - q() * 0.12;
            tuft(k, i % 3 ? m.a : m.b, [0.072 * sin(a), y, 0.072 * cos(a) - 0.016], [0.106 * sin(a), y - 0.07, 0.106 * cos(a) - 0.016], 0.024, 0.008, 0.6);
          }
          for (let i = 0; i < 2; i++) rod(k, m.b, [0, -0.33 - i * 0.04, -0.012], [0, -0.345 - i * 0.04, -0.012], 0.068, 0.067, 12);
        },
        wing() {
          shapes.leather();
          for (let i = 0; i < 5; i++) tuft(f, i % 2 ? m.f : m.a, [d * 0.056, 0.02, -0.03], [d * (0.1 + i * 0.008), 0.11 - i * 0.026, -0.14 - i * 0.012], 0.022, 0.016, 0.28);
          drop(f, m.g, d * 0.062, 0.012, 0, 0.014, 0.02, 0.018);
        },
        pointed() {
          shaft(m.b, -0.25, 0.92);
          shoe(m.b);
          sweep(f, m.b, [[0, -0.045, 0.15, 0.036, 0.024], [0, -0.034, 0.205, 0.02, 0.016], [0, 0.005, 0.232, 0.01], [0, 0.03, 0.215, 0.002]], 8);
          rod(k, m.t, [0, -0.25, -0.018], [0, -0.272, -0.018], 0.082, 0.08, 14);
          peb(f, m.t, 0, 0.034, 0.212, 0.01, 0.01, 0.01);
        },
        wrap() {
          for (let i = 0; i < 4; i++) {
            let o = rod(k, i % 2 ? m.b : m.a, [0, -0.28 - i * 0.034, -0.01], [0, -0.31 - i * 0.034, -0.01], 0.062 - i * 0.003, 0.06 - i * 0.003, 12);
            o.rotation.z += (i % 2 ? 1 : -1) * 0.1;
          }
          shoe(m.b, m.k, 0.92);
        },
        claw() {
          shapes.plate();
          for (let i = -1; i < 2; i++) sweep(f, m.h, [[i * 0.032, -0.036, 0.15, 0.015], [i * 0.038, -0.038, 0.2, 0.01], [i * 0.04, -0.064, 0.232, 0.001]], 6);
        },
        scale() {
          shapes.leather();
          for (let q = 0; q < 3; q++) for (let i = 0; i < 5; i++) tuft(f, (i + q) % 2 ? m.s : m.t2, [(i - 2) * 0.022, 0.02 - q * 0.016 - Math.abs(i - 2) * 0.012, 0.03 + q * 0.036], [(i - 2) * 0.026, -0.004 - q * 0.014 - Math.abs(i - 2) * 0.014, 0.084 + q * 0.036], 0.02, 0, 0.24, 4);
        },
        bark() {
          shaft(m.w, -0.2);
          shoe(m.w);
          for (let i = 0; i < 6; i++) tuft(k, m.t, [0.07 * sin(i * 1.05), -0.21, 0.07 * cos(i * 1.05)], [0.12 * sin(i * 1.05), -0.16, 0.12 * cos(i * 1.05)], 0.03, 0.01, 0.2, 4);
        },
      };
      shapes[kind]?.();
    }
  }
  // ---- 装飾 ----
  function charm(j, code, rank, m, z) {
    let r = j.rig;
    for (let d of sides) sweep(r, code ? m.t : m.b, [[d * 0.076, 0.545, 0.05, 0.004], [d * 0.07, 0.48, z - 0.04, 0.004], [d * 0.034, 0.42, z - 0.006, 0.004], [0, 0.39, z + 0.008, 0.004]], 5);
    if (!code) {
      peb(r, m.b, 0, 0.372, z + 0.012, 0.018, 0.022, 0.009);
      return;
    }
    if(code===136){
      halo(r,m.t,0,.35,-.224,.196,.008,32);
      for(let i=0;i<8;i++){let a=TAU*i/8;drop(r,i%2?m.t:m.g,.165*sin(a),.35+.165*cos(a),-.24,.026,.085,.015).rotation.z=-a}
      drop(r,m.g,0,.35,-.236,.079,.108,.032);
    }
    let k = 0.82 + rank * 0.12;
    halo(r, m.t, 0, 0.366, z + 0.012, 0.024 * k, 0.005, 18);
    drop(r, m.g, 0, 0.366, z + 0.016, 0.017 * k, 0.024 * k, 0.012);
    if (rank > 1) for (let i = 0; i < 6; i++) {
      let a = (i / 6) * TAU;
      drop(r, m.t, 0.037 * k * sin(a), 0.366 + 0.037 * k * cos(a), z + 0.011, 0.005, 0.012, 0.005).rotation.z = -a;
    }
    if (rank > 2) for (let d of sides) {
      drop(r, m.g, d * 0.05, 0.44, z - 0.012, 0.008, 0.013, 0.007);
      ringAt(j["elbow" + d], m.t, -0.262, 0.046, 0.042, 0.007, 16, 0.022);
    }
    if (rank > 3) for (let d of sides) drop(j.head, m.g, d * 0.116, -0.05, 0.004, 0.008, 0.022, 0.008);
  }
  // 体に固定した翼。外套の代わりに背負う。
  function backWings(j, kind, m) {
    let r = j.rig;
    for (let d of sides) {
      if (kind === "wings") {
        let tips = [[0.62, 0.62], [0.7, 0.3], [0.58, 0.02], [0.36, -0.16]];
        sweep(r, m.k, [[d * 0.07, 0.36, -0.15, 0.022], [d * 0.24, 0.56, -0.26, 0.02], [d * 0.4, 0.72, -0.34, 0.016]], 7);
        tips.forEach(([x, y]) => sweep(r, m.k, [[d * 0.4, 0.72, -0.34, 0.013], [d * lerp(0.4, x, 0.6), lerp(0.72, y, 0.5), -0.37, 0.009], [d * x, y, -0.4, 0.002]], 5));
        for (let i = 0; i < 4; i++) {
          let a = tips[i],
            b = tips[i + 1] || [0.08, 0.22];
          grid(r, m.b, 6, 6, (u, v) => {
            let x = lerp(lerp(0.4, a[0], v), lerp(i === 3 ? lerp(0.4, 0.1, v) : 0.4, b[0], v), u),
              y = lerp(lerp(0.72, a[1], v), lerp(i === 3 ? lerp(0.72, 0.34, v) : 0.72, b[1], v), u);
            return [d * x, y + 0.06 * sin(PI * u) * v, -0.36 - 0.05 * v - 0.03 * sin(PI * u)];
          });
        }
      } else
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < 9 - k; i++) {
            let t = i / 9;
            tuft(r, (i + k) % 3 ? m.a : k ? m.b : m.f, [d * (0.08 + t * 0.3), 0.4 + t * 0.22 - k * 0.03, -0.17 - t * 0.12 - k * 0.012], [d * (0.16 + t * (0.6 - k * 0.12)), 0.12 + t * (0.56 - k * 0.1) - k * 0.07, -0.26 - t * 0.12 - k * 0.012], 0.044 - k * 0.006, 0.05, 0.2, 5);
          }
    }
  }
  // ---- 武器 ----
  // 専用武器だけに付く飾り
  const weaponMolds = new Map();
  function weaponMold(type, code, rank) {
    let key = [type, code, rank].join();
    if (weaponMolds.has(key)) return weaponMolds.get(key);
    let root = new T.Group(),
      g = group(root),
      s = tierLook(code,0,rank),
      signature = code >= 80 && code<120 ? signatures[code - 80] : null,
      wooden = [0,2,49].includes(Herald152.unpack(code).base),
      body = wooden ? finish(code===0?0xbb7437:0x774322, 10) : finish(tinted(signature ? signature.c[0] : s[6], 0xdfe6ee, signature ? 0.06 : 0.44), 2),
      trim = wooden ? finish(0x78441d, 10) : finish(rank > 1 || signature ? (signature ? signature.c[1] : tinted(s[8], 0xe0a84a, 0.5)) : 0x7d7468, 2),
      grip = finish(wooden ? 0x6e4b2c : signature ? signature.c[2] : tinted(s[7], 0x3a241a, 0.5), 1),
      pole = finish(wooden ? 0x8a6238 : signature ? signature.c[2] : tinted(s[7], 0x6b4628, 0.6), 6),
      gemC = signature ? signature.c[3] : s[9],
      stoneG = wooden ? trim : glow(gemC),
      shine = new T.Group(),
      k = signature ? 1.12 : code===0?1:[.90,.955,1,1.045,1.08][rank];
    const blade = (len, w, z) => {
      if(!wooden)return;
      sweep(g,body,[[0,0,z,.021,w],[0,0,z+len*.82,.017,w*.73],[0,0,z+len,.002,.003]],8);
    };
    const guard = (w, z) => {
      for (let d of sides) sweep(g, trim, [[0, 0, z, 0.024], [0, d * w * 0.6, z + 0.01, 0.018], [0, d * w, z + (rank > 1 ? 0.05 : 0.006), rank > 1 ? 0.006 : 0.013]], 6);
      if (rank > 1 || signature) drop(g, stoneG, 0.024, 0, z, 0.012, 0.024, 0.026);
      if (rank > 1 || signature) drop(g, stoneG, -0.024, 0, z, 0.012, 0.024, 0.026);
    };
    const orbit = (z, r) => {
      if (wooden || type===0 || type===6 || (rank < 4 && !signature)) return;
      let t = halo(g, trim, 0, 0, z, r, 0.0055, 26);
      t.rotation.y = 0.5;
      for (let i = 0; i < 4; i++) drop(g, stoneG, r * 1.1 * cos(i * HALF + 0.4), r * 1.1 * sin(i * HALF + 0.4), z, 0.013, 0.013, 0.034);
    };
    if(signature&&[0,1,2,3,4,6].includes(type)){
      // 専用の刃・柄・弓幹は Relics144 の型で作る。
    }else if(Herald152.unpack(code).axe){
      rod(g,pole,[0,0,-.3],[0,0,.86],.03,.042,10);
      for(let i=0;i<9;i++)rod(g,grip,[0,0,-.2+i*.04],[0,0,-.171+i*.04],.038,.038,9);
      for(let k=0;k<4;k++)rod(g,trim,[0,0,.287+k*.077],[0,0,.303+k*.077],.043,.042,10);
      rod(g,trim,[0,0,.84],[0,0,1.028],.056,.002,6);
    }else if(type===0&&wooden){
      rod(g,grip,[0,0,-.16],[0,0,.116],.026,.025,10);
      for(let i=0;i<7;i++)rod(g,body,[0,0,-.106+.031*i],[0,0,-.091+.031*i],.027,.027,9);
      oval(g,trim,0,0,-.18,.039,.04,.045);
      box(g,trim,0,0,.124,.068,.304,.064);
      for(let d of sides)oval(g,body,0,d*.143,.124,.034,.035,.033);
      sweep(g,body,[[0,0,.15,.02,.059],[0,0,.78,.019,.052],[0,0,.924,.016,.041],[0,0,.984,.009,.016],[0,0,.996,.004,.002]],8);
      for(let d of sides)rod(g,trim,[d*.02,0,.153],[d*.018,0,.81],.003,.002,5);
    }else     if (type === 0) {
      rod(g, grip, [0, 0, -0.17], [0, 0, 0.13], 0.022, 0.02);
      oval(g, trim, 0, 0, -0.19, 0.032, 0.032, 0.032);
      guard(0.12 + rank * 0.012, 0.135);
      blade(0.86 + rank * 0.03, 0.054 + rank * 0.003, 0.14);
      orbit(0.24, 0.1);
    } else if (type === 1 || type === 4) {
      rod(g, pole, [0, 0, -0.75], [0, 0, 0.7], 0.021, 0.027);
      rod(g, trim, [0, 0, -0.78], [0, 0, -0.7], 0.03, 0.026);
      for (let i = 0; i < 1 + rank; i++) rod(g, trim, [0, 0, 0.3 + i * 0.07], [0, 0, 0.325 + i * 0.07], 0.031, 0.031);
      if (type === 1) {
        if (wooden) oval(g, grip, 0, 0, 0.78, 0.055, 0.055, 0.09);
        else part(shine, gems, stoneG, 0, 0, 0.88, 0.075 + rank * 0.006, 0.075 + rank * 0.006, 0.13 + rank * 0.01);
        for (let i = 0; i < 4; i++) {
          let a = i * HALF + 0.4;
          sweep(g, wooden ? pole : trim, [[cos(a) * 0.02, sin(a) * 0.02, 0.66, 0.015], [cos(a) * 0.1, sin(a) * 0.1, 0.78, 0.014], [cos(a) * 0.11, sin(a) * 0.11, 0.92, 0.01], [cos(a) * 0.05, sin(a) * 0.05, 1.02 + rank * 0.02, 0.002]], 6);
        }
      } else {
        let t = halo(g, trim, 0, 0, 0.88, 0.125 + rank * 0.008, 0.016, 28);
        t.rotation.y = HALF;
        for (let i = 0; i < 8; i++) {
          let a = (i * PI) / 4;
          tuft(g, trim, [0, sin(a) * 0.13, 0.88 + cos(a) * 0.13], [0, sin(a) * (0.17 + rank * 0.012), 0.88 + cos(a) * (0.17 + rank * 0.012)], 0.014, 0, 0.5);
        }
        oval(shine, stoneG, 0, 0, 0.88, 0.052, 0.052, 0.052);
        if (rank > 2) for (let d of sides) for (let i = 0; i < 3; i++) tuft(g, body, [0, d * 0.04, 0.72], [0, d * (0.2 - i * 0.03), 0.8 - i * 0.05], 0.03, 0.02, 0.3);
      }
      orbit(0.88, 0.2);
    } else if (type === 2) {
      rod(g, grip, [0, 0, -0.12], [0, 0, 0.09], 0.02);
      guard(0.065 + rank * 0.006, 0.095);
      oval(g, trim, 0, 0, -0.13, 0.024, 0.024, 0.024);
      let len = 0.4 + rank * 0.02,
        b = sweep(g, body, [[0, 0, 0.1, 0.012, 0.042], [0, 0.008, 0.1 + len * 0.4, 0.011, 0.044], [0, 0.03, 0.1 + len * 0.75, 0.008, 0.03], [0, 0.075, 0.1 + len, 0.001, 0.002]], 8);
      if (!wooden) sweep(shine, stoneG, [[0, 0, 0.12, 0.015, 0.008], [0, 0.01, 0.1 + len * 0.45, 0.014, 0.008], [0, 0.034, 0.1 + len * 0.78, 0.008, 0.004]], 6);
      orbit(0.16, 0.07);
    } else if (type === 3) {
      for (let d of sides) {
        sweep(g, wooden ? pole : body, [[0, 0, 0.05, 0.023], [0, d * 0.2, 0.04, 0.022], [0, d * 0.42, -0.04, 0.017], [0, d * 0.6, -0.17, 0.011], [0, d * 0.66, -0.12 + rank * 0.004, 0.004]], 7);
        rod(g, rawhide, [0, d * 0.62, -0.17], [0, 0, -0.24], 0.0045);
        if (rank > 0) for (let i = 0; i < rank + 1; i++) rod(g, trim, [0, d * (0.12 + i * 0.1), 0.042 - i * i * 0.01], [0, d * (0.14 + i * 0.1), 0.04 - i * i * 0.011], 0.027, 0.027);
        if (rank > 2 || signature) for (let i = 0; i < 4; i++) tuft(g, i % 2 ? trim : body, [0, d * (0.2 + i * 0.07), 0.03 - i * 0.02], [0, d * (0.26 + i * 0.09), 0.13 - i * 0.02], 0.02, 0.01, 0.3);
      }
      rod(g, grip, [0, -0.07, 0.05], [0, 0.07, 0.05], 0.028, 0.028);
      oval(shine, stoneG, 0, 0, 0.08, 0.026, 0.044, 0.018);
    } else if (type === 5) {
      oval(g, body, 0, 0, 0.0, 0.082, 0.094, 0.1);
      rod(g, body, [0, 0.02, -0.1], [0, 0.01, 0.0], 0.074, 0.084, 12);
      for (let i = 0; i < 4; i++) oval(g, trim, (i - 1.5) * 0.034, 0.01, 0.092, 0.018, 0.026, 0.02);
      if (!wooden) for (let i = 0; i < 3; i++) sweep(g, body, [[(i - 1) * 0.045, 0.03, 0.08, 0.018], [(i - 1) * 0.05, 0.045, 0.18, 0.014], [(i - 1) * 0.054, 0.02, 0.26 + rank * 0.016, 0.001]], 6);
      oval(shine, stoneG, 0, 0.086, 0.0, 0.028, 0.024, 0.034);
      orbit(0.04, 0.14);
    } else if (type === 6) {
      rod(g, pole, [0, 0, -0.85], [0, 0, 0.94], 0.021);
      rod(g, trim, [0, 0, -0.92], [0, 0, -0.82], 0.004, 0.028);
      for (let i = 0; i < 2 + rank; i++) rod(g, trim, [0, 0, 0.6 + i * 0.06], [0, 0, 0.62 + i * 0.06], 0.027, 0.027);
      blade(0.36 + rank * 0.03, 0.062 + rank * 0.004, 0.95);
      for (let d of sides) sweep(g, rank > 1 ? trim : body, [[0, 0, 0.94, 0.022], [0, d * 0.11, 0.98, 0.018], [0, d * (0.15 + rank * 0.01), 1.09 + rank * 0.012, 0.002]], 6);
      if (rank > 1) drop(shine, stoneG, 0.02, 0, 0.95, 0.012, 0.022, 0.03);
      if (rank > 0) for (let i = 0; i < 6; i++) tuft(g, finish(s[7], 8), [0, 0, 0.88], [0.05 * cos(i), 0.05 * sin(i), 0.7], 0.014, 0, 0.6);
      orbit(1.02, 0.15);
    } else if (type === 7) {
      let cover = finish(signature ? signature.c[0] : wooden ? 0x8a6238 : s[6], 1);
      for (let d of sides) {
        let p = box(g, cover, d * 0.085, 0.034, 0.1, 0.17, 0.018, 0.25);
        p.rotation.z = d * 0.2;
        for (let i = 0; i < 3; i++) box(g, rawhide, d * (0.078 - i * 0.004), 0.052 + i * 0.009, 0.1, 0.15 - i * 0.012, 0.008, 0.225).rotation.z = d * (0.2 + i * 0.05);
        for (let e of sides) box(g, trim, d * 0.158, 0.05, 0.1 + e * 0.11, 0.036, 0.024, 0.036).rotation.z = d * 0.2;
      }
      rod(g, cover, [0, 0.02, -0.025], [0, 0.02, 0.225], 0.02, 0.02, 10);
      if (!wooden) part(shine, gems, stoneG, 0, 0.24 + rank * 0.012, 0.1, 0.045 + rank * 0.005, 0.08 + rank * 0.008, 0.045 + rank * 0.005);
      if (rank > 2 || signature) for (let i = 0; i < 6; i++) drop(shine, stoneG, 0.13 * cos(i * 1.047), 0.2, 0.1 + 0.13 * sin(i * 1.047), 0.01, 0.024, 0.01);
    } else if (type === 8) {
      rod(g, pole, [0, 0, -0.25], [0, 0, 0.62], 0.024);
      rod(g, trim, [0, 0, -0.28], [0, 0, -0.22], 0.03, 0.03);
      box(g, body, 0, 0, 0.66, 0.14, 0.36 + rank * 0.016, 0.16);
      for (let d of sides) {
        box(g, trim, 0, d * 0.19, 0.66, 0.17, 0.04, 0.19);
        if (rank > 1) drop(g, trim, 0, d * 0.24, 0.66, 0.05, 0.06, 0.06);
      }
      if (!wooden) oval(shine, stoneG, 0, 0, 0.75, 0.044, 0.044, 0.03);
      orbit(0.66, 0.26);
    } else {
      for (let d of sides) sweep(g, wooden ? pole : trim, [[0, d * 0.05, -0.12, 0.026], [0, d * 0.17, -0.02, 0.022], [0, d * 0.16, 0.16, 0.017], [0, d * 0.22, 0.32, 0.015], [0, d * 0.28, 0.36, 0.006]], 7);
      rod(g, wooden ? pole : trim, [0, -0.2, 0.31], [0, 0.2, 0.31], 0.013);
      for (let i = 0; i < 6; i++) rod(shine, stoneG, [0, (i - 2.5) * 0.034, -0.09], [0, (i - 2.5) * 0.056, 0.31], 0.0026);
      oval(g, grip, 0, 0, -0.11, 0.045, 0.12, 0.045);
      if (rank > 2 || signature) for (let d of sides) for (let i = 0; i < 4; i++) tuft(g, body, [0, d * 0.17, 0.02 + i * 0.06], [0, d * (0.25 + i * 0.01), 0.08 + i * 0.07], 0.02, 0.01, 0.3);
    }
    if(signature)Relics144.forge(g,shine,signature,body,trim,grip,pole,stoneG);
    else Regalia.weapon(g,type,code,rank,s,wooden);
    let width11=wooden&&code===0?1:[.84,.96,1,1.14,1.22][rank];
    if(type===3)width11=1;
    g.scale.set(k,k*width11,k);
    // 大きさを焼き込んでから、光る部分だけを別にする
    let solid = group(root),
      light = group(root);
    lift(solid, Object.assign(g));
    shine.scale.copy(g.scale);
    root.add(shine);
    lift(light, shine);
    bake(root);
    let out = { solid: null, glow: [] };
    for (let m of [...solid.children, ...light.children]) {
      if (m.material === glowMat) out.glow.push(m.geometry);
      else out.solid = out.solid ? mergeGeometries([out.solid, m.geometry]) : m.geometry;
    }
    out.glow = out.glow.length ? mergeGeometries(out.glow) : null;
    if (weaponMolds.size > (low ? 25 : 48)) {
      let [k0, old] = weaponMolds.entries().next().value;
      old.solid?.dispose();
      old.glow?.dispose();
      weaponMolds.delete(k0);
    }
    weaponMolds.set(key, out);
    return out;
  }
  // ---- 組み立て ----
  function paints(s) {
    let [main, second, trim, stone2] = s.slice(6);
    return {
      a: finish(main, 8),
      b: finish(second, 8),
      t: finish(trim, 2),
      g: glow(stone2),
      l: finish(tinted(second, 0x5a3622, 0.55), 1),
      k: finish(0x1d1719, 1),
      k2: finish(tinted(second, 0x1b1d26, 0.5), 8),
      b2: finish(tinted(second, main, 0.25), 8),
      f: finish(tinted(trim, 0xffffff, 0.55), 0),
      f2: finish(0xd6c6a6, 8),
      h: finish(tinted(main, 0xe8dcc0, 0.62), 0),
      s: finish(main, 5),
      t2: finish(tinted(main, trim, 0.36), 5),
      w: finish(main, 6),
      r: finish(tinted(0x8c2330, second, 0.2), 8),
      gold2: finish(trim, 7),
    };
  }
  const metalForms = ["plate", "royal", "helm", "wing", "horn", "visor", "crest", "crown", "claw", "dragon", "flame", "abyss", "gold", "spike", "crystal"],
    furForms = ["fur", "wolf", "fluff"],
    scaleForms = ["cobra"];
  // 形に合わせて主色の材質を選ぶ。
  function paintFor(s, form2) {
    let p = { ...paints(s) };
    if(form2==="bark"){p.a=finish(s[6],10);p.b2=finish(s[7],10);p.t=finish(s[8],10);return p}
    if (metalForms.includes(form2)) {
      p.a = finish(s[6], 2);
      p.b2 = finish(tinted(s[6], 0x10131c, 0.34), 2);
    } else if (furForms.includes(form2)) {
      p.a = finish(s[6], 3);
      p.b = finish(tinted(s[6], s[7], 0.6), 3);
    } else if (scaleForms.includes(form2)) p.a = p.s;
    else if (["jerkin", "leather", "cap", "horncap", "bone", "leaf"].includes(form2)) {
      p.a = finish(s[6], form2 === "leaf" ? 8 : 1);
      p.b = finish(s[7], 1);
    }
    return p;
  }
  function pieces(fit) {
    if(typeof fit==="string")fit=parseFit(fit);
    let {gear,skin,hair,tint,custom:v}=fit,list=[];
    if(v?.[15])gear=gear.map((g,i)=>i===1?[0,0]:g);
    let st=gear.map(([code,r],i)=>fit.clothed?styleOf(code,i):tierLook(code,i,r));
    if(v)Looks153.dye(st,gear,v);
    const headKind=v?.[15]?"":st[1][0],chest=st[2][1];
    let bare = {
      arms: !["plate", "scale", "robe", "royal", "bark"].includes(chest),
      legs: st[3][3] === "shorts",
      feet: st[4][4] === "sandal",
    };
    if (fit.clothed) bare = { arms: true, legs: false, feet: false };
    list.push(
      mold(["body", skin, +!!fit.lady, +bare.arms, +bare.legs, +bare.feet].join(), (j) => flesh(j, skins[skin], fit.lady, bare)),
    );
    const features=v?[3,4,5,6,8,9,10,12,13,14].map(i=>v[i]):[];
    list.push(mold(["face",tint,skin,+!!fit.lady,+!!fit.old,...features].join(),j=>{
      Sculpt.face(j.head,finish(skins[skin],9),"person",{helm:"full",lady:fit.lady,brow:hairs[tint],custom:v});
      if(v)Looks153.details(j.head,v,beard);
    }));
    list.push(mold(["hair",hair,tint,helmCover[headKind]||"",v?.[19]||0].join(),j=>
      locks(j.head,hair,hairs[tint],helmCover[headKind]||"",v?.[19])));
    const named = (i, forms, fn) =>
      list.push(mold([i, ...forms, ...st[i].slice(6)].join(), (j) => fn(j, forms, paintFor(st[i], forms[0]))));
    if (headKind) named(1, [headKind], (j, [k], m) => headgear(j, k, m));
    named(2, [chest], (j, [k], m) => chestwear(j, k, m));
    if (st[2][2]) named(2, [st[2][2], "肩"], (j, [k], m) => shoulders(j, k, m));
    if (["wings", "feathers"].includes(st[2][5])) named(2, [st[2][5], "翼"], (j, [k], m) => backWings(j, k, m));
    named(3, [st[3][3]], (j, [k], m) => legwear(j, k, m));
    named(4, [st[4][4]], (j, [k], m) => footwear(j, k, m));
    // 鍛造品には石留めを付ける。各部位が別のランクでも、選んだ石の色を保つ。
    for(let i=1;i<5;i++){
      let [code,rank]=gear[i];
      if(code<120||code>125)continue;
      list.push(mold(["inlay",i,code,rank].join(), j=>{
        const m=paints(st[i]);
        function bezel(node,x,y,z,r){
          halo(node,m.t,x,y,z,r,.004,16);
          drop(node,m.g,x,y,z+.004,r*.67,r*1.12,r*.49);
          for(let side of sides)tuft(node,m.t,[x+side*.008,y-r,z],[x+side*r*1.55,y+.021,z],.009,.001,.57)
        }
        if(i===1)bezel(j.head,0,.105,.156,.021);
        for(let d of sides){
         if(i===2){
           bezel(j.rig,d*.153,.443,.153,.029);
           for(let a=0;a<rank;a++)drop(j["arm"+d],m.g,d*.104,-.025-a*.033,.044,.012,.021,.013)
         }
         if(i===3)bezel(j["knee"+d],0,-.044,.114,.024);
         if(i===4)bezel(j["foot"+d],0,.032,.112,.018);
        }
      }))
    }
    // 装飾の型は部位・外見番号・レア度で共有する。武器は weaponMold へ。
    for(let i=1;i<6;i++){
      let [code,grade]=gear[i];
      if(code)list.push(mold(["relief10",i,code,grade,!!low].join(),j=>Regalia.armor(j,i,code,grade,st[i])));
    }
    let z = depth[chest] || 0.18,
      [code, rank] = gear[5];
    list.push(mold(["charm", code, rank, z].join(), (j) => charm(j, code, rank, paints(st[5]), z)));
    return list;
  }
  function cloakShape(kind) {
    let cols = 30,
      rows = 26,
      g = new T.PlaneGeometry(1, 1, cols, rows),
      p = g.attributes.position,
      colors = [],
      len = kind === "short" ? 0.62 : 1;
    for (let k = 0; k < p.count; k++) {
      let u = p.getX(k) * 2,
        v = 0.5 - p.getY(k),
        fold = 0.038 * sin(12 * u + v * 0.84) + 0.013 * cos(20 * u - v),
        rag = kind === "torn" ? Math.max(0, v - 0.62) * (0.5 + 0.9 * Math.abs(sin(u * 8.3 + 0.7)) + 0.5 * noise(u * 9 + 20, 3)) * 0.7 : kind === "leafy" ? 0.1 * v * Math.abs(sin(u * 6.5)) : 0;
      p.setXYZ(
        k,
        u * (0.208 + 0.147 * v),
        -v * len * (0.985 - 0.14 * u * u + 0.045 * cos(u * 7)) + rag,
        -0.127 - 0.246 * v - 0.065 * sin(v * PI) + u * u * 0.117 + fold * (0.4 + 0.6 * v),
      );
      let x = k % (cols + 1),
        edge = kind !== "torn" && (x === 1 || x === cols - 1 || Math.floor(k / (cols + 1)) === rows - 1),
        c = new T.Color(edge ? 0xe3a34c : 0xffffff);
      if (kind === "leafy") c.multiplyScalar(0.72 + 0.36 * noise(u * 11 + 30, v * 14));
      colors.push(...c.toArray());
    }
    g.computeVertexNormals();
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    return g;
  }
  // 冒険者1人分の骨組み。形は wear で差し替える。
  function actor() {
    let root = group(scene),
      rig = group(root, 0, 0.95, 0),
      head = group(rig, 0, 0.644, 0.02),
      limbs = [],
      nodes = { rig, head };
    for (let d of sides) {
      let hip = group(root, 0.096 * d, 0.936, 0),
        knee = group(hip, 0, -0.445, 0),
        foot = group(knee, 0, -0.407, 0),
        shoulder = group(rig, 0.225 * d, 0.41, 0),
        elbow = group(shoulder, d * 0.074, -0.295, 0.019);
      Object.assign(nodes, { ["hip" + d]: hip, ["knee" + d]: knee, ["foot" + d]: foot, ["arm" + d]: shoulder, ["elbow" + d]: elbow });
      limbs.push({ d, hip, knee, foot, arm: shoulder, elbow });
    }
    let prop = group(nodes.elbow1, 0, -0.307, 0.062),
      cloak = group(rig, 0, 0.46, -0.055),
      cape = mat(0xffffff, null, { side: T.DoubleSide, vertexColors: true, bumpMap: tex.hide, bumpScale: 0.014 });
    Dawn.emblem(cape);
    mesh(cloak, cloakShape("long"), cape);
    let surface = skinMat.clone();
    surface.onBeforeCompile = (s) => Sculpt.shader(s, false);
    Object.assign(root.userData, { rig, limbs, head, player: true, prop, cloak, nodes, surface, hull: {}, cape });
    for (let n of joints) {
      let g = nodes[n],
        solid = new T.Mesh(new T.BufferGeometry(), surface),
        light = new T.Mesh(new T.BufferGeometry(), glowMat);
      solid.castShadow = solid.receiveShadow = true;
      solid.visible = light.visible = false;
      g.add(solid, light);
      root.userData.hull[n] = { solid, glow: light };
    }
    Tailor.kit(root, surface);
    return root;
  }
  function fill2(m, list) {
    let old = m.geometry;
    if (list.length) m.geometry = list.length > 1 ? mergeGeometries(list) : list[0].clone();
    m.visible = list.length > 0;
    m.userData.full = list.length > 0;
    if (list.length) old.dispose();
  }
  // 装いが変わったときだけ、関節ごとに1つの形へまとめ直す。
  function wear(o, fit) {
    let u = o.userData;
    if (u.fit === fit) return false;
    let body = fit.split(".").slice(1).join("."),
      spec = parseFit(fit);
    if (u.fitBody !== body) {
      u.fitBody = body;
      const [width,depth]=[[1,1],[.86,.9],[1.16,1.06],[1.26,1.22],[.94,.96]][spec.custom?.[7]||0];
      u.rig.scale.set(width,1,depth);
      u.head.scale.set(1/width,1,1/depth);
      for(const {hip} of u.limbs)hip.scale.set(1+(width-1)*.38,1,1+(depth-1)*.44);
      let parts = pieces(spec);
      for (let n of joints)
        for (let k of ["solid", "glow"])
          fill2(u.hull[n][k], parts.map((p) => p.parts[n]?.[k]).filter(Boolean));
      let s = tierLook(spec.gear[2][0], 2, spec.gear[2][1]),
        kind = ["wings", "feathers"].includes(s[5]) ? "" : s[5],
        mesh0 = u.cloak.children[0];
      mesh0.visible = !!kind;
      u.caped = !!kind;
      if (kind && u.capeKind !== kind) {
        mesh0.geometry.dispose();
        mesh0.geometry = cloakShape(kind);
        u.capeKind = kind;
      }
      u.cape.color.setHex(s[7] === 0x8a5a38 ? s[6] : s[7]);
      u.cape.emissive.setHex(kind === "torn" || kind === "leafy" ? 0x000000 : tinted(s[8], 0xffefba, 0.4));
      u.cape.emissiveIntensity=[.08,.15,.3,.62,1.12][spec.gear[2][1]];
      let dressed = spec.gear[2][0] > 0 && !["robe", "royal", "garb", "vest", "fur"].includes(s[1]);
      for (let g of u.straps) for (let c of g.children) c.visible = dressed;
    }
    u.fit = fit;
    return true;
  }
  function hold(o, type, el, code, rank) {
    let u = o.userData,
      key = [type, code, rank].join();
    u.prop.visible = code!==137;
    if(code===137){u.heavy9=false;u.heldKey=null;return;}
    if (u.heldKey !== key) {
      u.heldKey = key;
      u.heavy9=Herald152.unpack(code).axe;
      let m = weaponMold(type, code, rank);
      for (let c of u.prop.children.slice()) u.prop.remove(c);
      if (m.solid) {
        let a = new T.Mesh(m.solid, u.surface);
        a.castShadow = true;
        u.prop.add(a);
      }
      u.gleam ??= new T.MeshBasicMaterial({ vertexColors: true });
      if (m.glow) u.prop.add(new T.Mesh(m.glow, u.gleam));
      u.heldEl = -1;
    }
    if(code>=80&&code<120)el=0;
    if (u.heldEl !== (el || 0)) {
      u.heldEl = el || 0;
      u.gleam.color.set(el ? elementColors[el] : "#ffffff");
      u.gleam.vertexColors = !el;
      u.gleam.needsUpdate = true;
    }
  }
  // 文字列の装いと武器種から、体と武器をまとめて着せる。
  function dress(o, fit, wt, el) {
    wear(o, fit);
    let [code, rank] = parseFit(fit).gear[0];
    hold(o, wt, el, code, rank);
  }
  // ---- 住人 ----
  // fit は [武器, 頭, 胴, 膝, 靴, 装飾] の姿。c は布の色。
  const cast = {
    man1: { skin: 0, hair: 0, tint: 1, top: 0x5d7a52, under: 0x5a4634 },
    man2: { skin: 2, hair: 5, tint: 4, top: 0x8a5a3a, under: 0x3f4658, beard: 1 },
    woman1: { lady: 1, skin: 1, hair: 1, tint: 2, top: 0x7a4a6a, under: 0xe6d8ba, dress: 1 },
    woman2: { lady: 1, skin: 0, hair: 2, tint: 1, top: 0x8c3a32, under: 0xe9dcc0, dress: 1, apron: 0xe9dcc0, wide: 1.07 },
    woman3: { lady: 1, skin: 2, hair: 4, tint: 5, top: 0x2f6a72, under: 0xe6d8ba, dress: 1, apron: 0xb88a4a },
    maid: { lady: 1, skin: 1, hair: 2, tint: 7, top: 0x35507a, under: 0xf2ead8, dress: 1, apron: 0xf6f1e4 },
    noble: { lady: 1, skin: 1, hair: 1, tint: 3, top: 0x6a2f6e, under: 0xd9b45a, dress: 1, jewel: 1 },
    widow: { lady: 1, skin: 5, hair: 1, tint: 4, top: 0x2d2a38, under: 0x4a4560, dress: 1, veil: 1 },
    dancer: { lady: 1, skin: 3, hair: 1, tint: 4, top: 0xb23a5a, under: 0xe8b04a, dress: 1, jewel: 1 },
    kimono: { lady: 1, skin: 1, hair: 2, tint: 4, top: 0x7a4f9c, under: 0xe8c8e0, dress: 1, sash: 0xd8b050 },
    granny: { lady: 1, skin: 0, hair: 2, tint: 3, top: 0x5c4c6a, under: 0x8a7a94, dress: 1, veil: 1, size: 0.88 },
    girl: { lady: 1, skin: 1, hair: 4, tint: 2, top: 0xd0705a, under: 0xf0e4c8, dress: 1, size: 0.68 },
    boy: { skin: 0, hair: 3, tint: 1, top: 0x4a7a9a, under: 0x6a4f34, size: 0.7 },
    farmer: { skin: 2, hair: 0, tint: 1, top: 0xc8a860, under: 0x4a5a3a, straw: 1 },
    miner: { skin: 2, hair: 5, tint: 4, top: 0x6b5a50, under: 0x3a3438, beard: 1, fit: [0, 3, 0, 2, 2, 0] },
    merchant: { skin: 0, hair: 0, tint: 0, beard: 1, fit: [0, 17, 5, 5, 5, 5] },
    desert: { skin: 3, hair: 0, tint: 4, beard: 1, fit: [0, 17, 5, 5, 5, 5] },
    sultan: { skin: 3, hair: 0, tint: 4, beard: 1, fit: [0, 26, 26, 26, 26, 26], size: 1.04 },
    hunter: { skin: 2, hair: 2, tint: 1, fit: [2, 2, 2, 2, 2, 0], wt: 3 },
    scholar: { skin: 1, hair: 1, tint: 3, fit: [0, 4, 5, 5, 5, 5], beard: 1 },
    barkeep: { skin: 0, hair: 5, tint: 1, beard: 1, top: 0xe6dcc6, under: 0x4a3428, apron: 0x6a4630, wide: 1.1 },
    guard: { skin: 0, hair: 0, tint: 1, fit: [3, 3, 3, 3, 3, 0], wt: 6 },
    knight: { skin: 1, hair: 0, tint: 2, fit: [6, 13, 6, 6, 6, 6], wt: 6, tintFit: [0xdfe7ee, 0x3c5a8a, 0xf0cf6a, 0x8fd0ff] },
    captain: { skin: 2, hair: 3, tint: 4, beard: 1, fit: [6, 0, 6, 6, 6, 6], wt: 0, size: 1.06 },
    king: { skin: 0, hair: 1, tint: 3, beard: 2, fit: [23, 23, 23, 23, 23, 23], wt: 4, size: 1.04 },
    veteran: { skin: 2, hair: 2, tint: 3, beard: 2, top: 0x4a4250, under: 0x2c2a34, wt: 0, fit: [20, 0, 20, 20, 20, 0] },
    mage: { lady: 1, skin: 1, hair: 1, tint: 7, fit: [8, 8, 8, 8, 8, 8], wt: 1 },
    apprentice: { lady: 1, skin: 1, hair: 4, tint: 5, fit: [5, 8, 29, 5, 29, 0], wt: 1, size: 0.88 },
    bard: { lady: 1, skin: 1, hair: 1, tint: 6, fit: [4, 4, 1, 4, 4, 4], wt: 9 },
    angel: { lady: 1, skin: 1, hair: 1, tint: 2, fit: [11, 11, 11, 11, 11, 11], wt: 4 },
    angel2: { skin: 1, hair: 0, tint: 3, fit: [10, 10, 10, 10, 10, 10], wt: 6 },
    elf: { lady: 1, skin: 1, hair: 1, tint: 2, fit: [15, 15, 15, 15, 15, 15], wt: 1 },
    elf2: { lady: 1, skin: 1, hair: 2, tint: 1, top: 0x5c8a4a, under: 0xd8d2a8, dress: 1 },
    icechief: { lady: 1, skin: 1, hair: 4, tint: 2, fit: [12, 1, 12, 12, 12, 12] },
    icefolk: { skin: 1, hair: 0, tint: 2, beard: 1, fit: [0, 0, 12, 12, 12, 0] },
    dwarf: { skin: 2, hair: 5, tint: 5, beard: 2, top: 0x6a3a2a, under: 0x3a2e2c, apron: 0x46251a, size: 0.8, wide: 1.28, wt: 8, fit: [28, 0, 25, 25, 25, 0] },
    dwarf2: { skin: 0, hair: 3, tint: 1, beard: 2, size: 0.82, wide: 1.24, fit: [3, 0, 3, 3, 3, 0] },
    moonpriest: { lady: 1, skin: 1, hair: 1, tint: 4, fit: [9, 9, 29, 9, 9, 9], wt: 4 },
    ninja: { skin: 1, hair: 2, tint: 4, fit: [20, 20, 20, 20, 20, 0], wt: 2 },
  };
  function folkWear(j, c) {
    let top = finish(c.top, 8),
      under = finish(c.under, 8),
      trim = finish(tinted(c.top, 0xf0d090, 0.5), 8),
      belt = finish(0x5a3622, 1),
      brass = finish(0xc99b50, 2),
      r = j.rig;
    form(r, top, [
      [-0.08, 0.198, 0.152],
      [0.05, 0.172, 0.128],
      [0.2, 0.184, 0.142],
      [0.33, 0.218, 0.16],
      [0.42, 0.236, 0.154],
      [0.48, 0.196, 0.13],
      [0.515, 0.12, 0.1],
    ], 0.012, 26);
    form(r, under, [[0.49, 0.14, 0.118], [0.53, 0.112, 0.102, 0.004], [0.548, 0.12, 0.11, 0.005]], 0.02, 22);
    if (c.dress) {
      const path = (u, v) => {
        let a = u * TAU,
          w = lerp(0.188, 0.34, Math.pow(v, 0.8)),
          f = 1 + 0.045 * v * cos(a * 14);
        return [w * sin(a) * f, 0.02 - v * 0.82 + 0.008 * cos(a * 9) * v, w * 0.84 * cos(a) * f];
      };
      grid(r, top, 48, 8, path);
      grid(r, trim, 48, 1, (u, v) => {
        let [x, y, z] = path(u, 0.93 + v * 0.05);
        return [x * 1.012, y, z * 1.012];
      });
      if (c.apron) {
        grid(r, finish(c.apron, 8), 14, 10, (u, v) => {
          let [x, y, z] = path((u - 0.5) * 0.3, v * 0.8);
          return [x, y, z + 0.014];
        });
        grid(r, finish(c.apron, 8), 8, 6, (u, v) => [(u - 0.5) * 0.2, 0.06 + v * 0.27, 0.146 + 0.03 * sin(PI * (0.2 + v * 0.7)) - 0.12 * (u - 0.5) ** 2]);
      }
    } else {
      form(r, top, [[-0.28, 0.232, 0.18], [-0.16, 0.214, 0.164], [-0.06, 0.196, 0.15]], 0.035, 26);
      if (c.apron) grid(r, finish(c.apron, 1), 12, 12, (u, v) => {
        let y = 0.36 - v * 0.82;
        return [(u - 0.5) * (0.22 + (y < 0.05 ? 0.12 : 0)), y, (y > 0.05 ? 0.168 : 0.172 - y * 0.2) - 0.3 * (u - 0.5) ** 2 * 0.3 + 0.01];
      });
    }
    form(r, c.sash ? finish(c.sash, 8) : belt, c.sash ? [[-0.03, 0.2, 0.158], [0.1, 0.19, 0.146]] : [[0.0, 0.186, 0.144], [0.045, 0.18, 0.138]], 0.004, 26);
    if (!c.sash) box(r, brass, 0, 0.022, 0.146, 0.05, 0.05, 0.014);
    else for (let d of sides) sweep(r, finish(c.sash, 8), [[d * 0.04, 0.04, -0.16, 0.05, 0.02], [d * 0.12, 0.1, -0.2, 0.055, 0.02], [d * 0.1, -0.02, -0.2, 0.03, 0.01]], 7);
    for (let d of sides) {
      sweep(j["arm" + d], top, [
        [-d * 0.024, 0.064, 0, 0.032],
        [0, 0.038, 0, 0.082],
        [d * 0.014, -0.02, 0.002, 0.098],
        [d * 0.036, -0.12, 0.01, 0.092],
        [d * 0.056, -0.21, 0.017, 0.092],
      ], 14);
      sweep(j["arm" + d], under, [[d * 0.054, -0.2, 0.017, 0.084], [d * 0.074, -0.31, 0.017, 0.07]], 12);
      sweep(j["elbow" + d], under, [[0, 0.03, 0, 0.066], [0, -0.07, 0.004, 0.07], [0, -0.16, 0.012, 0.062]], 12);
      let h = j["hip" + d],
        k = j["knee" + d];
      sweep(h, c.dress ? under : finish(c.under, 8), [[0, 0.08, 0, 0.1], [d * 0.006, -0.06, 0.002, 0.112], [d * 0.01, -0.3, 0.009, 0.092], [0, -0.46, 0.004, 0.075]], 14);
      sweep(k, c.dress ? under : finish(c.under, 8), [[0, 0.034, 0, 0.073], [0, -0.12, -0.012, 0.076], [0, -0.28, -0.012, 0.064]], 12);
      if (c.jewel) ringAt(j["elbow" + d], brass, -0.2, 0.056, 0.052, 0.009, 14, 0.016);
    }
    if (c.jewel) {
      for (let i = 0; i < 9; i++) {
        let a = (i - 4) * 0.26;
        drop(r, i % 2 ? brass : glow(0x8fe8ff), 0.14 * sin(a), 0.5 - 0.09 * cos(a), 0.1 + 0.042 * cos(a), 0.01, 0.018, 0.008);
      }
      ringAt(j.head, brass, 0.104, 0.124, 0.137, 0.006);
    }
    if (c.veil) {
      grid(j.head, finish(tinted(c.top, 0x000000, 0.2), 8), 26, 8, (u, v) => {
        let a = lerp(0.8, TAU - 0.8, u);
        return [(0.136 + 0.05 * v) * sin(a), 0.17 - 0.42 * v, (0.15 + 0.04 * v) * cos(a) - 0.014];
      });
      dome(j.head, finish(tinted(c.top, 0x000000, 0.2), 8), 1.06, 0.1);
    }
    if (c.straw) {
      let st = finish(0xd8b866, 8);
      rod(j.head, st, [0, 0.12, -0.01], [0, 0.145, -0.01], 0.27, 0.24, 24);
      dome(j.head, st, 1.05, 0.11);
      ringAt(j.head, finish(0x8c3a32, 8), 0.146, 0.137, 0.15, 0.01);
    }
  }
  function folkActor(look) {
    let old = { elder: 1, shop: 1, smith: 1, job: 1, auction: 1 };
    if (old[look]) {
      let o = humanoid(look),
        [w, h] = { shop: [0.81, 0.94], elder: [0.95, 0.99], smith: [1.13, 1.04], job: [0.82, 1.02], auction: [0.97, 0.945] }[look];
      o.scale.set(w, h, 0.97);
      o.userData.head.scale.x = h / w;
      bake(o);
      scene.remove(o);
      let root = o;
      root.userData = { human: true };
      return root;
    }
    if (look === "cat") return catModel();
    let c = cast[look] || cast.man1,
      fit = {
        gear: [0, 1, 2, 3, 4, 5].map((i) => [c.fit?.[i] || 0, c.fit?.[i] ? 2 : 0]),
        skin: c.skin,
        hair: c.hair,
        tint: c.tint,
        lady: !!c.lady,
      };
    let root = new T.Group(),
      rig = group(root, 0, 0.95, 0),
      head = group(rig, 0, 0.644, 0.02),
      nodes = { rig, head };
    rig.name = "rig";
    head.name = "head";
    for (let d of sides) {
      let hip = group(rig, 0.096 * d, -0.014, 0),
        knee = group(hip, 0, -0.445, 0),
        foot = group(knee, 0, -0.407, 0),
        arm2 = group(rig, 0.225 * d, 0.41, 0),
        elbow = group(arm2, d * 0.074, -0.295, 0.019);
      hip.name = "hip" + d;
      knee.name = "knee" + d;
      arm2.name = "arm" + d;
      elbow.name = "elbow" + d;
      Object.assign(nodes, { ["hip" + d]: hip, ["knee" + d]: knee, ["foot" + d]: foot, ["arm" + d]: arm2, ["elbow" + d]: elbow });
    }
    let list;
    if (c.top) {
      // 町の人は、体の上に普段着だけを重ねる。
      let bare = pieces({ ...fit, clothed: true, gear: fit.gear.map(([a, b], i) => (i === 1 ? [0, 0] : [a, b])) }),
        kept = [bare[0], bare[1], bare[2]],
        j = {},
        tmp = new T.Group();
      for (let n of joints) j[n] = group(tmp);
      folkWear(j, c);
      if (c.beard) beard(j.head, hairs[c.tint], c.beard > 1);
      footwear(j, c.dress ? "pointed" : "leather", paintFor(setLooks[0], "leather"));
      bake(tmp);
      let own = { parts: {} };
      for (let n of joints) for (let m of j[n].children) (own.parts[n] ??= {})[m.material === glowMat ? "glow" : "solid"] = m.geometry;
      list = [...kept, own];
    } else {
      list = pieces(fit);
      if (c.beard) {
        let tmp = new T.Group();
        beard(tmp, hairs[c.tint], c.beard > 1);
        let holder = new T.Group();
        holder.add(tmp);
        bake(holder);
        list.push({ parts: { head: { solid: tmp.children[0].geometry } } });
      }
    }
    for (let n of joints)
      for (let [k, m] of [
        ["solid", skinMat],
        ["glow", glowMat],
      ]) {
        let g = list.map((p) => p.parts[n]?.[k]).filter(Boolean);
        if (!g.length) continue;
        // 町の人の足首は動かさないので、足はすねにまとめる。
        let o = mesh(nodes[n], g.length > 1 ? mergeGeometries(g) : g[0].clone(), m);
        o.castShadow = k === "solid";
      }
    if (c.wt !== undefined) {
      let w = weaponMold(c.wt, c.fit?.[0] || 0, 2),
        hand = group(nodes.elbow1, 0, -0.307, 0.062);
      hand.rotation.x = [1, 4, 6].includes(c.wt) ? -1.04 : c.wt === 3 ? 1.5 : 0.9;
      if (w.solid) mesh(hand, w.solid.clone(), skinMat);
      if (w.glow) mesh(hand, w.glow.clone(), glowMat);
    }
    let s = c.size || 1;
    let slim = (c.wide || 1) * (c.lady ? 0.87 : 1);
    root.scale.set(s * slim, s, s * (c.lady ? 0.94 : 1));
    head.scale.set(1 / slim, 1, 1);
    if (s < 0.75) head.scale.multiplyScalar(1.22);
    root.userData = { human: true };
    return root;
  }
  function catModel() {
    let root = new T.Group(),
      rig = group(root),
      fur = finish(0x1d1b22, 3),
      pink = finish(0x5a3a40, 0),
      eye = glow(0xffe26a);
    sweep(rig, fur, [[0, 0.24, -0.2, 0.05], [0, 0.26, -0.13, 0.085], [0, 0.255, 0.0, 0.082], [0, 0.26, 0.13, 0.078], [0, 0.3, 0.2, 0.05]], 12);
    peb(rig, fur, 0, 0.36, 0.24, 0.074, 0.066, 0.07);
    peb(rig, fur, 0, 0.342, 0.3, 0.032, 0.024, 0.026);
    peb(rig, pink, 0, 0.352, 0.326, 0.008, 0.006, 0.006);
    for (let d of sides) {
      tuft(rig, fur, [d * 0.04, 0.4, 0.23], [d * 0.058, 0.475, 0.225], 0.026, 0, 0.5);
      peb(rig, eye, d * 0.028, 0.372, 0.299, 0.011, 0.009, 0.007);
      for (let z of [-0.14, 0.14]) {
        rod(rig, fur, [d * 0.045, 0.24, z], [d * 0.047, 0.02, z + 0.01], 0.028, 0.018);
        peb(rig, fur, d * 0.047, 0.014, z + 0.028, 0.022, 0.015, 0.032);
      }
    }
    halo(rig, finish(0xc0392b, 1), 0, 0.31, 0.195, 0.056, 0.009, 18).rotation.x = 0.8;
    drop(rig, glow(0xffd25a), 0, 0.262, 0.24, 0.012, 0.016, 0.012);
    let tail = group(root, 0, 0.26, -0.2);
    tail.name = "tail";
    sweep(tail, fur, [[0, 0, 0, 0.022], [0, 0.07, -0.09, 0.021], [0, 0.19, -0.12, 0.019], [0, 0.28, -0.07, 0.008]], 8);
    bake(root);
    return root;
  }
  function cat(o, t) {
    let tail = o.userData.joints.tail;
    tail.rotation.set(0.1 * sin(t * 1.7), 0.35 * sin(t * 2.1), 0.2 * sin(t * 1.3));
    o.scale.y = 1 + 0.012 * sin(t * 3);
  }
  return {
    weaponMold,
    fitOf,
    parseFit,
    codeOf,
    actor,
    dress,
    folk: folkActor,
    cat,
    styleOf,
    setLooks,
    hairNames,
    hairs,
    skins,
    cast,
  };
})();
