"use strict";
// ore14 の従来ID 0〜19を維持。再訪時、取引時にも出所の異なる素材を混ぜない。
const Harvest156 = (() => {
  const items = {};
  const regional = [
    "氷峰の雪華",
    "星骸の磁晶",
    "天雷の羽根",
    "翡翠の若枝",
    "風鳴りの穂",
    "陽炎の硝子",
    "霞沼の灯蓮",
    "紅蓮の火種",
    "月影の繭",
  ];
  const trophies = [
    "氷狼王の蒼牙",
    "星喰いの重核",
    "黄昏王の冠片",
    "樹王の心材",
    "小鬼王の戦角",
    "砂塵魔神の宝珠",
    "大蛇の逆鱗",
    "獄炎の魔心",
    "宵魔女の髪飾り",
    "冥竜の黒翼",
    "堕星神の光輪",
    "深淵王の玉璽",
    "蝕王の欠けた瞳",
  ];
  const borders = [
    "深氷の珊瑚",
    "隕星の鉄片",
    "曙光の雲絹",
    "黄金樹の琥珀蜜",
    "紅砂の薔薇石",
    "蓮月の真珠",
    "灰燼の熔鋼",
    "夜桜の花弁",
  ];
  function register(k, name, source, boss, lv) {
    const color = boss ? "#ffd186" : k >= 42 ? "#e5b1ff" : "#79e5e4";
    items[k] = { name, source, boss, color, value: boss ? 4800 + lv * 78 : k >= 42 ? 420 + lv * 7 : 130 + lv * 5 };
  }
  regional.forEach((n, i) => register(20 + i, n, zones[i].name, false, zones[i].lv));
  trophies.forEach((n, i) => register(29 + i, n, realms[i].boss, true, realms[i].lv));
  borders.forEach((n, i) => register(42 + i, n, rims12[i].name, false, rims12[i].lv));
  const exclusive = (k) => Object.hasOwn(items, k);
  // 最初のレアドロップの通知が消える前に描けるよう、共通シートを先に読み込む。
  const sheetURL = "icons/harvest1562.webp";
  const sheet = new Image();
  sheet.fetchPriority = "low";
  sheet.decoding = "async";
  sheet.src = sheetURL;
  function art(k) {
    const i = k - 20;
    return (
      '<i class="itile harvest156" aria-hidden="true" style="--edge7:' +
      items[k].color +
      ";background-image:url(" + sheetURL + ");background-size:600% 500%;background-position:" +
      20 * (i % 6) +
      "% " +
      25 * Math.floor(i / 6) +
      '%"></i>'
    );
  }
  // 装備の性能や抽選とは独立した、所持素材の鑑賞用テキスト。
  const stories = {
    20: "六枚の花びらを透かすと、氷の中にさらに細い雪の結晶が見える。",
    21: "紫の稲光が走るたび、小さな鉄片が星のように軌道を巡る。",
    22: "金の羽軸をひと筋の雷が駆け抜ける。耳を近づけると遠雷が響く。",
    23: "翡翠の葉に結んだ一滴の朝露は、真昼を過ぎてもこぼれない。",
    24: "束ねてもなお風を呼び、穂先がさらさらと草原の音を立てる。",
    25: "見る角度を変えると、薄い硝子の奥に砂丘と沈みゆく日が浮かぶ。",
    26: "幾重もの花びらが、沼の夜霧にも消えない小さな灯を包んでいる。",
    27: "黒い岩肌の裂け目から、紅蓮の炎がゆっくりと立ち上る。",
    28: "銀糸を幾重にも巻いた繭。奥に眠る三日月が薄絹を照らす。",
    29: "白い毛を残す金の口輪。透き通る牙の先に蒼い冷気が宿る。",
    30: "黒い核を巡る星屑が、ときおり光の尾を引いて闇へと消える。",
    31: "欠けた王冠の縁に刻まれた紋様と、夕暮れの色を宿す紅玉。",
    32: "幾百もの年輪の隙間から、若葉色の樹液がにじみ出ている。",
    33: "傷だらけの戦角には、王が最後の戦に掲げた赤布が結ばれている。",
    34: "金の爪に抱かれた宝珠。澄んだ青の底で小さな砂嵐が渦を巻く。",
    35: "喉元に一枚だけ逆向きに生えた鱗。緑の表面を金の筋が走る。",
    36: "黒い角に守られた心臓は、主を失っても赤々と脈打つ。",
    37: "三日月に星と小花をあしらった金のかんざし。紫の雫が揺れる。",
    38: "黒い骨の間に張られた薄い翼膜には、紫の光が血管のように走る。",
    39: "砕けた輪の隙間に、小さな金片が星座のように留まっている。",
    40: "深い瑠璃の台座に、波をかき分ける黄金の竜が彫り込まれている。",
    41: "殻が欠けた今も、金色の瞳孔は見る者を静かに追いかける。",
    42: "青い枝は先端に近づくほど白く凍り、触れると澄んだ音を立てる。",
    43: "鋭い銀の断面には、夜空を切り裂いた頃の熱がまだ残る。",
    44: "朝焼けの桃色から空の青へ。折り目に沿って光の色が移ろう。",
    45: "琥珀色の蜜の中で、黄金樹の小さな葉が時を止めている。",
    46: "砂をかぶった紅い結晶が、薔薇の花びらのように幾重にも重なる。",
    47: "蓮に抱かれた大粒の真珠。白い光沢の中に月の影が映っている。",
    48: "灰色の厚い鋼塊。その割れ目から、溶けた鋼の火花が散る。",
    49: "夜の桜から舞い落ちた一片。紫の細い花脈に金の花粉が輝く。",
  };
  function previewButton(k) {
    return '<button type="button" class="inspect1562" data-do="inspect1562:' + k +
      '" aria-label="' + items[k].name + 'を拡大">' + art(k) +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></button>';
  }
  const viewer = $("gemView1562");
  let currentKey, viewingGear=false;
  const magnifier='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>';
  function gearPreview(g,key){
    return '<button type="button" class="inspect1563" data-do="inspect1563:'+key+
      '" aria-label="装備の絵を拡大">'+Artwork.gear(g)+magnifier+'</button>';
  }
  function mode(gear){
    viewingGear=gear;
    $("gemUnit1563").textContent=gear?"耐久値":"所持数";
    const what=gear?"装備":"素材";
    $("prevGem1562").setAttribute("aria-label","前の"+what);
    $("nextGem1562").setAttribute("aria-label","次の"+what);
  }
  function inspectGear(key,step=0){
    const worn=key[0]==="e";
    const entries=worn?P.equip.map((g,i)=>[g,i]):Armory.list();
    const at=entries.findIndex(([,i])=>i===Number(key.slice(1)));
    if(page!=="bag"||at<0){if(viewer.open)viewer.close();return true}
    const i=(at+step+entries.length)%entries.length,[g,id]=entries[i];
    mode(true);
    currentKey=(worn?"e":"i")+id;
    viewer.style.setProperty("--tint",colors[g.rank]);
    $("gemPicture1562").innerHTML=GearArt1563.tile(GearArt1563.index(g),g.rank);
    $("gemType1562").textContent=(worn?"装備中":"バッグ")+" ・ "+grades[g.rank];
    $("gemName1562").textContent=g.name+(g.plus?" ＋"+g.plus:"");
    $("gemStory1562").textContent=(g.slot?slotNames[g.slot]:g.axe?"戦斧":weaponNames[g.wt])+"　Lv."+(g.grow?P.lv:g.lv)+(g.el?"　"+elements[g.el]+"属性":"");
    $("gemFrom1562").textContent="必要レベル";
    $("gemPlace1562").textContent="Lv."+needLv(g);
    $("gemQty1562").textContent=Temper.left(g)+" / "+Temper.max(g);
    $("gemIndex1562").textContent=(i+1)+" / "+entries.length;
    $("gemNav1562").hidden=entries.length<2;
    if(!viewer.open)viewer.showModal();
    return true;
  }
  deeds.inspect1563=key=>inspectGear(key);
  const move=step=>(viewingGear?inspectGear:inspect)(currentKey,step);
  function inspect(k, step = 0) {
    const owned = Object.keys(items).map(Number).filter(id => P.ore14[id] > 0);
    if (page !== "bag" || !owned.includes(k)) {
      if (viewer.open) viewer.close();
      return true;
    }
    const i = (owned.indexOf(k) + step + owned.length) % owned.length;
    mode(false);
    currentKey = owned[i];
    const item = items[currentKey];
    viewer.style.setProperty("--tint", item.color);
    $("gemPicture1562").innerHTML = art(currentKey);
    $("gemType1562").textContent = item.boss ? "ボス希少素材" : currentKey >= 42 ? "外縁限定素材" : "地域限定素材";
    $("gemName1562").textContent = item.name;
    $("gemStory1562").textContent = stories[currentKey];
    $("gemFrom1562").textContent = item.boss ? "討伐対象" : "入手地域";
    $("gemPlace1562").textContent = item.source;
    $("gemQty1562").textContent = P.ore14[currentKey].toLocaleString("ja-JP") + " 個";
    $("gemNav1562").hidden = owned.length < 2;
    $("gemIndex1562").textContent = (i + 1) + " / " + owned.length;
    if (!viewer.open) viewer.showModal();
    return true;
  }
  deeds.inspect1562 = raw => inspect(Number(raw));
  $("prevGem1562").onclick = () => move(-1);
  $("nextGem1562").onclick = () => move(1);
  $("closeGem1562").onclick = () => viewer.close();
  viewer.onclick = e => {
    if (e.target === viewer) viewer.close();
  };
  viewer.onkeydown = e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  function detail(k) {
    const x = items[k];
    return (
      (x.boss ? x.source + "の討伐時に8%で1個。" : x.source + "の野外で、通常の魔物から昼10%・夜15%。夜行種なら必ず1個。") +
      " 店頭売買不可。マルチの競売所・プレイヤー間取引に出せます。"
    );
  }
  function pinButton(k) {
    return items[k].boss ? "" : button("habitat156:" + k, "夜行種の生息地にピン");
  }
  deeds.habitat156 = (raw) => {
    const key = +raw;
    if (!exclusive(key) || items[key].boss) return;
    const r = key >= 42 ? rims12[key - 42] : null;
    const z = r?.zone ?? key - 20;
    const start = P.d < 0 ? P : gateOf(realms[P.d]);
    const choices = Moon156.sites(z).filter((q) => q.rim === r?.id);
    const local = P.d < 0 && Z.id === z && Moon156.night();
    const active = local ? new Set(enemies.filter((e) => e.moon156 && alive(e)).map((e) => e.id)) : null;
    choices.sort(
      (a, b) => (local ? Number(active.has(b.id)) - Number(active.has(a.id)) : 0) || distance(start, a) - distance(start, b),
    );
    if (!choices.length) return (toast("生息地が見つかりません"), true);
    const q = choices[0];
    P.pin = { x: q.x, y: q.y };
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast(q.name + "の生息地にピンを立てました　18:00〜翌4:00");
    return true;
  };
  function guide(recipe) {
    const entries = recipe.needs.filter(([k]) => exclusive(k));
    if (!entries.length) return "";
    return (
      '<details class="guide156"><summary>限定素材の入手先　' +
      entries.length +
      "種</summary>" +
      entries
        .map(([k]) => {
          const x = items[k];
          const source = x.boss ? x.source + "　8%" : x.source;
          return (
            '<div class="source156">' + art(k) + "<div><b>" + x.name + "</b><br>" + source + "</div></div>" + pinButton(k)
          );
        })
        .join("") +
      "<p>地域限定素材は野外で昼10%・夜15%。夜行種なら必ず1個。限定素材は店頭売買不可。冒険者間の取引は可能です。</p>" +
      "</details>"
    );
  }
  function roll(e, time, rng = Math.random) {
    if (e.minion || e.raid) return null;
    if (e.boss) return e.zone >= 0 && e.zone < 13 && rng() < 0.08 ? 29 + e.zone : null;
    if (P.d >= 0 || !zones[e.zone]) return null;
    const dark = Moon156.night(time);
    if (e.moon156 ? !dark : rng() >= (dark ? 0.15 : 0.1)) return null;
    return e.rim != null ? 42 + e.rim : 20 + e.zone;
  }
  // 剣と鎧は鉱石、魔導書と竪琴は糸など、部位単位で主材と副材を決める。
  const kinds = [
    [1, 0],
    [3, 2],
    [1, 3],
    [0, 2],
    [3, 1],
    [0, 1],
    [1, 3],
    [2, 0],
    [1, 3],
    [2, 3],
    [1, 0],
    [1, 2],
    [1, 0],
    [0, 1],
    [0, 2],
    [2, 3],
  ];
  const order = [4, 3, 6, 5, 0, 7, 1, 8, 2];
  function needs(set, rank, i, prefix) {
    const [a, b] = kinds[i];
    const base = rank * 4;
    const result = [
      [base + a, [2, 3, 5, 7, 10][rank] + ([8, 10, 12].includes(i) ? 1 : 0)],
      [base + b, [1, 2, 3, 4, 6][rank]],
    ];
    if (!rank) return result;
    // 魔石工房は結晶ごとに製法を固定。従来の産地選択は完成品の特性を決める。
    const tier = +prefix.slice(1);
    const z = set
      ? set.zone === undefined
        ? [4, 3, 6, 5, 5, 0, 7, 1, 8, 2, 2][set.id]
        : (realms[set.zone].gate ?? set.zone)
      : [4, 3, 6, 0, 7, 8][tier];
    const rim = set?.rim;
    const local = rim != null ? 42 + rim : 20 + z;
    result.push([local, [0, 1, 3, 5, 8][rank]]);
    if (rank >= 2) {
      const j = order.indexOf(z);
      const second = rim != null ? z : order[j === 0 ? 1 : Math.max(0, j - 1 - (i % 2))];
      result.push([20 + second, [0, 0, 1, 2, 4][rank]]);
    }
    if (rank >= 3) {
      // 聖堂装備は同名のボス、外縁は対応する本土の主、天星は蝕王。
      const chief = set?.from === "abyss" ? set.zone : !set && tier === 5 ? 12 : z;
      result.push([29 + chief, 1]);
      if (rank === 4) {
        const other = chief >= 9 ? z : 9 + ((rim ?? z) % 3);
        result.push([29 + other, 1]);
      }
    }
    return result;
  }
  return { items, exclusive, art, detail, guide, roll, needs, pinButton, previewButton, gearPreview };
})();
