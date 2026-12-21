"use strict";
// 座標は1 m = 25。地図も戦闘もこの同じフィールドを参照する。
const Wild = (() => {
  const sites = zones.map((z) => ({
    ...unitsOf(hubs[z.id]),
    lv: z.lv,
    sites: territory(z).map((q) => ({ x: z.x + q.x, y: z.y + q.y })),
  }));
  for(let r of rims12) sites.push({x:r.x,y:r.y,lv:r.lv,sites:Outlands12.nodes(r)});
  const field9 = FieldCore.field(sites, { x: ox, y: oz }, U * 100, 912746);
  function level(x, y, member, group, z) {
    if (z === 4 && group < 5) return group === 4 ? 2 : 1;
    const v = field9.sample(x, y, member);
    if (Math.hypot(x - ox, y - oz) <= 55 * U) return Math.min(2, v);
    return clamp(v, Math.max(1, zones[z].lv - 30), Math.min(100, zones[z].lv + 30));
  }
  const color = (lv) => FieldCore.tiers[FieldCore.tier(lv)].color;
  function paint(c, f) {
    c.save();
    for (let s of field9.spots) {
      let x = s.x * f,
        y = s.y * f,
        r = s.radius * f * 1.4;
      let g = c.createRadialGradient(x, y, 1, x, y, r),
        tone = s.power > 0 ? "#ff3316" : "#18ffcf";
      g.addColorStop(0, tone + "bd");
      g.addColorStop(1, tone + "00");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.restore();
  }
  const rimLevel=(r,x,y,k)=>clamp(field9.sample(x,y,k),Math.max(1,r.lv-30),Math.min(100,r.lv+30));
  function hint(p) {
    const r=rimAt12(p);
    if(r){
      const q=Outlands12.nodes(r).slice().sort((a,b)=>distance(a,p)-distance(b,p))[0];
      return sub(r.name+" ・ 最寄りの魔物　"+r.enemies[q.kind]+" Lv."+rimLevel(r,q.x,q.y,q.kind));
    }
    let z = zones[zoneIndex(p)],
      list = territory(z),
      best = null;
    list.forEach((q, g) => {
      let x = z.x + q.x,
        y = z.y + q.y,
        d = distance({ x, y }, p);
      if (!best || d < best.d) {
        let arr = Array.from({ length: q.n }, (_, i) =>
          level(
            x + (q.kind === "tribe" && i ? 62 * cos(i * 1.9) : 0),
            y + (q.kind === "tribe" && i ? 62 * sin(i * 1.9) : 0),
            i,
            g,
            z.id,
          ),
        );
        best = { d, lo: Math.min(...arr), hi: Math.max(...arr) };
      }
    });
    return best
      ? sub(
          "最寄りの群れ　Lv." +
            best.lo +
            (best.lo !== best.hi ? "〜" + best.hi : "") +
            " ・ ピンから" +
            Math.round(best.d / U) +
            " m",
        )
      : "";
  }
  return { rimLevel,field: field9, level, paint, color, hint };
})();
const Forge = (() => {
  const { tiers } = FieldCore;
  const traits = [
    ["def", 0.04],
    ["skill", 0.04],
    ["crit", 0.025],
    ["aspd", 0.03],
    ["gold", 0.06],
    ["parry", 0.09],
    ["hp", 0.04],
    ["atk", 0.035],
    ["mag", 0.035],
  ];
  const names = ["白晶", "翠晶", "蒼晶", "紫晶", "緋金", "天星"];
  const pieces = [...weaponNames, "戦斧", "兜", "鎧", "膝当て", "靴", "護符"];
  const forms = (i) => ({ slot: Math.max(0, i - 10), wt: i < 10 ? i : 0, axe: i === 10 });
  function icon(i) {
    const x = [212, 627, 1044][i % 3],
      y = [193, 578, 981][Math.floor(i / 3)];
    return (
      '<i aria-hidden="true" class="itile gem9" style="--edge7:' +
      (tiers[i]?.color || "#dfb679") +
      ";background-position:" +
      ((x - 195) / 864) * 100 +
      "% " +
      ((y - 195) / 864) * 100 +
      '%"></i>'
    );
  }
  const axeIcon = () =>
    '<i class="itile axe9"><svg viewBox="0 0 40 40"><path d="M6 35L32 6" fill="none" stroke="#e6ae5a" stroke-width="4"/><path d="M15 5Q26 3 28 14Q39 18 35 29L25 24L22 17L14 14Z" fill="#94d6f9" stroke="#ffe3af"/><path fill="#3d558a" d="M16 7L25 12L33 23L23 17Z"/></svg></i>';
  const drops = [];
  function pickup(e, t, n) {
    let a = drops.find((q) => !q.visible);
    if (!a && drops.length < (low ? 5 : 12)) {
      a = group(scene);
      let m = new T.MeshStandardMaterial({
        color: 0xffffff,
        flatShading: true,
        roughness: 0.19,
        metalness: 0.24,
        emissiveIntensity: 0.55,
      });
      part(a, gems, m, 0, 0, 0, 0.13, 0.235, 0.13);
      let halo = new T.Sprite(
        new T.SpriteMaterial({
          map: glowMap,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      );
      halo.scale.setScalar(0.95);
      a.add(halo);
      drops.push(a);
    }
    if (!a) return;
    a.visible = true;
    let color = tiers[t].color,
      m = a.children[0].material;
    m.color.set(color);
    m.emissive.set(color);
    a.children[1].material.color.set(color);
    a.userData = { p: point(e).clone(), born: clock, size: n > 2 ? 1.65 : 1 };
  }
  function draw() {
    for (let a of drops) {
      if (!a.visible) continue;
      let { p, born, size } = a.userData,
        k = clamp((clock - born) / 920, 0, 1);
      if (k === 1) {
        a.visible = false;
        continue;
      }
      let f = smooth(0.47, 1, k);
      a.position.copy(p).lerp(point(P), f);
      a.position.y += 0.54 + 0.98 * sin(PI * k) + 0.35 * f;
      a.rotation.set(0.22, clock * 0.006, 0.19);
      a.scale.setScalar((1 - 0.89 * f) * size);
      a.children[1].material.opacity = opt.softFx ? 0.2 : 0.69;
    }
  }
  function clear() {
    for (let a of drops) a.visible = false;
  }
  function reward(e) {
    let { t, n } = FieldCore.drop(P, e.lv, e.role),
      q = P.echo9;
    pickup(e, t, n);
    if (P.d < 0 && !e.raid && !q.areas.includes(Z.id)) {
      q.areas.push(Z.id);

      P.gold += 100;
      if (q.areas.length === 9) refresh();
      announce(
        "地方の刻印　" + Z.name,
        "＋100 G　｜　星の残響 " + q.areas.length + "/9",
        "#9af1ed",
      );
    }
    if (Z.secret && e.boss) {
      if (!q.slain) {
        obtain(
          {
            name: "蝕王の星章",
            dur: Temper.max({rank:4}),
            eclipse: 1,
            lv: 30,
            slot: 5,
            rank: 4,
            value: gearPower(38, 4),
            a: [
              ["skill", 0.1],
              ["parry", 0.25],
            ],
          },
          true,
        );
        announce("隠し依頼達成　砕けた月冠", "伝説の護符「蝕王の星章」を入手", "#ebadff");
      }
      q.slain++;
    }
    return { icon: icon(t), text: tiers[t].name + " ×" + n };
  }
  const total = () => P.stones.reduce((s, n) => s + n, 0);
  const shelf = () =>
    '<div class="shelf9">' +
    tiers
      .map(
        (s, i) =>
          "<div>" +
          icon(i) +
          '<span style="color:' +
          s.color +
          '">' +
          s.name +
          " ×" +
          P.stones[i] +
          "</span></div>",
      )
      .join("") +
    "</div>";
  let t = 0,
    z = 4,
    item = 0,
    slot = 0,
    tab = "trade",
    note = "",
    confirmSale = false,
    ek = "e0"; // v14.8: 強化する装備（e＝装備中の部位、i＝鞄の番号）
  function smith() {
    if (
      P.items.length >= BAG_MAX ||
      !P.echo9.areas.includes(z) ||
      P.mats[z] < 2 ||
      P.stones[t] < 6 ||
      !Atelier14.can("f"+t+"_"+item)||!pieces[item]
    )
      return false;
    let { wt, slot: s, axe } = forms(item),
      tier = tiers[t],
      lv = clamp(P.lv, tier.min, tier.max);
    let rank = [1, 1, 2, 2, 3, 4][t],
      g = gear(s, setFrom("field", z), rank, wt, 0, lv);
    delete g.set;
    g.name = names[t] + "の" + pieces[item];
    g.axe = axe;
    g.forged = t;
    g.origin = z;
    g.a = [traits[z].slice()];
    if (!FieldCore.craft(P, t, pieces[item])) return false;
    Atelier14.pay("f"+t+"_"+item);
    P.mats[z] -= 2;
    P.items.push(g);
    P.echo9.made++;
    bump151("craft");
    return g;
  }
  function design() {
    let g = P.equip[slot],
      s = tiers[t],
      n = P.stones[t],
      stone = s.name;
    if (tab === "trade")
      return (
        '<div class="plate9">' +
        row(
          icon(t) +
            "<b>" +
            stone +
            " ×" +
            n +
            "</b>" +
            sub("Lv." + s.min + "〜" + s.max + "　売値 " + s.price + " G　強化 ＋" + s.bonus + "%"),
          button("f9:buy:1","買う "+s.price*2+" G","gold",P.gold<s.price*2)+button("f9:sell:1", "1個売却", "", !n) +
            button("f9:bulk", confirmSale ? "確定 " + s.price * n + " G" : "全売却", "", n < 2),
        ) +
        (t === 5
          ? "<p>最高級の魔石です。</p>"
          : row(
              "5個 → " + icon(t + 1) + tiers[t + 1].name + " ×1",
              button("f9:fuse", "合成", "gold", n < 5),
            )) +
        "</div><p>魔物は1個、群れの長と巨獣は2個、ボスは5個落とします。素材は自動で鞄に入ります。</p>"
      );
    if (tab === "make") {
      let lv = clamp(P.lv, s.min, s.max),
        gRank = [1, 1, 2, 2, 3, 4][t],
        can = Atelier14.can("f"+t+"_"+item)&&P.echo9.areas.includes(z) && n >= 6 && P.mats[z] >= 2 && P.items.length < BAG_MAX;
      let preview = gearPreview(lv, gRank);
      return (
        '<div class="form9"><label>装備' +
        select("item", pieces, item) +
        "</label><label>素材の産地" +
        select(
          "zone",
          zones.map((a) => a.name + (P.echo9.areas.includes(a.id) ? "" : "・未開放")),
          z,
        ) +
        "</label></div>" +
        row(
          '<b style="color:' +
            colors[gRank] +
            '">' +
            names[t] +
            "の" +
            pieces[item] +
            "　Lv." +
            lv +
            "</b>" +
            sub(
              gearText(preview) +
                "　" +
                perkText(traits[z]) +
                "<br>" +
                stone +
                " " +
                n +
                "/6　" +
                zones[z].mat +
                " " +
                P.mats[z] +
                "/2",
            ),
          Atelier14.text("f"+t+"_"+item)+          button("f9:make", "鍛造", "gold", !can),
        ) +
        "<p>" +
        (P.items.length >= BAG_MAX
          ? "鞄に空きがありません。"
          : !P.echo9.areas.includes(z)
            ? "その地方で魔物を倒して刻印を手に入れ、製法書と素材をそろえましょう。"
            : barred(preview)
              ? "装着は" + barred(preview) + "。"
              : "完成品は鞄の装備欄へ。") +
        " 戦斧は剣士系の適性を使います。</p>"
      );
    }
    let step = g.plus || 0,
      q = upNeed(g),
      lack = q && P.stones[q.t] < q.n;
    return (
      '<div class="form9"><label>装着部位' +
      select("slot", slotNames, slot) +
      "</label></div>" +
      row(
        gearName(g) + Smith.meter(g)+
          sub(
            gearText(g) +
              "<br>強化補正 ＋" +
              (g.bonusPct || 0) +
              "%" +
              (q ? " → ＋" + ((g.bonusPct || 0) + q.bonus) + "%" : "　（最大まで強化済み）"),
          ),
        button("f9:up", Temper.broken(g)?"先に修理":!q ? "最大" : "強化 ＋" + (step + 1), "gold", Temper.broken(g)||!q || lack),
      ) +
      (q
        ? '<div class="need142">' +
          icon(q.t) +
          "<div><b>次の強化に必要な魔石</b><span>" +
          FieldCore.tiers[q.t].name +
          " ×" +
          q.n +
          '　<em class="' +
          (lack ? "down" : "up") +
          '">所持 ' +
          P.stones[q.t] +
          "</em></span></div></div>"
        : "") +
      '<div class="ladder142">' +
      ladder(g)
        .map(
          (r, i) =>
            '<div class="' +
            (i < step ? "done142" : i === step ? "now142" : "") +
            '"><b>＋' +
            (i + 1) +
            "</b>" +
            icon(r.t) +
            "<span>" +
            FieldCore.tiers[r.t].name +
            " ×" +
            r.n +
            "</span><small>補正 ＋" +
            r.bonus +
            "%</small></div>",
        )
        .join("") +
      "</div>" +
      "<p>装着中の品を最大5回強化できます。使う魔石は装備のレベルで決まり、強化するたびに1等級上の魔石が必要になり、数も増えます（天星の魔石からは数がさらに増えます）。下位の魔石は「売買・合成」で4個を1個にまとめられます。鍛えた品を外しても補正は残ります。</p>"
    );
  }
  // v14.2: 強化の必要数は装備のレベルから決める。育つ武器は今のレベルで数える。
  const upLevel = (g) => (g.grow ? P.lv : g.lv);
  const upNeed = (g) => FieldCore.need(g, upLevel(g));
  function ladder(g) {
    let out = [];
    for (let i = 0; i < 5; i++) out.push(FieldCore.need({ plus: i }, upLevel(g)));
    return out;
  }
  function gearPreview(lv, rank) {
    return { ...forms(item), lv, rank, value: gearPower(lv, rank) };
  }
  function select(k, list, val) {
    return (
      '<select data-forge="' +
      k +
      '">' +
      list
        .map((v, i) => '<option value="' + i + '" ' + (i === val ? "selected" : "") + ">" + v + "</option>")
        .join("") +
      "</select>"
    );
  }
  // v14.8: 魔石工房はバッグや店と同じ大きな画面にし、横6列・10列の一覧と右の詳しい説明で操作する。
  const target = () => (ek[0] === "i" ? P.items[+ek.slice(1)] : P.equip[+ek.slice(1)]) || P.equip[0];
  function tile(key, art, name, note, on, tone, flag = "", extra = "") {
    return (
      '<button type="button" class="cell141 fg148' +
      (on ? " picked141" : "") +
      extra +
      '" style="--accent:' +
      tone +
      '" data-do="' +
      key +
      '" title="' +
      safeText(name) +
      '"><span class="pic141">' +
      art +
      (flag ? '<em class="flag141">' + flag + "</em>" : "") +
      '</span><span class="label141">' +
      safeText(name) +
      '</span><span class="amount141">' +
      note +
      "</span></button>"
    );
  }
  let columns149 = 10, allPlans149 = false;
  const forgeGrid = (cells, guide) =>
    '<div class="pack-grid c' + columns149 + '" style="--cols:' + columns149 + '">' +
    cells.join("") +
    '<div aria-hidden="true" class="empty141"></div>'.repeat((columns149 - (cells.length % columns149)) % columns149) + guide +
    "</div>";
  const fact = (k, v) => '<div class="fact141"><span>' + k + "</span><strong>" + v + "</strong></div>";
  const req146 = (art, name, n, need) =>
    fact(
      '<span class="need146">' + art + name + "</span>",
      '<span class="' + (n < need ? "short146" : "") + '">' + n + " / " + need + "</span>",
    );
  const stoneBar = () =>
    '<div class="stones148">' +
    tiers
      .map((x, i) => button("f9:t:" + i, icon(i) + "<span>×" + P.stones[i] + "</span>", i === t ? "chosen" : ""))
      .join("") +
    "</div>";
  function tradeView() {
    const cells = tiers.map((x, i) => tile("f9:t:" + i, icon(i), x.name, "×" + P.stones[i], i === t, x.color));
    const x = tiers[t],
      n = P.stones[t];
    const side =
      '<div class="text141"><div class="headline141">' +
      icon(t) +
      "<div><strong>" +
      x.name +
      "</strong><small>所持 " +
      n +
      " 個</small></div></div>" +
      fact("使うレベル帯", "Lv." + x.min + "〜" + x.max) +
      fact("売値 ／ 買値", x.price + " G ／ " + x.price * 2 + " G") +
      fact("強化の補正", "＋" + x.bonus + "%") +
      (t < 5 ? fact("合成", "5個 → " + tiers[t + 1].name + " ×1") : fact("合成", "最高級の魔石です")) +
      '<p class="story141">魔物は1個、群れの長と巨獣は2個、ボスは5個落とします。同じ魔石5個で1つ上の魔石になります。修理と転移では、1つ上の魔石1個が下の魔石4個ぶんとして使えます。</p></div>' +
      '<div class="act141">' +
      button("f9:buy:1", "1個買う " + x.price * 2 + " G", "gold", P.gold < x.price * 2) +
      button("f9:buy:10", "10個買う " + x.price * 20 + " G", "", P.gold < x.price * 20) +
      button("f9:sell:1", "1個売る +" + x.price + " G", "", !n) +
      button("f9:bulk", confirmSale ? "確定 +" + x.price * n + " G" : "全部売る", "", n < 2) +
      (t < 5 ? button("f9:fuse", "合成（5→1）", "gold", n < 5) + button("f9:fuseall", "合成できるだけ", "", n < 5) : "") +
      "</div>";
    return { cells, side, bar: "<b>魔石 " + total() + " 個</b><span class=\"tip141\">押して選ぶ → 右で売買・合成</span>" };
  }
  function makeView() {
    const s = tiers[t],
      lv = clamp(P.lv, s.min, s.max),
      gRank = [1, 1, 2, 2, 3, 4][t];
    const r = Atelier14.recipes["f" + t + "_" + item];
    const tierPlans = h => pieces.map((_, i) => Atelier14.recipes["f" + h + "_" + i]);
    const plans = allPlans149 ? tiers.flatMap((_, h) => tierPlans(h)) : tierPlans(t);
    const known = plan => (P.rec14[plan.id] || 0) > 0;
    if (allPlans149) plans.sort((a, b) => Number(known(b)) - Number(known(a)));
    const cells = plans.map(plan => {
      const h = +plan.id[1], book = known(plan);
      const ready = Atelier14.can(plan.id) && P.echo9.areas.includes(z) && P.stones[h] >= 6 && P.mats[z] >= 2;
      const key = allPlans149 ? "f9:plan:" + (h * pieces.length + plan.i) : "f9:item:" + plan.i;
      return tile(key, Artwork.recipe(plan), plan.name, allPlans149 ? names[h] : "Lv." + lv,
        plan === r, tiers[h].color, !book ? "×" : ready ? "▲" : "", book ? "" : " lack148");
    });
    const preview = gearPreview(lv, gRank),
      n = P.stones[t],
      can = Atelier14.can("f" + t + "_" + item) && P.echo9.areas.includes(z) && n >= 6 && P.mats[z] >= 2 && P.items.length < BAG_MAX;
    const side =
      '<div class="text141"><div class="headline141">' +
      (forms(item).axe ? axeIcon() : Artwork.gear({ ...forms(item), rank: gRank })) +
      '<div><strong style="color:' +
      colors[gRank] +
      '">' +
      names[t] +
      "の" +
      pieces[item] +
      "</strong><small>Lv." +
      lv +
      "　" +
      grades[gRank] +
      "</small></div></div>" +
      '<label class="zone148">素材の産地' +
      select(
        "zone",
        zones.map((a) => a.name + (P.echo9.areas.includes(a.id) ? "" : "・未開放")),
        z,
      ) +
      "</label>" +
      fact("性能", gearText(preview)) +
      fact("産地の効果", perkText(traits[z])) +
      fact("製法書", Artwork.recipe(r) + (known(r) ? " 入手済み" : " 未入手")) +
        req146(icon(t), s.name, n, 6) +
        req146(Artwork.mat(z), zones[z].mat, P.mats[z] || 0, 2) +
        r.needs.map(([k, q]) => req146(Artwork.ore(k), Atelier14.materials[k], P.ore14[k] || 0, q)).join("") +
        Harvest156.guide(r) +
      '<p class="story141">' +
      (!P.echo9.areas.includes(z)
        ? "その地方で魔物を倒して刻印を手に入れると、その産地の素材で作れます。"
        : barred(preview)
          ? "装着は" + barred(preview) + "。"
          : "完成品は鞄の装備欄へ。戦斧は剣士系の適性を使います。上の魔石を選ぶと作れる装備の等級が変わります。") +
      "</p></div>" +
      '<div class="act141">' +
      button("f9:make", "鍛造 " + r.cost.toLocaleString("ja-JP") + " G", "gold", !can) +
      button("craft14", "製法書・鍛造素材") +
      "</div>";
    return { cells, side, bar: stoneBar() +
      button("f9:plans", allPlans149 ? "選択中の魔石のみ" : "全ランク", "allPlans149" + (allPlans149 ? " chosen" : "")) +
      '<b class="known149">製法書 ' + plans.filter(known).length + '/' + plans.length + '</b>' +
      '<span class="tip141">▲ 作成可　× 未入手</span>' };
  }
  function enhanceView() {
    const list = [
      ...P.equip.map((g, i) => ["e" + i, g]),
      ...P.items.map((g, i) => ["i" + i, g]).filter(([, g]) => !g.plain),
    ];
    if (!list.some(([k]) => k === ek)) ek = "e0";
    const cells = list.map(([k, g]) => {
      const q = upNeed(g),
        canUp = q && !Temper.broken(g) && P.stones[q.t] >= q.n;
      return tile("f9:ek:" + k, Artwork.gear(g), g.name, g.plus ? "＋" + g.plus : k[0] === "e" ? slotNames[+k.slice(1)] : "Lv." + g.lv, k === ek, colors[g.rank] || "#dfe7f0", k[0] === "e" ? "装" : canUp ? "▲" : "", k[0] === "e" ? " worn142" : "");
    });
    const g = target(),
      step = g.plus || 0,
      q = upNeed(g),
      lack = q && P.stones[q.t] < q.n;
    const side =
      '<div class="text141">' +
      gearName(g) +
      Smith.meter(g) +
      fact("性能", gearText(g)) +
      fact("強化補正", "＋" + (g.bonusPct || 0) + "%" + (q ? " → ＋" + ((g.bonusPct || 0) + q.bonus) + "%" : "（最大）")) +
      (q ? fact("次に必要な魔石", icon(q.t) + FieldCore.tiers[q.t].name + " ×" + q.n + '　<em class="' + (lack ? "down" : "up") + '">所持 ' + P.stones[q.t] + "</em>") : "") +
      '<div class="ladder142">' +
      ladder(g)
        .map(
          (r, i) =>
            '<div class="' +
            (i < step ? "done142" : i === step ? "now142" : "") +
            '"><b>＋' +
            (i + 1) +
            "</b>" +
            icon(r.t) +
            "<span>×" +
            r.n +
            "</span><small>＋" +
            r.bonus +
            "%</small></div>",
        )
        .join("") +
      "</div>" +
      '<p class="story141">最大5回強化できます。使う魔石は装備のレベルで決まり、強化するたびに1等級上の魔石が必要になります。外しても補正は残ります。</p></div>' +
      '<div class="act141">' +
      button("f9:up", Temper.broken(g) ? "先に修理" : !q ? "最大まで強化済み" : "強化 ＋" + (step + 1), "gold", Temper.broken(g) || !q || lack) +
      "</div>";
    return { cells, side, bar: "<b>装備 " + list.length + " 点</b><span class=\"tip141\">装＝装備中　▲＝今の魔石で強化できる</span>" };
  }
  function page9() {
    const v = tab === "make" ? makeView() : tab === "enhance" ? enhanceView() : tradeView();
    return (
      '<div class="pack141 store142in forge148"><div class="top141"><div class="tabs141">' +
      [
        ["trade", "売買・合成"],
        ["make", "装備を作る"],
        ["enhance", "装備を強化"],
      ]
        .map(([k, title]) => button("f9:tab:" + k, title, k === tab ? "chosen" : ""))
        .join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      P.gold.toLocaleString("ja-JP") +
      ' G</span></div><div class="body141"><div class="list141">' +
      (note ? '<div class="msg9">' + note + "</div>" : "") +
      '<div class="bar141">' +
      v.bar +
      '<div class="switch141">' +
      [6, 10].map(n => button("f9:cols:" + n, n + "列", columns149 === n ? "chosen" : "")).join("") +
      "</div></div>" +
      forgeGrid(v.cells, tab === "trade" ?
        '<div class="chain146"><b>魔石の合成</b>' +
        (t < 5 ? "<div>" + icon(t) + tiers[t].name + " ×5　→　" + icon(t+1) + tiers[t+1].name + " ×1</div>" :
          "<div>天星の魔石は最高ランクです。</div>") +
        "<small>修理・転移では、1ランク上の魔石なら必要数は4分の1になります（端数切り上げ。微かな魔石4個 → 翠1個、16個 → 翠4個・蒼1個）。</small></div>" : "") +
      '</div><section class="side141" aria-live="polite">' +
      v.side +
      "</section></div></div>"
    );
  }
  function change(k, v) {
    if (k === "item" && pieces[v]) item = v;
    if (k === "zone" && zones[v]) z = v;
    if (k === "slot" && slotNames[v]) slot = v;
    note = "";
    show("forge", true);
  }
  function act9(k, v) {
    if (k === "cols") {
      columns149 = +v === 6 ? 6 : 10;
      return;
    }
    let confirm = confirmSale;
    confirmSale = false;
    note = "";
    if (k === "t") {
      allPlans149 = false;
      if (tiers[v]) t = +v;
      return;
    }
    if (k === "plans") {
      allPlans149 = !allPlans149;
      return;
    }
    if (k === "plan" && Number.isInteger(+v) && +v >= 0 && +v < tiers.length * pieces.length) {
      t = Math.floor(+v / pieces.length);
      item = +v % pieces.length;
      return;
    }
    if (k === "tab" && ["trade", "make", "enhance"].includes(v)) {
      tab = v;
      return;
    }
    if (k === "item") {
      if (pieces[v]) item = +v;
      return;
    }
    if (k === "ek") {
      if (/^[ei]\d+$/.test(v)) ek = v;
      return;
    }
    if (k === "buy") {
      const n = clamp(+v || 1, 1, 10),
        cost = tiers[t].price * 2 * n;
      if (P.gold >= cost) {
        P.gold -= cost;
        P.stones[t] += n;
        note = tiers[t].name + " ×" + n + " を購入しました　−" + cost + " G";
      }
    }
    if (k === "fuseall" && t < 5) {
      let n = 0;
      while (FieldCore.fuse(P, t)) n++;
      bump151("fuse", n);
      if (n) note = tiers[t + 1].name + " を" + n + "個合成しました";
    }
    if (k === "bulk" && !confirm) {
      confirmSale = true;
      note = "全ての" + tiers[t].name + "を売ります。もう一度押すと確定します。";
      return;
    }
    if (k === "sell" || k === "bulk") {
      let n = k === "bulk" ? P.stones[t] : 1;
      if (FieldCore.sell(P, t, n))
        note = tiers[t].name + " ×" + n + " を売却　＋" + n * tiers[t].price + " G";
    }
    if (k === "fuse" && FieldCore.fuse(P, t)) { note = tiers[t + 1].name + " を合成しました"; bump151("fuse"); }
    if (k === "make") {
      let g = smith();
      if (g) note = g.name + " を鍛造しました";
    }
    const tg = target();
    let q = k === "up" ? upNeed(tg) : null;
    if (k === "up" && q && !Temper.broken(tg) && FieldCore.upgrade(P, q.t, tg, upLevel(tg))) {
      bump151("enh");
      // 通常は着替え時に捨てる初期装備も強化したら保管する。
      if (tg.plain) {
        delete tg.plain;
        tg.initial9 = 1;
      }
      refresh();
      note = tg.name + " を強化しました（" + FieldCore.tiers[q.t].name + " −" + q.n + "）";
    }
    if (note) sound("coin");
  }
  const quests = [
    [
      "森を渡る火",
      "3地方で野生の魔物を倒し、装備を1つ鍛造する",
      (q) => q.areas.length >= 3 && q.made > 0,
      2,
      3,
      450,
    ],
    [
      "夜を映す灯",
      "星灯台を1か所開放し、最初の依頼報酬を受け取る",
      (q) => P.beacons.length && q.claims.includes(0),
      3,
      2,
      800,
    ],
    ["九つの帰り道", "9地方で刻印をすべて集める", (q) => q.areas.length === 9, 5, 6, 3200],
  ];
  function claim(i) {
    let q = P.echo9,
      a = quests[i];
    if (!a || !a[2](q) || q.claims.includes(i)) return;
    q.claims.push(i);
    P.stones[a[3]] += a[4];
    P.gold += a[5];
    sound("clear");
  }
  function journal() {
    let q = P.echo9;
    return (
      "<h3>地方の刻印　" +
      q.areas.length +
      "/9</h3><p>各地方の地上で最初の1体を討伐すると、100 G と素材3個、鍛造の技を獲得。全地方で最大HP ＋5%。</p>" +
      '<div class="seals9">' +
      zones
        .map(
          (a) =>
            '<div class="' +
            (q.areas.includes(a.id) ? "got9" : "") +
            '">' +
            (q.areas.includes(a.id) ? "✦ " : "◇ ") +
            a.name +
            "<br><small>" +
            perkText(traits[a.id]) +
            "</small></div>",
        )
        .join("") +
      "</div>" +
      quests
        .map(([name, hint, ok, idx, n, gold9], i) =>
          i === 1 && !q.claims.includes(0)
            ? ""
            : row(
                "<b>" +
                  (ok(q) ? name : "？？？") +
                  "</b>" +
                  sub(hint + "<br>" + tiers[idx].name + " ×" + n + " ・ " + gold9 + " G"),
                button(
                  "claim9:" + i,
                  q.claims.includes(i) ? "受取済" : "受け取る",
                  "gold",
                  !ok(q) || q.claims.includes(i),
                ),
              ),
        )
        .join("") +
      (q.claims.includes(1)
        ? row(
            icon(7) +
              "星蝕の祭壇　Lv.35" +
              sub(q.slain ? "討伐回数 " + q.slain : "初回報酬　伝説の護符「蝕王の星章」"),
            button("eclipse9", "祭壇へ（転移陣から）", "gold", P.d === 12),
          )
        : "") +
      button("forge", "魔石工房", "wide")
    );
  }
  return {
    reward,
    draw,
    clear,
    icon,
    axeIcon,
    shelf,
    page9,
    journal,
    claim,
    change,
    act9,
    recipe(tier,index) {
      t=tier;item=index;tab="make";allPlans149=false;z=P.echo9.areas[0]??4;
    },
    reset() {
      confirmSale = false;
      note = "";
    },
  };
})();
Object.assign(headings, { forge: "魔石工房", echoes: "星の残響" });
Object.assign(pages, { forge: Forge.page9, echoes: Forge.journal });
Object.assign(deeds, {
  f9: Forge.act9,
  claim9: (i) => Forge.claim(+i),
  // v13: 星蝕の祭壇へは、町の転移陣から向かう。
  eclipse9() {
    if (!P.echo9.claims.includes(1) || P.d === 12) return;
    if (!Waygate.here()) {
      toast("星蝕の祭壇へは、町の転移陣から向かえます");
      return true;
    }
    Waygate.altar();
    return true;
  },
});
main.addEventListener("change", (e) => {
  if (e.target.dataset.forge) Forge.change(e.target.dataset.forge, +e.target.value);
});

// 既存の聖堂と戦闘記録を共有しない。参加者ごとに開放条件を満たして入る。
realms.push({
  ...zones[4],
  gate: 4,
  id: 12,
  name: "星蝕の祭壇",
  boss: "蝕王ヴェスパー",
  lv: 30,
  secret: true,
  light: "#d1a1ff",
  tint: "#c987ff",
  weak: [...zones[4].weak.slice(0, 4), 7],
  resist: [...zones[4].resist.slice(0, 4), 8],
});
bossSize.push(2.15);
bossLook.push(() =>
  foeHuman(
    { skin: 0x756294, cloth: 0x391854, under: 0x110f25, armor: 0x3b3352, helm: "crown", arm: "axe" },
    (rig, head) => {
      const gold9 = Sculpt.finish(0xe8ac55, 2),
        obs = Sculpt.finish(0x372847, 5),
        violet = mat(0xae5aff, null, { emissive: 0xaa3aff, emissiveIntensity: 1.4 });
      for (let d of [-1, 1]) {
        Sculpt.sweep(
          head,
          gold9,
          [
            [d * 0.117, 0.06, -0.02, 0.047],
            [d * 0.214, 0.21, -0.06, 0.038],
            [d * 0.24, 0.37, -0.035, 0.02],
            [d * 0.172, 0.49, 0.02, 0.002],
          ],
          8,
        );
        for (let i = 0; i < 4; i++) {
          let x = d * (0.2 + 0.048 * i);
          Sculpt.tuft(rig, obs, [x, 0.45, -0.07], [x * 1.59, 0.68 + i * 0.087, -0.28], 0.089, 0.012, 0.35);
          Sculpt.drop(rig, violet, x, 0.465, 0.095, 0.016, 0.041, 0.02);
        }
        for (let i = 0; i < 3; i++)
          Sculpt.sweep(
            rig,
            obs,
            [
              [d * 0.1, 0.44, -0.12, 0.092],
              [d * (0.5 + 0.09 * i), 0.14 + 0.27 * i, -0.27, 0.1],
              [d * (1.16 + 0.1 * i), 0.29 + 0.38 * i, -0.43, 0.005],
            ],
            5,
          );
      }
      for (let k = 0; k < 2; k++)
        Sculpt.halo(rig, k ? violet : gold9, 0, 0.65, -0.37, 0.58 + k * 0.046, 0.012, 54);
      for (let i = 0; i < 12; i++) {
        let a = (TAU * i) / 12;
        Sculpt.drop(
          rig,
          i % 2 ? gold9 : violet,
          0.68 * sin(a),
          0.65 + 0.68 * cos(a),
          -0.37,
          0.023,
          i % 2 ? 0.055 : 0.105,
          0.02,
        ).rotation.z = -a;
      }
      Sculpt.drop(rig, violet, 0, 0.405, 0.19, 0.065, 0.12, 0.05);
    },
  ),
);
bosses.push([
  3150,
  67,
  [
    [
      "欠けゆく月",
      (b) => {
        b.ring(b.e.x, b.e.y, 115, 325, 1120, { low: true });
        b.circle(b.e.x, b.e.y, 132, 1920, { ail: "呪い" });
        return 2180;
      },
    ],
    [
      "双月斬",
      (b) => {
        b.cone(b.a - 0.84, 0.81, 375, 990);
        b.cone(b.a + 0.84, 0.89, 381, 1650);
        return 1940;
      },
    ],
    [
      "夜天の楔",
      (b) => {
        for (let i = -1; i <= 1; i++) b.line(b.e.x, b.e.y, b.a + i * 0.55, 470, 64, 1150 + 170 * Math.abs(i));
        b.dash(b.a, 290, 85, 2020);
        return 2330;
      },
    ],
  ],
  [
    [
      "星喰の戴冠",
      (b) => {
        for (let i = 0; i < 8; i++)
          b.circle(450 + 195 * cos((i * PI) / 4), 440 + 195 * sin((i * PI) / 4), 88, 1100 + 80 * i, {
            ail: "呪い",
          });
        b.safe(3, 108, 2460);
        return 2590;
      },
    ],
    [
      "黒曜の逆光",
      (b) => {
        for (let i = 0; i < 5; i++) {
          let a = b.a + (TAU * i) / 5;
          b.line(b.e.x, b.e.y, a, 550, 66, 1050);
          b.line(b.e.x, b.e.y, a + PI / 5, 550, 70, 1870, { low: true });
        }
        return 2200;
      },
    ],
  ],
]);
