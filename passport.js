"use strict";
// 先頭16桁はログインID、後ろ24桁は独立した秘密。サーバーへ平文のコードを保存しない。
const Passport14 = (() => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let mode = "new",
    issued = "";
  const clean = (s) => s.toUpperCase().replace(/[\s-]/g, "");
  function issue() {
    issued = Array.from(crypto.getRandomValues(new Uint8Array(40)), (b) => alphabet[b % 32]).join("");
    $("issued14").value = issued.match(/.{4}/g).join("-");
    $("saved14").checked = false;
    $("copy14").textContent = "コピー";
  }
  function display(net) {
    const legacy = mode === "old",
      fresh = mode === "new";
    $("sourceBox1564").hidden = fresh;
    $("source1564").disabled = !net||fresh;
    $("destLabel1564").textContent = fresh ? "ルームID" : "参加するルームID";
    $("new14").hidden = !fresh;
    $("restore14").hidden = mode !== "restore";
    $("issued14").disabled = !(net && fresh);
    $("saved14").disabled = !(net && fresh);
    $("saved14").required = net && fresh;
    $("restore14").disabled = !net || mode !== "restore";
    $("restore14").required = net && mode === "restore";
    for (let key of ["mail", "pass"]) {
      $(key).hidden = !legacy;
      $(key).disabled = !(legacy && net);
      $(key).required = legacy && net;
    }
    $("mode").textContent = fresh ? "引き継ぎコードを発行" : legacy ? "旧アカウント専用" : "コードで引き継ぐ";
    $("toggle").textContent = fresh ? "引き継ぎへ" : "新しく作る";
    $("legacy14").textContent = legacy ? "コードで入る" : "旧版のログイン";
    $("pass").autocomplete = "current-password";
    if (fresh && net && !issued) issue();
    if (net) $("play").textContent = fresh ? "キャラメイクへ　✦" : "同期して参加";
  }
  function change(next) {
    mode = next;
    creating = mode === "new";
    choose(true);
  }
  async function login() {
    if (mode === "old") return fb.signInWithEmailAndPassword(auth, $("mail").value.trim(), $("pass").value);
    const code = creating ? issued : clean($("restore14").value);
    if (!/^[A-HJ-NP-Z2-9]{40}$/.test(code) || (creating && !$("saved14").checked)) throw { code: "bad-code" };
    const id = code.slice(0, 16).toLowerCase() + "@player.astraveil.invalid",
      secret = "Av!4" + code.slice(16);
    const result = await (creating ? fb.createUserWithEmailAndPassword : fb.signInWithEmailAndPassword)(auth, id, secret);
    mode = "restore";
    $("restore14").value = code.match(/.{4}/g).join("-");
    issued = "";
    $("issued14").value = "";
    return result;
  }
  $("copy14").onclick = async () => {
    const el = $("issued14");
    try {
      await navigator.clipboard.writeText(el.value);
      $("copy14").textContent = "コピー済み";
    } catch {
      el.focus();
      el.select();
      el.setSelectionRange(0, el.value.length);
      $("copy14").textContent = "選択中";
    }
  };
  $("file14").onclick = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          "ASTRAVEIL / 引き継ぎコード\n" +
            $("issued14").value +
            "\nワールド ID　" +
            $("world").value.toUpperCase() +
            "\n他人に見せないでください。",
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    let a = document.createElement("a");
    a.href = url;
    a.download = "ASTRAVEIL-transfer.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  $("legacy14").onclick = () => change(mode === "old" ? "restore" : "old");
  return {
    login,
    display,
    toggle: () => change(mode === "new" ? "restore" : "new"),
    restore: () => change("restore"),
    clear: () => {
      $("restore14").value = "";
      $("pass").value = "";
    },
  };
})();
