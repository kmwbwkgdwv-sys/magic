"use strict";
const Journey12 = (() => {
  let chosen = 3,
    outfit = 0,
    part = 2,
    tools = false,
    receipt = "";
  const costs = [4, 9, 15],
    order = rims12.slice().sort((a, b) => a.lv - b.lv);
  const known = (r) => P.outer12.includes(r.id);
  function setStatus() {
    const active = loadouts12(P.equip);
    let html = '<article class="mix12"><b>シリーズ効果</b>　<small>2点で30％ ・ 4点で65％ ・ 6点で全効果</small>';
    if (!active.length) html += "<p>同じシリーズを2点ずつ、最大3シリーズまで同時に発動できます。</p>";
    for (let { set, n, step, bonus } of active) {
      html +=
        "<div><span>" +
        set.name +
        "　" +
        n +
        '/6</span><span class="spots12">' +
        Array.from({ length: 6 }, (_, i) => '<i class="' + (i < n ? "lit12" : "") + '"></i>').join("") +
        '</span><span class="' +
        (step ? "up" : "") +
        '">' +
        (step ? perkText(bonus) : "あと1点") +
        "</span></div>";
    }
    return html + "</article>";
  }
  const pin = (id, label, x, y, css, theme = "#cfe2ef") =>
    button(id, label, "atlas12 " + css).replace("<button", '<button style="left:' + x + "%;top:" + y + "%;--local:" + theme + '"');
  function pins() {
    const region = rimAt12(P);
    return (
      zones
        .map((z, i) =>
          pin(
            "zone:" + i,
            z.name + (P.clears[i] ? " ✓" : "") + "<small>Lv." + z.lv + "</small>",
            [33, 50, 67][i % 3],
            [36, 55.7, 68][Math.floor(i / 3)],
            !region && i === (Z.id < 9 ? Z.id : Z.gate) ? "here" : "",
          ),
        )
        .join("") +
      rims12
        .map((r) =>
          pin(
            "remote12:" + r.id,
            r.name + "<small>" + (known(r) ? "✦ " : "◇ ") + "Lv." + r.lv + "</small>",
            clamp((100 * r.x) / SPAN, 11, 89),
            (100 * r.y) / SPAN + (r.bz < 0 ? -5 : 5),
            "rim12 " + (r === region ? "here" : ""),
            "#" + r.gem.toString(16).padStart(6, "0"),
          ),
        )
        .join("")
    );
  }
  function controls() {
    return (
      '<div class="key12"><b>世界地図</b>　9地方 ・ 外縁8地域</div>' +
      seg(button("detail12:0", "地域名", !tools ? "chosen" : "") + button("detail12:1", "町・迷宮・灯台", tools ? "chosen" : "")) +
      button("outer", "外縁の探索と装備交換　" + P.outer12.length + " / 8", "wide gold")
    );
  }
  function entry(q, i) {
    let done = P.done[q.id],
      st = P.tasks[q.id],
      hidden = i === 2 && !done && !st;
    const info = hidden
      ? P.done[q.after[0]]
        ? q.clue
        : "前の2件を終えると手がかりがわかります。"
      : st
        ? Saga.label(q.id)
        : q.ask[0];
    return (
      '<div class="quest12"><div><b>' +
      (i === 2 ? "✧ " : "◇ ") +
      (hidden ? "？？？" : q.name) +
      "</b>　<small>印 ×" +
      q.gain.seals +
      (i === 2 ? " ＋ 伝説の護符" : "") +
      "</small>" +
      sub(info) +
      "</div>" +
      (done
        ? '<small class="up">達成</small>'
        : st
          ? button("q:track:" + q.id, P.track === q.id ? "追跡中" : "追跡", P.track === q.id ? "chosen" : "")
          : hidden
            ? ""
            : Saga.offered(q)
              ? button("q:offer:" + q.id, "話を聞く", "gold")
              : "<small>" + (P.quest < 2 ? "村長の依頼後" : P.lv < q.lv ? "Lv." + q.lv + "〜" : "前の依頼後") + "</small>") +
      "</div>"
    );
  }
  function page12() {
    const r = rims12[chosen],
      fo = known(r),
      count = P.tokens12[chosen],
      q = routes12.filter((q) => q.rim === chosen),
      list = setList.slice(32 + 3 * chosen, 35 + 3 * chosen),
      sel = list[outfit],
      cost = costs[outfit];
    const fee =
      outfit === 2 && !P.done[q[1].id]
        ? "2件目の依頼を完了すると交換できます"
        : P.items.length >= 60
          ? "鞄に空きがありません"
          : count < cost
            ? "地域の印があと" + (cost - count) + "個必要です"
            : "";
    let choice = part ? slotNames[part] : weaponNames[job()?.type ?? 0];
    return (
      '<div class="voyage12" style="--t:' +
      r.color +
      '"><nav>' +
      order
        .map((v) =>
          button(
            "remote12:" + v.id,
            (known(v) ? "✦ " : "") + v.name + "<small>Lv." + v.lv + "　印 " + P.tokens12[v.id] + "</small>",
            v.id === chosen ? "chosen" : "",
          ),
        )
        .join("") +
      '</nav><section><div class="region12"><div><small>' +
      zones[r.zone].name +
      "　／　推奨 Lv." +
      r.lv +
      "　" +
      (r.ail || "穏やか") +
      "</small><h3>" +
      r.name +
      "　<span>" +
      r.shrine +
      "</span></h3></div><div>" +
      button("direct12", "地図にピン") +
      (fo ? button("warp12", "遺跡へ転移", "gold") : button("zone:" + r.zone, "近くの町へ", "gold")) +
      "</div></div>" +
      "<p>" +
      (fo ? "✦ 転移解放済み" : "遺跡の中心から8 m以内で転移を解放し、印を4個獲得。") +
      "　魔物の弱点　" +
      elChip(r.weak) +
      "</p>" +
      '<div class="fauna12">' +
      r.enemies.map((name, k) => "<span>" + name + " <small>+" + (k === 3 ? 3 : 1) + "</small></span>").join("") +
      "</div>" +
      "<h3>装備交換　<span>この地域の印 " +
      count +
      " 個</span></h3>" +
      '<div class="sets12">' +
      list
        .map((a, i) =>
          button(
            "pattern12:" + i,
            '<b style="color:' +
              colors[i + 2] +
              '">' +
              a.name +
              "　" +
              grades[i + 2] +
              "</b><small>" +
              perkText(a.bonus) +
              " ・ 印 " +
              costs[i] +
              "</small>",
            i === outfit ? "chosen" : "",
          ),
        )
        .join("") +
      "</div>" +
      '<div class="parts12">' +
      slotNames
        .map((n, i) =>
          button("piece12:" + i, i === 0 ? weaponNames[job()?.type ?? 0] : i === 5 ? "護符" : n, i === part ? "chosen" : ""),
        )
        .join("") +
      "</div>" +
      '<div class="buy12"><div>' +
      (receipt ? '<b class="up">' + receipt + "</b> " : "") +
      (fee || "必要 Lv." + needLv({ lv: r.lv, rank: outfit + 2 }) + " ・ 武器は現在の職に対応") +
      "</div>" +
      button("trade12", sel.name + "の" + choice + "　印 " + cost + " で交換", "gold", !!fee) +
      "</div>" +
      "<h3>地域の依頼</h3>" +
      q.map(entry).join("") +
      setStatus() +
      "</section></div>"
    );
  }
  headings.outer = "外縁の探索　／　装備交換";
  pages.outer = page12;
  Object.assign(deeds, {
    detail12(i) {
      tools = i === "1";
    },
    remote12(i) {
      chosen = +i;
      receipt = "";
      outfit = 0;
      show("outer");
      return true;
    },
    direct12() {
      let r = rims12[chosen];
      P.pin = { x: r.x, y: r.y };
      dirty = true;
      save();
      hide();
      toast(r.shrine + "にピンを立てました");
      return true;
    },
    warp12() {
      let r = rims12[chosen],
        z = zones[r.zone];
      if (!known(r)) return;
      moveTo(r.zone, r.x - z.x, r.y - z.y);
      return true;
    },
    pattern12(i) {
      outfit = +i;
      receipt = "";
    },
    piece12(i) {
      part = +i;
      receipt = "";
    },
    trade12() {
      let r = rims12[chosen],
        s = setList[32 + chosen * 3 + outfit],
        cost = costs[outfit];
      if (
        !s ||
        s.rim !== chosen ||
        !Number.isInteger(part) ||
        !slotNames[part] ||
        P.items.length >= 60 ||
        !(P.tokens12[chosen] >= cost) ||
        (outfit === 2 && !P.done["oath" + chosen])
      )
        return;
      const g = gear(part, s, outfit + 2, job()?.type ?? 0, part === 0 ? r.el : 0);
      P.tokens12[chosen] -= cost;
      receipt = obtain(g, true) + " を鞄へ。";
      sound("coin");
    },
  });
  return { setStatus, controls, pins, details: () => tools };
})();
