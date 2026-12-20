"use strict";
// メインストーリー、サイドストーリー、隠しクエスト、ギルドの依頼。
// 進み具合は1人ずつの記録で、仲間と一緒に倒した敵もそれぞれに数える。
const tales = [
  // ---- メイン ----
  {
    id: "m1", type: "main", name: "第一章　星渡りの印", npc: "garudo", lv: 2,
    ask: [
      "ゴブリンを退けてくれて助かった。……ところで、その手の甲の紋じゃが。",
      "わしの祖父が言うておった。それは「星渡り」の印。夜空を覆う星の帳が裂けるとき、湖に落ちてくる者のことじゃ。",
      "記憶がないのも無理はない。王都アストリアの騎士団長、アルベルト殿を訪ねなされ。南東の街道を行けば、大きな城壁が見えてくる。",
    ],
    steps: [
      { talk: "albert", t: "王都の騎士団長アルベルトに会う", say: ["ガルド殿の紹介か。……その印、本物だな。", "近ごろ九つの聖堂で魔物が目を覚ましている。陛下はずっと、星渡りを待っておられた。", "奥におられる。失礼のないようにな。肌着のままでも、まあ、陛下は気になさらん。"] },
      { talk: "king", t: "国王レオンハルトに謁見する", say: ["そなたが星渡りか。余はレオンハルト。この国の空を預かっておる。", "空には「星の帳」がある。深淵と我らを隔てる、光の布よ。それを九つの地に打った「星の楔」が留めておる。", "その楔が、次々と闇に染まっておるのだ。聖堂の主を討ち、楔を清められるのは、星渡りだけ。", "頼む。まずは身なりを整えるがよい。これは旅の支度金じゃ。"] },
    ],
    gain: { g: 400, x: 1.2, gear: [2, 1], tome: "mend" },
  },
  {
    id: "m2", type: "main", name: "第二章　風の楔", npc: "king", lv: 6, after: ["m1"],
    ask: ["最初の楔は、草原の北東、風の地下聖堂にある。", "ゴブリンの族長が楔の力に酔い、王を名乗っておる。放ってはおけぬ。", "護衛を倒せば大広間の封印が解ける。深追いはするでないぞ。"],
    steps: [
      { boss: 4, t: "風の地下聖堂でゴブリンロードを倒す" },
      { talk: "isolde", t: "宮廷魔導士イゾルデに楔のかけらを見せる", say: ["見せて。……これは、ただの汚れじゃない。誰かが内側から楔を「書き換えて」いる。", "星の言葉を読める者は、もう大陸に数えるほどしかいないはずなのに。", "これをあげる。強い魔法には詠唱が要るの。あなたも言葉を覚えておいて。"] },
    ],
    gain: { g: 700, x: 1, tome: ["fireball", "gale"] },
  },
  {
    id: "m3", type: "main", name: "第三章　森の悪い夢", npc: "isolde", lv: 10, after: ["m2"],
    ask: ["次の楔は西、翡翠の森。里長のリーファから、便りが届いているわ。", "「樹王が夢にうなされている」……森の民は、ものごとをやわらかく言うのよ。急いだほうがいい。"],
    steps: [
      { talk: "lifa", t: "森の里エルフィンの里長リーファに会う", say: ["来てくれたのですね、星渡りの方。森の声が、日に日に細くなっているのです。", "樹王は千年、この森を守ってきました。今は根の先まで黒い夢に浸かっています。", "番人たちも正気を失いました。どうか、彼らを眠らせてあげてください。"] },
      { kill: [3, 0], n: 6, t: "翡翠の森の部族を鎮める" },
      { boss: 3, t: "古樹の迷宮で深緑の樹王を倒す" },
      { talk: "lifa", t: "里長リーファに報告する", say: ["……静かになりました。樹王は、やっと夢から覚めたのですね。", "最期に、あの方はこう言いました。「天から落ちた者が、楔に指をかけた」と。", "天から落ちた者。あなたのことでは、ありませんよね。"] },
    ],
    gain: { g: 1100, x: 1, tome: ["chain", "blades"] },
  },
  {
    id: "m4", type: "main", name: "第四章　燃える城壁", npc: "albert", lv: 14, after: ["m3"],
    ask: ["まずいことになった。楔を清めるたび、魔物どもが群れて町を襲うようになった。", "各地の町に警鐘を置いた。襲撃が始まったら駆けつけ、すべての波を退けてくれ。", "待っていられんというなら、わしに言え。警鐘を鳴らして、こちらから群れをおびき寄せる。"],
    steps: [
      { raid: 1, t: "町への襲撃を1度退ける（騎士団長に頼むと、すぐに迎え撃てる）" },
      { talk: "albert", t: "騎士団長アルベルトに報告する", say: ["見事だった。町の者が、お前の名を覚えたぞ。", "……群れの動きには癖があった。誰かが笛を吹いている。そうとしか思えん。", "これからも襲撃は続く。手が空いたら力を貸してくれ。"] },
    ],
    gain: { g: 1600, x: 1, gear: [1, 2], goods: { hp2: 3 } },
  },
  {
    id: "m5", type: "main", name: "第五章　霧に沈む鐘", npc: "lifa", lv: 20, after: ["m4"],
    ask: ["南西の湿地から、渡り鳥が帰ってこなくなりました。", "霧の集落ミストラの薬師長、モーガンを訪ねてください。口は悪いけれど、頼りになるひとです。"],
    steps: [
      { talk: "morgan", t: "霧の集落ミストラの薬師長モーガンに会う", say: ["ふん、星渡りねえ。もっと強そうなのが来るかと思ったよ。", "沼の底の廃寺に鐘がある。あれが鳴ると、大蛇が起きる。ここ十日、鳴りっぱなしさ。", "霧の中に音のいちばん近い岸がある。そこで耳を澄ませてきな。"] },
      { spot: [-205, 168], t: "霧の岸辺で鐘の音を確かめる", say: ["……ごおん。……ごおん。", "霧の向こうで、低い鐘の音が鳴っている。音に合わせて、手の甲の印が熱くなる。", "鐘を鳴らしているのは大蛇ではない。鐘のそばに、白い翼の影が見えた気がした。"] },
      { boss: 6, t: "水底の廃寺で沼の大蛇を倒す" },
      { talk: "morgan", t: "薬師長モーガンに報告する", say: ["やっと静かに眠れるね。礼を言うよ、ひよっこ。", "白い翼だって？ ……昔話にあるよ。天の書庫を任されながら、禁じられた頁を読んで落とされた者の話さ。", "名は、ルキフェル。ま、年寄りの寝言だと思っておきな。"] },
    ],
    gain: { g: 2400, x: 1, tome: ["mist", "bind"] },
  },
  {
    id: "m6", type: "main", name: "第六章　砂に眠る王", npc: "isolde", lv: 30, after: ["m5"],
    ask: ["ルキフェル……！ その名前を、どこで？", "……いいえ、今は話せない。東の砂海へ行って。サフランの太守ザイードが、砂王の墓の鍵を持っているわ。", "戻ったら話す。約束する。"],
    steps: [
      { talk: "zaid", t: "砂海の都サフランの太守ザイードに会う", say: ["おお、噂の星渡り殿。砂王の墓へ入りたいと？ 命知らずよな。", "墓の扉は琥珀の鍵でしか開かぬ。鍵は砕けた。打ち直すには、良い琥珀が要る。"] },
      { mats: [5, 5], to: "zaid", t: "琥珀を5つ太守に届ける", say: ["うむ、見事な色だ。……よし、これで扉は開く。", "砂王は己の国を愛しすぎた。ゆえに魔神に国ごと差し出した。哀れと思うなら、終わらせてやってくれ。"] },
      { boss: 5, t: "砂王の墳墓で砂塵の魔神を倒す" },
      { talk: "isolde", t: "宮廷魔導士イゾルデの話を聞く", say: ["約束だったわね。……ルキフェルは、私の師よ。", "星の言葉を、最後まで読める人だった。「帳の外を見てしまった」と言い残して、ある夜いなくなった。", "師が楔を壊しているのなら、理由がある。それを確かめるまで、私はあなたの味方よ。"] },
    ],
    gain: { g: 4200, x: 1, gear: [5, 3], tome: ["greatheal", "drain"] },
  },
  {
    id: "m7", type: "main", name: "第七章　白狼の誓い", npc: "albert", lv: 46, after: ["m6"],
    ask: ["北の氷峰から早馬が来た。守り神だった白狼が、人を喰ったと。", "町長のヘルガは、信じたくないと書いてよこした。……行ってやってくれ。"],
    steps: [
      { talk: "helga", t: "氷灯の町ノルドハイムの町長ヘルガに会う", say: ["フェンリルはね、私が子どものころ、吹雪の夜に背中へ乗せてくれたんだ。", "あの子が人を襲うはずがない。……はずが、なかったんだよ。", "群れがもう町のそばまで来ている。まずはそれを押し返しておくれ。"] },
      { kill: [0, 1], n: 8, t: "白銀の氷峰の狼の群れを退ける" },
      { boss: 0, t: "永久凍土の霊廟で氷獄のフェンリルを倒す" },
      { talk: "helga", t: "町長ヘルガに最期を伝える", say: ["……そうかい。最後は、尾を振ったのかい。", "首に刺さっていたこの黒い羽根。これがあの子を縛っていたんだね。", "氷灯は消さないよ。あの子が帰ってくるとき、迷わないように。"] },
    ],
    gain: { g: 7000, x: 1, tome: ["lance", "roar"] },
  },
  {
    id: "m8", type: "main", name: "第八章　炎の心臓", npc: "helga", lv: 58, after: ["m7"],
    ask: ["黒い羽根を溶かせる炎は、ひとつしかない。南の火山、ボルカノの炉さ。", "鍛冶頭のドルガンに見せてごらん。あの頑固者なら、羽根の正体も知っているかもしれない。"],
    steps: [
      { talk: "dolgan", t: "鍛冶の町ボルカノの鍛冶頭ドルガンに会う", say: ["この羽根……溶けんのう。炉の火が、こいつを嫌がっておる。", "火山の底には「炎の心臓」がある。あれを魔王が握っておるうちは、どの炉も本気で燃えん。", "溶岩石を持ってこい。お前さんの刃に、心臓へ届くだけの熱を移してやる。"] },
      { mats: [7, 8], to: "dolgan", t: "溶岩石を8つドルガンに届ける", say: ["よし、上出来じゃ。鎚の音を聞いておれ。", "……できたぞ。これで魔王の鎧も紙と同じ。とは言わんが、板くらいにはなる。"] },
      { boss: 7, t: "溶岩の神殿で獄炎の魔王を倒す" },
      { talk: "dolgan", t: "鍛冶頭ドルガンと羽根を炉にくべる", say: ["燃えた。燃えたぞ。……む、煙が文字になりおった。", "「帳は檻である。我らは守られているのではない。閉じ込められているのだ」", "なんじゃ、こりゃあ。……のう星渡り。お前さん、帳の外から来たんじゃろう。外には、何がある？"] },
    ],
    gain: { g: 10000, x: 1, gear: [0, 3], tome: ["pillar", "skydive"] },
  },
  {
    id: "m9", type: "main", name: "第九章　落とされた星", npc: "dolgan", lv: 72, after: ["m8"],
    ask: ["帳が檻かどうか、星のことなら北の荒野じゃ。", "星見の宿場に、カイロスという変わり者がおる。あやつの望遠鏡はわしが磨いた。話くらい聞かせてくれるじゃろう。"],
    steps: [
      { talk: "kairos", t: "星見の宿場ステラの天文学者カイロスに会う", say: ["帳の外か。いい質問だ。誰も聞きたがらない、最高の質問だ。", "外には深淵がある。星を喰う、名前のない飢えだ。帳は檻であり、同時に盾でもある。どちらも正しい。", "この荒野の星は、喰われかけて落ちたのだ。喰い残しがまだ地下にいる。騎士の亡霊どもを越えて、見てきたまえ。"] },
      { kill: [1, 0], n: 10, t: "星骸の荒野の虚無の騎士を退ける" },
      { boss: 1, t: "星骸の地下牢で星喰いの巨人を倒す" },
      { talk: "kairos", t: "天文学者カイロスに報告する", say: ["巨人の腹から、星のかけらが出た？ 見せてくれ。……ああ、なんてことだ。これは君の星だ。", "君は喰われた星の、最後のかけらなのだ。だから帳を通り抜けられた。", "ルキフェルは帳を破って、外の星々を助けようとしているのかもしれない。だが帳が破れれば、この世界が先に喰われる。"] },
    ],
    gain: { g: 14000, x: 1, tome: 2 },
  },
  {
    id: "m10", type: "main", name: "第十章　月の裏側", npc: "kairos", lv: 82, after: ["m9"],
    ask: ["残る楔は二つ。月影の谷と、天空の果てだ。", "月の巫女ツクヨは、あの堕ちた天使と言葉を交わしたことがあるらしい。会ってみるといい。"],
    steps: [
      { talk: "tsukuyo", t: "月の隠れ里ルナリアの月の巫女ツクヨに会う", say: ["お待ちしておりました。月の裏で、あなたのお名前をうかがいましたので。", "ルキフェル様は、泣いておられました。「間に合わなかった」と、何度も。", "月の涙を集めてください。月の裏側へ、道を開きます。"] },
      { mats: [8, 8], to: "tsukuyo", t: "月の涙を8つ巫女に届ける", say: ["……満ちました。月蝕の回廊が、扉を開けます。", "宵の魔女は、楔に縛られた巫女。私の、姉です。どうか、帰してあげてください。"] },
      { boss: 8, t: "月蝕の回廊で宵の魔女を倒す" },
      { talk: "tsukuyo", t: "月の巫女ツクヨに伝える", say: ["姉は、笑っていましたか。……よかった。", "最後の楔は天空の果て。黄昏王アストラ。かつて、ルキフェル様の友だった御方です。"] },
    ],
    gain: { g: 18000, x: 1, tome: 2, gear: [5, 3] },
  },
  {
    id: "m11", type: "main", name: "第十一章　黄昏の玉座", npc: "tsukuyo", lv: 90, after: ["m10"],
    ask: ["天空の町セレスティアの祈祷長、ウリエラ様が力になってくださいます。", "風が冷たいところです。どうか、あたたかくして。"],
    steps: [
      { talk: "uriela", t: "天空の町セレスティアの祈祷長ウリエラに会う", say: ["黄昏王は、友を止められなかったことを悔い続けています。", "悔いは楔に染み、王は自分の影に座るだけの存在になりました。", "あの御方を玉座から解き放てば、すべての楔が清められます。……そして、深淵の門も開くでしょう。"] },
      { boss: 2, t: "天空の祭殿で黄昏王アストラを倒す" },
      { talk: "uriela", t: "祈祷長ウリエラに報告する", say: ["王は「友を頼む」と言い残されたのですね。", "ルキフェルは、砂海の果ての星廟にいます。深淵の玉座の、すぐ手前に。"] },
      { talk: "isolde", t: "王都のイゾルデに居場所を伝える", say: ["星廟……。師は、深淵の真上に立っているのね。", "たぶん、こうよ。帳はもう長くもたない。師は先に深淵を叩くつもりで、楔の力をかき集めていた。やり方は、最悪だけれど。", "お願い。師を止めて。それから……できれば、あの人の続きをやって。"] },
    ],
    gain: { g: 24000, x: 1, tome: 2, goods: { hp3: 5, mp2: 5 } },
  },
  {
    id: "m12", type: "main", name: "終章　深淵の呼び声", npc: "isolde", lv: 95, after: ["m11"],
    ask: ["深淵には三つの門がある。獣宮、星廟、そして玉座。", "獣宮の冥竜が門を守り、星廟にルキフェルが、玉座に深淵王がいる。", "全部、壊してきて。帰る場所は、私たちが守っておくから。"],
    steps: [
      { boss: 9, t: "深淵の獣宮で冥竜ニーズヘッグを倒す" },
      { boss: 10, t: "深淵の星廟で堕星神ルキフェルを倒す" },
      { boss: 11, t: "深淵の玉座で深淵王アビスを倒す" },
      { talk: "king", t: "国王レオンハルトに報告する", say: ["……空を見よ。帳が、朝日のように輝いておる。", "ルキフェルは最期に、己の翼で帳の裂け目をふさいだそうだな。イゾルデが、師の書を抱いて泣いておった。", "そなたの星は失われた。だが、そなたの帰る場所はここにある。アストリアは、いつまでも星渡りの故郷じゃ。", "さあ、祝いの宴じゃ！　……その前に、これを受け取ってくれ。我が国でいちばんの宝よ。"] },
    ],
    gain: { g: 60000, x: 0.5, tome: 3, sig: 1 },
  },
  // ---- サイド ----
  { id: "s1", type: "side", name: "ニナの星ひろい", npc: "nina", lv: 1, quest: 1, ask: ["あのね、きのうの夜、お星さまのかけらが落ちてきたの！", "でも、ひとりで村の外に行っちゃだめって。さがしてきてくれる？ きらきらしてるから、すぐわかるよ！"],
    steps: [{ spot: [12.6, 22.6], t: "村の南東で光るかけらを拾う", say: ["草のあいだに、小さな光のかけらが落ちている。ひとつめ。"] }, { spot: [-22, 2.5], t: "村の西の道でかけらを拾う", say: ["石のかげで、かけらが光っている。ふたつめ。"] }, { talk: "nina", t: "ニナにかけらを渡す", say: ["わあ！ やっぱり、お星さまだ！", "あのね、これ、おばあちゃんの本なの。むずかしくて読めないから、あげる！"] }],
    gain: { g: 60, x: 0.4, tome: "spark" } },
  { id: "s2", type: "side", name: "群れの癖", npc: "jorg", lv: 2, quest: 1, ask: ["家畜をやられた。草原狼を4頭、頼めるか。", "やつらは必ず、突っ込む前に身を沈める。そこに合わせて斬ればいい。言うほど簡単じゃないがな。"],
    steps: [{ kill: [4, 1], n: 4, t: "風渡りの草原で草原狼を倒す" }, { talk: "jorg", t: "猟師ヨルグに報告する", say: ["いい腕だ。足も速い。なら、これが使えるだろう。"] }],
    gain: { g: 110, x: 0.5, tome: "light" } },
  { id: "s3", type: "side", name: "畑の水どろぼう", npc: "tom", lv: 2, quest: 1, ask: ["大スライムが、畑の水をぜんぶ飲んじまうんだ。", "退治してくれたら、うちの飯をたらふく食わせてやる。"],
    steps: [{ kill: [4, 2], n: 2, t: "風渡りの草原で大スライムを倒す" }, { talk: "tom", t: "農夫トムに報告する", say: ["おお、水が戻ってきた！ 約束の飯だ。腹もちのいい食べ方も教えてやろう。"] }],
    gain: { g: 90, x: 0.5, tome: "frugal", goods: { bread: 4, stew: 1 } } },
  { id: "s4", type: "side", name: "見習いの詠唱練習", npc: "rita", lv: 6, ask: ["あの、魔力回復薬を2本、わけてもらえませんか？", "練習しすぎて、頭がくらくらで……。お礼に、先生にもらった本の写しを差し上げます！"],
    steps: [{ goods: ["mp1", 2], to: "rita", t: "魔力回復薬を2本リタに届ける", say: ["ありがとうございます！ ふう、生き返った……。", "詠唱のコツは、怖がらないこと、だそうです。わたしは怖いので、まず安全な場所に立ちます！"] }, { talk: "nox", t: "魔導書店のノクスに写しを見てもらう", say: ["ほう、リタの写しか。字は汚いが、内容は正しい。", "……むしろ、ここは原本より良くなっている。伝えておいてくれ。調子に乗るから、少しだけな。"] }, { talk: "rita", t: "リタに結果を伝える", say: ["ノクスさんが褒めた！？ 明日、槍が降りますね……！"] }],
    gain: { g: 200, x: 0.5, tome: ["seed", "sturdy"] } },
  { id: "s5", type: "side", name: "騎士団長の秘密", npc: "fay", lv: 4, ask: ["ねえねえ、騎士団長さんのひみつ、知りたい？", "毎朝、お魚を持って、どこかに行くの！ しらべてきて！"],
    steps: [{ talk: "albert", t: "騎士団長アルベルトに聞いてみる", say: ["さ、魚？ なんのことだ。わしは知らんぞ。", "……路地裏の黒いのには、近づかんでいい。いいな。"] }, { talk: "cat", t: "西の路地の黒猫を調べる", say: ["黒猫の首に、騎士団の紋が入った鈴がついている。", "足元には、きれいに食べ終わった魚の骨。"] }, { talk: "fay", t: "フェイに教える", say: ["やっぱり猫ちゃんだー！ だいじょうぶ、ひみつにする！", "これ、拾ったごほん！ おにいちゃんたちにあげる！"] }],
    gain: { g: 150, x: 0.4, tome: "wall" } },
  { id: "s6", type: "side", name: "城壁ひとまわり", npc: "leon", lv: 4, ask: ["交代の時間なのに、伝令が来なくて。", "東門のユーゴ、西門のエミール、それからマルクに「異常なし」を確かめてきてもらえませんか？"],
    steps: [{ talk: "hugo", t: "東門のユーゴに声をかける", say: ["異常なし！ あ、交代？ やった、腹が減ってたんだ。"] }, { talk: "emil", t: "西門のエミールに声をかける", say: ["……はっ！ 寝てません！ 異常なしです！"] }, { talk: "leon", t: "レオンに報告する", say: ["助かりました！ エミールは……寝てましたよね、きっと。", "これ、衛兵の支給品の余りです。使ってください。"] }],
    gain: { g: 260, x: 0.4, goods: { hp1: 3, defUp: 1 } } },
  { id: "s7", type: "side", name: "消えた積み荷", npc: "dirk", lv: 8, ask: ["街道で荷をゴブリンにやられちまった！", "中身はいいんだ。いや、よくないんだが、帳簿だけは取り返さねえと親方に殺される！"],
    steps: [{ kill: [4, 0], n: 8, t: "草原のゴブリンを懲らしめる" }, { spot: [30, 17], t: "村の東の野営地で帳簿を探す", say: ["壊れた木箱の下に、泥だらけの帳簿があった。", "最後の頁に「笛の音がしたら集まれ」と、ゴブリンの字で書き足されている。"] }, { talk: "dirk", t: "荷運びダークに帳簿を返す", say: ["これだ！ 命の恩人だぜ！", "笛？ 知らねえなあ。騎士団長に言っとくよ。ほら、積み荷の残りだ、持ってってくれ。"] }],
    gain: { g: 420, x: 0.6, gear: [3, 2] } },
  { id: "s8", type: "side", name: "幻のシチュー", npc: "paola", lv: 12, ask: ["うちの祖母の味を再現したいんだ。足りないのは、森の香木の香り。", "翡翠の森の香木を4つ、頼めるかい？ できたら真っ先に食べさせるよ。"],
    steps: [{ mats: [3, 4], to: "paola", t: "香木を4つパオラに届ける", say: ["これだよ、この香り！ ……ひと煮立ちさせて、と。", "さあ食べな！ どうだい？ ……泣くほどうまいかい。そりゃあ、よかった。"] }],
    gain: { g: 500, x: 0.6, goods: { stew: 4 } } },
  { id: "s9", type: "side", name: "名もない歌", npc: "viola", lv: 18, ask: ["続きが思い出せない歌があるの。旅の途中で、三人に一節ずつ教わったはずなのに。", "森の語り部、霧の里の少女、……最後は誰だったかしら。集めてきてくれない？"],
    steps: [{ talk: "oberon", t: "森の里の語り部オベロンに聞く", say: ["ああ、あの子守唄か。「星は落ちても　名は残る」。はじまりは、そうだったな。"] }, { talk: "elke", t: "霧の集落のエルケに聞く", say: ["おうた？ ……うん、知ってる。「名を呼ぶ声が　帳をくぐる」。鐘の音より、ずっと好き。"] }, { talk: "viola", t: "ヴィオラに歌を届ける", say: ["そう、それよ！ ……三人目は、あなたね。今、印が光ったもの。", "「声のするほうへ　おかえり」。これで完成。この歌は、あなたの歌だったのね。"] }],
    gain: { g: 900, x: 0.8, tome: 1 } },
  { id: "s10", type: "side", name: "盗まれた首飾り", npc: "giselle", lv: 30, ask: ["砂海へ送った首飾りが、砂賊に奪われましたの。", "取り返してくださいまし。傷がついていたら、あなたに差し上げますわ。つけられませんもの。"],
    steps: [{ kill: [5, 0], n: 8, t: "陽炎の砂海で砂賊を倒す" }, { talk: "giselle", t: "ジゼルに首飾りを見せる", say: ["まあ、鎖に傷が。……ほんの少し。見えないくらいの。", "でも、約束は約束。あなたの首元のほうが、似合いますわ。"] }],
    gain: { g: 1500, x: 0.7, gear: [5, 3] } },
  { id: "s11", type: "side", name: "妖精のうそ", npc: "pim", lv: 10, ask: ["妖精に「明日は晴れ」って言われたのに、ずっと雨なんだ。", "いじわるな妖精がいるんだよ。こらしめてきて！"],
    steps: [{ kill: [3, 2], n: 4, t: "翡翠の森の妖精を静める" }, { talk: "pim", t: "ピムに伝える", say: ["あ、晴れた！ ……え、妖精はうそをついてなかったの？ 「明日」がいつの明日か、言わなかっただけ？", "うーん、ずるい。でも、ちょっとすき。"] }],
    gain: { g: 380, x: 0.6, tome: ["calm", "mend"] } },
  { id: "s12", type: "side", name: "揺れる部屋", npc: "tilia", lv: 12, ask: ["二階のお部屋が揺れすぎて、お客様が酔ってしまうのです。", "梁にする香木を5つ、お願いできますか？"],
    steps: [{ mats: [3, 5], to: "tilia", t: "香木を5つティリアに届ける", say: ["これで揺れは半分に。残りの半分は、木の寝息ですから。"] }],
    gain: { g: 620, x: 0.6, goods: { spdUp: 2, mp1: 3 } } },
  { id: "s13", type: "side", name: "鳴りやまない鐘", npc: "elke", lv: 22, ask: ["鐘がね、ずっと鳴ってるの。眠れないの。", "モーガンおばあちゃんが、耐性薬があれば楽になるって……。"],
    steps: [{ goods: ["ward", 1], to: "elke", t: "耐性薬をエルケに届ける", say: ["にがい……。でも、ちょっと静かになった。ありがとう。"] }, { kill: [6, 2], n: 4, t: "鐘の音を運ぶ水魔を倒す" }, { talk: "elke", t: "エルケの様子を見る", say: ["聞こえない！ 鐘、止まった！", "これ、枕の下にあった本。ずっとこわくて開けられなかったけど、あなたなら平気だよね。"] }],
    gain: { g: 900, x: 0.7, tome: 1 } },
  { id: "s14", type: "side", name: "毒を薬に", npc: "tad", lv: 22, ask: ["毒袋を6つ集めてくれ。薬師長が、まとめて解毒薬にするんだと。", "素手で触るなよ。俺は昔、3日しびれた。"],
    steps: [{ mats: [6, 6], to: "tad", t: "毒袋を6つタッドに届ける", say: ["おう、きっちり6つ。薬師長から、お前さんの分も預かってる。"] }],
    gain: { g: 1000, x: 0.5, goods: { ward: 3, venom: 2, hp2: 2 } } },
  { id: "s15", type: "side", name: "琥珀の大口注文", npc: "farid", lv: 30, ask: ["王都から注文が入った。琥珀を8つ、急ぎでね。", "相場より色をつけるよ。商人は信用が命だからね。"],
    steps: [{ mats: [5, 8], to: "farid", t: "琥珀を8つファリドに届ける", say: ["完璧だ！ 約束どおり、はずませてもらうよ。"] }],
    gain: { g: 2600, x: 0.5, goods: { luck: 1 } } },
  { id: "s16", type: "side", name: "砂に消えた恋文", npc: "layla", lv: 32, ask: ["二十年前、隊商の男が恋文を落としたの。相手は、うちの母。", "北の砂丘のふもとだって話。もう読めなくてもいい。見つけてくれたら、一杯おごるわ。"],
    steps: [{ spot: [383, -72], t: "砂海の都の北で恋文を探す", say: ["半分埋まった革の筒。中の手紙は、砂に守られて読める。", "「帰ったら、店を出そう。君の名前の酒場を」"] }, { talk: "layla", t: "ライラに手紙を渡す", say: ["……ばかね。この店の名前、母さんの名前なのよ。", "ちゃんと、叶ってたんじゃない。"] }],
    gain: { g: 1800, x: 0.8, tome: ["tongue", "brawn"] } },
  { id: "s17", type: "side", name: "毛皮と氷晶", npc: "olaf", lv: 46, ask: ["氷晶を8つだ。氷灯の芯に使う。", "灯を切らすと、町が凍る。冗談じゃなくな。"],
    steps: [{ mats: [0, 8], to: "olaf", t: "氷晶を8つオラフに届ける", say: ["よし、これで冬を越せる。礼だ、俺が仕立てた。"] }],
    gain: { g: 3600, x: 0.5, gear: [4, 3] } },
  { id: "s18", type: "side", name: "雪だるまの帽子", npc: "liv", lv: 46, ask: ["雪だるまさんに、あったかい帽子をつくるの！", "もこもこの皮がいるんだ。草原の、獣の皮！"],
    steps: [{ mats: [4, 4], to: "liv", t: "獣の皮を4つリーヴに届ける", say: ["できた！ みて、にこにこしてる！", "……あれ？ 今、雪だるまさん、おじぎした？"] }],
    gain: { g: 1500, x: 0.4, tome: 1 } },
  { id: "s19", type: "side", name: "親方の金槌", npc: "rok", lv: 60, ask: ["溶岩ゴーレムの芯の石があれば、俺でも持てる軽い金槌が打てるはずなんだ。", "親方には内緒で、頼む！"],
    steps: [{ kill: [7, 3], n: 2, t: "紅蓮火山の溶岩ゴーレムを倒す" }, { talk: "rok", t: "弟子のロックに芯の石を渡す", say: ["おお……！ って、後ろに親方が！", "「ばかもの。道具は自分で選べ、と教えたじゃろう。……いい石だ。使え」……だって。へへ。"] }],
    gain: { g: 5200, x: 0.6, gear: [0, 3] } },
  { id: "s20", type: "side", name: "名を失った騎士", npc: "vesna", lv: 73, ask: ["荒野をさまよう騎士の長たちには、まだ守るべきものの記憶が残っています。", "二人だけでいい。剣を置かせてあげてください。"],
    steps: [{ kill: [1, 0, "chief"], n: 2, t: "虚無の騎士の族長を倒す" }, { talk: "vesna", t: "墓守ヴェスナに報告する", say: ["……名前がわかりました。ローランと、エミリア。きょうだいだったのですね。", "墓標に刻みます。ひとつだけ、名のない墓が残りますが。"] }],
    gain: { g: 7000, x: 0.8, tome: 2 } },
  { id: "s21", type: "side", name: "眠らない先生", npc: "pavel", lv: 72, ask: ["先生が何も食べてくれないんです。冒険者のシチューなら、匂いで釣れると思うのですが。"],
    steps: [{ goods: ["stew", 1], to: "kairos", t: "シチューをカイロスに届ける", say: ["む、この匂いは。……いや、あと三等星だけ。……だめだ、負けた。", "うまい。星がひとつ増えて見える。"] }, { talk: "pavel", t: "パーヴェルに伝える", say: ["食べた！？ 先生が！？ ……寝た！？ 奇跡だ……！"] }],
    gain: { g: 4200, x: 0.5, goods: { atkUp: 2, mp2: 2 } } },
  { id: "s22", type: "side", name: "満月の舞", npc: "mai", lv: 83, ask: ["満月の舞には、月の涙の首飾りが要るのです。", "宝飾師のルリに頼んであるのですが、石が足りないそうで。"],
    steps: [{ mats: [8, 5], to: "ruri", t: "月の涙を5つルリに届ける", say: ["まあ、粒ぞろい。ひと晩で仕上げますね。……はい、できました。月は待ってくれませんもの。"] }, { talk: "mai", t: "マイに首飾りを届ける", say: ["きれい……。見ていてくださいね。今夜の舞は、あなたに。"] }],
    gain: { g: 9000, x: 0.6, gear: [1, 3] } },
  { id: "s23", type: "side", name: "影の試し", npc: "hayate", lv: 84, ask: ["お前の足運び、悪くない。だが、刃を受けてばかりだ。", "敵の一撃が届く、その刹那に打ち返せ。5度できたら、わが一族の書を渡そう。"],
    steps: [{ tally: ["parry", 5], t: "見切りを5回決める" }, { talk: "hayate", t: "影の頭ハヤテに会う", say: ["……見えていたぞ、すべて。約束の書だ。"] }],
    gain: { g: 8000, x: 0.6, tome: "insight" } },
  { id: "s24", type: "side", name: "雲の端の群れ", npc: "rafa", lv: 91, ask: ["雷狼が雲の端を食い破ると、町が傾く。", "10頭。それだけ減れば、あとは私の槍で足りる。"],
    steps: [{ kill: [2, 1], n: 10, t: "天空の果ての雷狼を倒す" }, { talk: "rafa", t: "見張りのラファに報告する", say: ["町の傾きが戻った。……少し右に傾いていたのは、前からだ。"] }],
    gain: { g: 12000, x: 0.6, gear: [4, 3] } },
  { id: "s25", type: "side", name: "下界の花", npc: "eina", lv: 90, ask: ["森の香木って、花みたいな匂いがするんでしょう？", "一度でいいから、かいでみたいな。"],
    steps: [{ mats: [3, 6], to: "eina", t: "香木を6つエイナに届ける", say: ["……あまい。土の匂いも、する。", "いつか、自分の足で行くわ。そのときは案内してね。"] }],
    gain: { g: 9000, x: 0.4, tome: 1 } },
  // ---- 隠し ----
  { id: "h1", type: "hidden", name: "黒猫の導き", npc: "cat", lv: 10, when: () => P.goods.meat > 0, ask: ["黒猫が、鞄のあたりをじっと見つめている。", "焼き肉を差し出してみようか。"], yes: "焼き肉をあげる",
    start: () => { if (!--P.goods.meat) delete P.goods.meat; },
    steps: [{ spot: ["astria", -35.4, -15.6], t: "黒猫が消えた、西の城壁ぎわを調べる", say: ["崩れたれんがの奥に、小さな足あと。城の裏手へ続いている。"] }, { spot: ["astria", 12.2, 33.4], t: "足あとを追って、王城の裏を調べる", say: ["植えこみの下で、黒猫が古い木箱の上に座っている。", "「……遅い」。今、しゃべった？ 猫はもういない。箱の中には、一冊の書が残されていた。"] }],
    gain: { g: 1200, x: 0.8, tome: 2 } },
  { id: "h2", type: "hidden", name: "湖の声", lv: 20, at: ["mirte", -0.8, -16.8], found: "湖をのぞきこむ", ask: ["石段の先で、水の底から声がする。", "「……かえして。わたしの、なまえを、かえして」"], yes: "声に応える",
    steps: [{ kill: [6, 2], n: 6, t: "名前を飲みこんだ水魔を、霞の湿地で倒す" }, { spot: ["mirte", -0.8, -16.8], t: "湖の石段に戻る", say: ["水面に、知らない娘の姿が映っている。", "「思い出した。わたしは、ミルテ。この村の、はじまりのひと」", "光がひとすじ、手の中に残った。"] }],
    gain: { g: 3000, x: 1, tome: ["sanctuary", "skydive"] } },
  { id: "h3", type: "hidden", name: "八つの灯", lv: 40, when: () => P.beacons.length >= 8, at: ["astria", 0, -7.4], found: "噴水の星に触れる", ask: ["八つの星灯台をすべて灯したとき、噴水の星が震えはじめた。", "星の中に、九つ目の灯の場所が映っている。天空の果て、巨像たちの足元だ。"], yes: "星に手を伸ばす",
    steps: [{ kill: [2, 3], n: 3, t: "天空の果ての守護像を3体倒し、最後の火種を集める" }, { spot: ["astria", 0, -7.4], t: "噴水の星に火種を返す", say: ["九つの灯がひとつにつながり、夜空に線を描いた。", "星の中から、ひとふりの武器がゆっくりと降りてくる。まるで、ずっと待っていたように。"] }],
    gain: { g: 12000, x: 1, gear: [0, 4] } },
  { id: "h4", type: "hidden", name: "刃の前に立つ者", npc: "gare", lv: 30, when: () => P.equip.slice(1, 5).every((g) => g.plain), ask: ["……ほう。その姿で、ここまで来たか。", "鎧に頼らず、刃の前に立てる者を待っておった。その薄着のまま、族長を3体倒してみせよ。"], yes: "受けて立つ",
    steps: [{ kill: [null, 0, "chief"], n: 3, bare: 1, t: "薄着のまま（頭・胴・膝・靴は初期装備）、部族の長を倒す" }, { talk: "gare", t: "老剣士ガレに会う", say: ["うむ。傷だらけじゃが、良い目をしておる。", "わしが若いころに書いたものじゃ。笑うなよ。題は、気に入っとる。"] }],
    gain: { g: 5000, x: 1, tome: "bare" } },
  { id: "h5", type: "hidden", name: "呼吸を読む者", npc: "gare", lv: 25, when: () => (P.tally.parry || 0) >= 20, ask: ["お主、敵の一撃を弾きおるな。それも、まぐれではない。", "あと10度、見せてくれんか。老いぼれの最後の楽しみじゃ。"], yes: "見ていてください",
    steps: [{ tally: ["parry", 10], t: "見切りを10回決める" }, { talk: "gare", t: "老剣士ガレに会う", say: ["見えた。呼吸、半歩、そして刃。……わしが四十年かけたものを、お主は旅の中で掴んだのじゃな。", "これを継いでくれ。もう、思い残すことはない。……いや、飯がまだじゃったわ。"] }],
    gain: { g: 6000, x: 1, tome: "insight", gear: [5, 4] } },
  { id: "h6", type: "hidden", name: "言葉の塔", npc: "isolde", lv: 30, when: () => isMage() && (P.tally.chant || 0) >= 20, ask: ["あなたの詠唱、聞いていて気持ちがいいわ。言葉が、ちゃんと息をしている。", "師の書斎に、一冊だけ残っている本があるの。15回、最後まで言葉を切らさずに唱えられたら、譲るわ。"], yes: "挑戦する",
    steps: [{ tally: ["chant", 15], t: "詠唱の要る魔法を15回成功させる" }, { talk: "isolde", t: "イゾルデに会う", say: ["完璧。……師が聞いたら、きっと悔しがる。", "大切にして。私には、もう必要のない速さだから。"] }],
    gain: { g: 7000, x: 1, tome: "swift" } },
  { id: "h7", type: "hidden", name: "千の顔", npc: "bishop", lv: 30, when: () => careerPoints() >= 20, ask: ["あなたの魂には、いくつもの刻印が見えます。剣であり、杖であり、弓であった者よ。", "三人の神官に、その刻印を見せておいでなさい。星があなたを、ほんとうの名で呼ぶでしょう。"], yes: "巡礼に出る",
    steps: [{ talk: "selene", t: "ミルテの巫女セレネに刻印を見せる", say: ["まあ……。最初に転職を見届けたのは、わたくしでしたのに。もう、こんなに。"] }, { talk: "mikael", t: "セレスティアの神官ミカエルに刻印を見せる", say: ["天に近いこの場所でも、これほどの輝きは初めてです。"] }, { talk: "shion", t: "ルナリアの神職シオンに刻印を見せる", say: ["欠けて、満ちて、また欠けて。……よくぞ、ここまで。"] }, { talk: "bishop", t: "司教オルドに報告する", say: ["星が、あなたの名を呼びました。お聞きなさい。……そして、お取りなさい。それはあなたのために打たれたものです。"] }],
    gain: { g: 20000, x: 1, tome: 3, gear: [5, 4] } },
  { id: "h8", type: "hidden", name: "名のない墓標", lv: 73, after: ["s20"], at: ["stella", 17.6, 15.4], found: "名のない墓標を調べる", ask: ["ひとつだけ、名前の刻まれていない墓がある。", "石に触れると、声が聞こえた。「わが主は、まだ巨人の腹の中に」"], yes: "主の剣を探す",
    steps: [{ boss: 1, t: "星骸の地下牢で星喰いの巨人を倒し、折れた剣を取り戻す" }, { spot: ["stella", 17.6, 15.4], t: "墓標に剣を返す", say: ["折れた剣を墓の前に置く。風がやみ、荒野がしんと静まった。", "石の裏に、書が一冊。「これを読む者へ。星を、頼む」"] }],
    gain: { g: 15000, x: 1, tome: 3 } },
  { id: "h9", type: "hidden", name: "三代先の炎", npc: "dolgan", lv: 60, when: () => P.equip[0].rank === 4, ask: ["おい、その武器……！ 見せてみい。", "むう、伝説の業物じゃ。血が騒ぐわい。わしにも、これに並ぶ一本を打たせてくれんか。"], yes: "材料を集める",
    steps: [{ mats: [7, 12], to: "dolgan", t: "溶岩石を12個ドルガンに届ける", say: ["よし。あとは、溶岩ゴーレムの心石じゃ。3つあれば、三代先まで消えん火になる。"] }, { kill: [7, 3], n: 3, t: "溶岩ゴーレムから心石を集める" }, { talk: "dolgan", t: "鍛冶頭ドルガンに心石を渡す", say: ["かーん、かーん。……どうじゃ。お前さんの手にしか、なじまんように打った。", "わしの最高傑作じゃ。明日、もっといいのを打つがの。"] }],
    gain: { g: 5000, x: 1, gear: [0, 4] } },
  { id: "h10", type: "hidden", name: "城壁の英雄", npc: "albert", lv: 20, when: () => (P.tally.raid || 0) >= 5, ask: ["お前が退けた襲撃は、もう5度になる。騎士団の誰よりも多い。", "陛下からの預かりものがある。受け取る前に、もう一度だけ力を見せてくれ。"], yes: "引き受ける",
    steps: [{ raid: 1, t: "町への襲撃をもう1度退ける" }, { talk: "albert", t: "騎士団長アルベルトに会う", say: ["やはり、お前に渡すべきだった。城の宝物庫でいちばん古い書だ。", "……それと、あの路地の黒いのが、お前になついていてな。妬けるぞ。"] }],
    gain: { g: 15000, x: 1, tome: 3 } },
  ...routes12,
  // v15.1: 隠し職業の転職の書の依頼と、専用武器の「職の試練」（quest151.js）。
  ...(typeof quests151 !== "undefined" ? quests151 : []),
];
const Saga = (() => {
  const book = Object.fromEntries(tales.map((q) => [q.id, q]));
  const SLOT = 1800000;
  // ギルドの依頼。30分ごとの時刻とレベルから決まるので、誰が見ても同じ板になる。
  function bounty(id) {
    let [, slot, i, zone, form2, n] = id.split("_"),
      z = zones[+zone],
      kind = +form2,
      lv = z.lv,
      base = { id, type: "guild", lv, npc: "misha", ask: [], gain: { g: 0, x: 0.26, odds: 0.16 } };
    if (kind < 4)
      return {
        ...base,
        name: "討伐　" + z.enemies[kind],
        steps: [{ kill: [z.id, kind], n: +n, t: z.name + "の" + z.enemies[kind] + "を倒す" }],
        gain: { ...base.gain, g: Math.round((130 + lv * 30) * (kind === 3 ? 1.5 : 1)) },
      };
    if (kind === 4)
      return {
        ...base,
        name: "納品　" + z.mat,
        steps: [{ mats: [z.id, +n], t: z.mat + "を" + n + "個納める" }],
        gain: { ...base.gain, g: Math.round(110 + lv * 34) },
      };
    return {
      ...base,
      name: "大物　" + z.boss,
      steps: [{ boss: z.id, t: dungeons[z.id] + "の" + z.boss + "を倒す" }],
      gain: { ...base.gain, g: Math.round(260 + lv * 62), x: 0.4, odds: 0.34 },
    };
  }
  const find = (id) => book[id] || (/^b_/.test(id) ? bounty(id) : null);
  function board() {
    let slot = Math.floor(now() / SLOT),
      open2 = zones.filter((z) => z.lv <= P.lv + 3).sort((a, b) => b.lv - a.lv),
      r = seed(slot * 977 + 31),
      out = [];
    for (let i = 0; i < 4; i++) {
      let z = open2[Math.floor(r() * r() * Math.min(4, open2.length))] || zones[4],
        a = r(),
        kind = i === 3 ? 5 : a < 0.3 ? 0 : a < 0.55 ? 1 : a < 0.72 ? 2 : a < 0.82 ? 3 : 4,
        n = [6, 8, 4, 2, 5, 1][kind] + (kind < 3 ? Math.floor(r() * 4) : 0);
      out.push(["b", slot, i, z.id, kind, n].join("_"));
    }
    return out;
  }
  const refreshIn = () => SLOT - (now() % SLOT);
  // ---- 進み具合 ----
  const stepOf = (id) => {
    let q = find(id),
      s = P.tasks[id];
    return q && s ? q.steps[s.s] : null;
  };
  // ["町", u, v] は町の中、["zone", 地方, x, z] は地方の中心からの位置（m）、[x, z] はワールドの位置。
  const place = (v) => (v[0] === "zone" ? unitsOf({ x: hubs[v[1]].x + v[2], z: hubs[v[1]].z + v[3] }) : typeof v[0] === "string" ? unitsOf(townAt(townOf(v[0]), v[1], v[2])) : unitsOf({ x: v[0], z: v[1] }));
  const enough = (st) =>
    st.mats ? P.mats[st.mats[0]] >= st.mats[1] : st.goods ? (P.goods[st.goods[0]] || 0) >= st.goods[1] : true;
  function offered(q) {
    if (P.tasks[q.id] || P.done[q.id] || P.lv < q.lv) return false;
    if (P.quest < (q.quest ?? 2)) return false;
    if (q.after?.some((id) => !P.done[id])) return false;
    return !q.when || q.when();
  }
  // 住人の頭の上に出す印。毎コマ調べず、少し間をおいて作り直す。
  let marks = {},
    marksAt = -1e9;
  function survey() {
    marksAt = clock;
    marks = {};
    for (let q of tales) {
      if (q.npc && offered(q) && q.type !== "hidden") marks[q.npc] = "！";
      if (q.npc && offered(q) && q.type === "hidden") marks[q.npc] ??= "…";
    }
    for (let id in P.tasks) {
      let st = stepOf(id),
        who = st?.talk || st?.to;
      if (who) marks[who] = enough(st) ? "？" : marks[who];
    }
    if (P.quest < 2) marks.garudo = P.quest === 1 && P.kills < 3 ? "" : P.quest ? "？" : "！";
  }
  const mark = (id) => {
    if (clock - marksAt > 700 || clock < marksAt) survey();
    return marks[id] || "";
  };
  // 会話中に別の人が先に書を得たり、依頼の状態が変わることがある。
  function canStartBook(q) {
    if (q.book === undefined || offered(q)) return true;
    invitation155 = null;
    if (P.owed151?.includes(q.id)) toast("転職の書を受け取るまでお待ちください");
    else if (P.done[q.id]) toast("この依頼は達成済みです");
    else if (!free151(q.book)) toast(online && !registryReady ? "書の所持状況を確認中です" : "この書はすでに持ち主がいます。書が世界に還ると受注できます");
    else toast("依頼の条件をもう一度確認してください");
    return false;
  }
  let invitation155=null;
  function accept(id) {
    let q = find(id);
    if (!q || P.tasks[id] || P.boards?.includes(id) || !canStartBook(q)) return;
    if(q.mentor){
      // 煙幕などの短い効果は会話開始時だけ判定する。台帳と距離は承諾時にも確認。
      const valid=invitation155?.p===P&&invitation155.id===id;
      invitation155=null;
      if(!valid||!Mentors155.within(q.at))return toast("もう一度、依頼人のそばで話しかけてください");
    }
    if (q.type === "guild") {
      if (Object.keys(P.tasks).filter((k) => /^b_/.test(k)).length >= 3) return toast("依頼は3つまで受けられます");
    }
    q.start?.();
    P.tasks[id] = { s: 0, n: 0, b: baseOf(q.steps[0]) };
    if(q.mentor)P.tasks[id].mentor155=1;
    if(q.steps[0].alt155)P.tasks[id].altBase=T151(q.steps[0].alt155[0]);
    P.track = id;
    marksAt = -1e9;
    sound("quest");
    toast("依頼を受けた　" + q.name);
    save();
  }
  const baseOf = (st) => (st.tally ? P.tally[st.tally[0]] || 0 : st.raid ? P.tally.raid || 0 : 0);
  function advance(id,answer) {
    let q = find(id),
      s = P.tasks[id];
    if (!q || !s) return;
    let st = q.steps[s.s];
    if(!st)return;
    if(q.mentor){
      if(st.spot&&!Mentors155.within(st.spot))return toast("目的地の近くで調べてください");
      if(st.riddle&&st.riddle.answer!==answer)return toast("響きが途切れた。もう一度調べよう");
      if(st.kill&&s.n<st.n)return;
    }
    if ((st.mats || st.goods) && !enough(st)) return;
    if (st.mats) P.mats[st.mats[0]] -= st.mats[1];
    if (st.goods) {
      P.goods[st.goods[0]] -= st.goods[1];
      if (P.goods[st.goods[0]] <= 0) delete P.goods[st.goods[0]];
    }
    marksAt = -1e9;
    s.s++;
    s.n = 0;
    if (s.s < q.steps.length) {
      s.b = baseOf(q.steps[s.s]);
      P.track = id;
      sound("quest");
      toast("◆ " + q.steps[s.s].t);
      save();
      return;
    }
    finish(q);
  }
  // [初級〜秘奥の数字, 鍵, [魔法系統, それ以外]] のどれかで書を渡す。
  function tomeFor(v) {
    let key = typeof v === "number" ? pickTome(v) : Array.isArray(v) ? v[isMage() ? 0 : 1] : v;
    return giveTome(key);
  }
  function finish(q) {
    let g = q.gain,
      out = [];
    out.push(Atelier14.quest(q));
    if(g.seals){
      const r=rims12[q.rim];
      P.tokens12[r.id]+=g.seals;
      out.push(r.name+"の印 ×"+g.seals);
      if(g.signature12)out.push(obtain(gear(5,setList[34+3*r.id],4),true));
    }
    delete P.tasks[q.id];
    if (q.type !== "guild") P.done[q.id] = 1;
    else {
      P.tally.guild = (P.tally.guild || 0) + 1;
      // 同じ依頼は、貼り替えまで1度だけ。
      let slot = Math.floor(now() / SLOT);
      P.boards = [...(P.boards || []).filter((k) => +k.split("_")[1] >= slot - 1), q.id];
    }
    if (P.track === q.id) P.track = Object.keys(P.tasks).at(-1) || null;
    if (g.g) {
      P.gold += g.g;
      out.push(g.g + " G");
    }
    if (g.tome !== undefined) out.push(tomeFor(g.tome));
    if (g.odds && Math.random() < g.odds) out.push(tomeFor(q.lv >= 30 && Math.random() < 0.5 ? 1 : 0));
    if (g.gear) {
      let [slot, rank] = g.gear,
        lv = clamp(Math.max(q.lv, Math.min(P.lv, q.lv + 8)), 1, 100),
        it = gear(slot, setList[bandOf(lv)], rank, job()?.type ?? 0, slot ? 0 : job()?.el || 0);
      out.push(obtain(it, true));
    }
    // v15.1: 専用武器は、その職の「職の試練」を終えたときだけ授かる。
    if (g.sig151 !== undefined) out.push(obtain(signature(g.sig151, Math.max(60, P.lv)), true));
    // 転職の書は、ワールドの台帳を確かめてから渡す（quest151.js）。
    if (g.book !== undefined) owe151(q);
    for (let [k, n] of Object.entries(g.goods || {})) {
      giveGood(k, n);
      out.push(goods[k].name + " ×" + n);
    }
    let xp = Math.ceil(xpNeed(Math.max(1, q.lv)) * (g.x || 0)),
      up = gain(xp);
    marksAt = -1e9;
    sound("clear");
    announce(
      (q.type === "main" ? "" : q.type === "hidden" ? "隠しクエスト　" : q.type === "trial" ? "試練達成　" : "依頼達成　") + q.name.replace(/^職の試練　/, ""),
      "＋" + personalXp141(xp) + " EXP　" + out.join("　") + up,
      q.type === "hidden" ? "#e0b0ff" : q.type === "trial" ? "#ffc94d" : "#ffe3a0",
    );
    save();
  }
  function abandon(id) {
    delete P.tasks[id];
    if (P.track === id) P.track = Object.keys(P.tasks).at(-1) || null;
    marksAt = -1e9;
    save();
  }
  const bareNow = () => P.equip.slice(1, 5).every((g) => g.plain);
  // 倒した敵を、受けている依頼すべてに数える。
  function kill(e) {
    let msg = "";
    for (let id of Object.keys(P.tasks)) {
      let st = stepOf(id),
        s = P.tasks[id];
      if (!st) continue;
      if (st.boss !== undefined && e.boss && e.zone === st.boss) {
        advance(id);
        continue;
      }
      if (!st.kill || e.boss) continue;
      const quest = find(id);
      if (quest.book !== undefined) {
        if (!bookTarget151(st,e)) continue;
      } else {
        if (st.rim !== undefined && e.rim !== st.rim) continue;
        if (st.rim === undefined && e.rim !== undefined && quest.type !== "guild" && st.kill[0] !== null) continue;
        const [zone, kind, role] = st.kill, home2 = e.zone > 8 ? realms[e.zone].gate : e.zone;
        if (zone !== null && home2 !== zone) continue;
        if (kind != null && e.kind !== kind) continue;
        if (role && e.role !== role) continue;
      }
      if (st.bare && !bareNow()) continue;
      s.n++;
      if (s.n >= st.n) advance(id);
      else msg += "　" + find(id).name.replace(/^.*　/, "") + " " + s.n + "/" + st.n;
    }
    return msg;
  }
  function raidWon() {
    for (let id of Object.keys(P.tasks)) {
      let st = stepOf(id);
      if (st?.raid && (P.tally.raid || 0) - P.tasks[id].b >= st.raid) advance(id);
    }
  }
  function watch() {
    for (let id of Object.keys(P.tasks)) {
      let st = stepOf(id);
      if (!st) {
        delete P.tasks[id];
        continue;
      }
      // 旧版の討伐数が新しい目標値を超えていれば、追加討伐を要求しない。
      if(find(id)?.book!==undefined&&st.kill&&P.tasks[id].n>=st.n){advance(id);continue}
      if(st.alt155){
        const [key,count]=st.alt155;
        P.tasks[id].altBase??=T151(key);
        if(T151(key)-P.tasks[id].altBase>=count){advance(id);continue}
      }
      if (st.tally && (P.tally[st.tally[0]] || 0) - P.tasks[id].b >= st.tally[1]) advance(id);
    }
  }
  // 調べられる場所。隠しクエストの入口は、近づくまで何も表示しない。
  function spots() {
    let out = [];
    for (let id in P.tasks) {
      let st = stepOf(id);
      if(st?.spot&&!st.report155)out.push({ ...place(st.spot), name:"調べる", act:"spot",spot:id,seen:true });
    }
    for(let q of tales)if(q.at){
      if(!q.mentor){
        if(offered(q))out.push({...place(q.at),name:q.found,act:"spot",spot:"?"+q.id});
      }else if(Mentors155.nearby(q)){
        const st=stepOf(q.id);
        out.push({...place(q.at),name:q.found,act:"spot",spot:(st?.report155?"":st?"!":"?")+q.id});
      }
    }
    return out;
  }
  function inspect(id) {
    if (id[0] === "?") return offer(id.slice(1));
    if(id[0]==="!"){
      const k=id.slice(1),q=find(k);
      if(q?.mentor&&Mentors155.within(q.at)&&stepOf(k))scene("@"+k,["今、頼んでいるのはこのことだよ。",label(k)],[["q:no","依頼を続ける","gold"]]);
      return;
    }
    let q = find(id),
      st = stepOf(id);
    if (!st?.spot) return;
    if(q.mentor&&!Mentors155.within(st.spot))return;
    if(st.riddle){
      const r=st.riddle;
      return scene("",[r.prompt],r.answers.map((s,i)=>["q:answer:"+id+":"+i,s,""]));
    }
    if(st.report155)return scene("@"+id,st.say,[["q:next:"+id,"報告して書を受け取る","gold"]]);
    scene("", st.say, [["q:next:" + id, P.tasks[id].s === q.steps.length - 1 ? "手に取る" : "先へ進む", "gold"]]);
  }
  // ---- 会話 ----
  function scene(who, lines2, ends) {
    invitation155=null;
    view2.scene = { who, lines: lines2, i: 0, ends };
    show("scene");
  }
  function offer(id) {
    let q = find(id);
    if(!q || !canStartBook(q))return;
    if(q.mentor){
      if(!Mentors155.within(q.at))return;
      if(!Mentors155.approach(q)){
        const known=P.hints146?.includes("l"+q.book);
        if(known&&q.mentor.brokerOnly){
          return scene("@"+id,["情報屋から聞いてきたのね。"+q.mentor.rule,"今のあなたは "+q.mentor.progress()+"。支度ができたら、もう一度ここへ来て。"],[["q:no","立ち去る",""]]);
        }
        return scene("",[q.mentor.hush,...(known?[q.mentor.rule+"　現在 "+q.mentor.progress()]:[])],[["q:no","立ち去る",""]]);
      }
      scene("@"+id,q.ask,[["q:yes:"+id,q.yes,"gold"],["q:no","今はやめておく",""]]);
      invitation155={p:P,id};
      return;
    }
    scene(q.npc || "", q.ask, [
      ["q:yes:" + id, q.yes || "引き受ける", "gold"],
      ["q:no", "今はやめておく", ""],
    ]);
  }
  function talk(id) {
    let st = stepOf(id);
    scene(st.talk || st.to, st.say, [["q:next:" + id, st.to ? "渡す" : "わかった", "gold"]]);
  }
  const deeds2 = (k, id,choice) => {
    if (k === "offer") offer(id);
    else if (k === "talk") talk(id);
    else if (k === "yes") {
      hide();
      accept(id);
    } else if (k === "next") {
      hide();
      advance(id);
    } else if(k==="answer"){
      const st=stepOf(id);
      if(!st?.riddle||!Mentors155.within(st.spot))return true;
      hide();advance(id,+choice);
    } else if (k === "no") {invitation155=null;hide();}
    else if (k === "track") {
      P.track = P.track === id ? null : id;
      save();
      show(page, true);
    } else if (k === "drop") {
      abandon(id);
      show(page, true);
    } else if (k === "take") {
      accept(id);
      show(page, true);
    } else if (k === "hand") {
      advance(id);
      show(page, true);
    }
    return true;
  };
  // 住人に話しかけたときの選択肢
  function choices(npc) {
    let out = [];
    for (let id in P.tasks) {
      let st = stepOf(id),
        q = find(id);
      if ((st?.talk || st?.to) !== npc) continue;
      let ok = enough(st);
      out.push(button("q:talk:" + id, (ok ? "？ " : "… ") + q.name + (st.to ? "　" + countText(id) : ""), "wide" + (ok ? " gold" : ""), !ok));
    }
    for (let q of tales) if (q.npc === npc && offered(q)) out.push(button("q:offer:" + q.id, (q.type === "hidden" ? "…… " : "！ ") + (q.type === "hidden" ? "様子がいつもと違う" : q.name), "wide gold"));
    return out.join("");
  }
  function countText(id) {
    let st = stepOf(id),
      s = P.tasks[id];
    if (!st) return "";
    if (st.kill) return s.n + " / " + st.n;
    if (st.mats) return Math.min(P.mats[st.mats[0]], st.mats[1]) + " / " + st.mats[1];
    if (st.goods) return Math.min(P.goods[st.goods[0]] || 0, st.goods[1]) + " / " + st.goods[1];
    if(st.alt155){
      const [key,count]=st.alt155;
      return "見切り "+Math.min(st.tally[1],T151(st.tally[0])-s.b)+"/"+st.tally[1]+"　回避 "+Math.min(count,T151(key)-(s.altBase??T151(key)))+"/"+count;
    }
    if (st.tally) return Math.min(st.tally[1], (P.tally[st.tally[0]] || 0) - s.b) + " / " + st.tally[1];
    return "";
  }
  const label = (id) => {
    let st = stepOf(id);
    return st ? st.t + (countText(id) ? "　" + countText(id) : "") : "";
  };
  const nextTale = () => tales.find((q) => q.type === "main" && !P.done[q.id] && !P.tasks[q.id]);
  // 追跡中の依頼の文。なければ、次の章の受け方を案内する。
  function text() {
    if (P.track && stepOf(P.track)) return label(P.track);
    let m = Object.keys(P.tasks)[0];
    if (m) return label(m);
    let q = nextTale();
    if (!q) return "";
    return P.lv < q.lv ? "次の章　Lv." + q.lv + " から" : folkById[q.npc].name + "と話す";
  }
  function goal() {
    let id = P.track && stepOf(P.track) ? P.track : Object.keys(P.tasks)[0],
      st = id && stepOf(id);
    if (!st) {
      let q = nextTale();
      return q && P.lv >= q.lv ? folkById[q.npc] : null;
    }
    if (st.talk || st.to) return folkById[st.talk || st.to];
    if (st.spot) return place(st.spot);
    if (st.boss !== undefined && !st.kill) return gateOf(realms[st.boss]);
    if (st.raid) return Raid.place() || folkById.albert;
    if (st.mats && find(id).type === "guild" && enough(st)) return folkById.misha;
    let zone = st.kill ? st.kill[0] : st.mats ? st.mats[0] : null;
    if(zone===null&&!(st.kill&&find(id)?.book!==undefined))return null;
    if(st.rim!==undefined){
      let r=rims12[st.rim];
      if(Z.id!==zone||P.d>=0)return r;
      return enemies.filter(e=>e.rim===r.id&&e.kind===st.kill[1]&&alive(e)).sort((a,b)=>distance(P,a)-distance(P,b))[0]||r;
    }
    if(zone===null)zone=P.d<0?Z.id:4;
    if (Z.id !== zone || P.d >= 0) return { x: zones[zone].x + home.x, y: zones[zone].y + home.y };
    // 転職依頼は一撃が1ダメージになる相手を避け、倒せる相手へ道案内する。
    if(st.kill&&find(id)?.book!==undefined){
      const fits=enemies.filter(e=>bookTarget151(st,e)&&alive(e));
      const band=e=>e.lv<=P.lv+4?0:e.lv<P.lv+10?1:2;
      return fits.sort((a,b)=>band(a)-band(b)||distance(P,a)-distance(P,b))[0]||null;
    }
    const fits = enemies.filter((e) => !e.raid && e.rim===undefined && alive(e) && (!st.kill || ((st.kill[1] ?? e.kind) === e.kind && (!st.kill[2] || st.kill[2] === e.role))));
    return fits.sort((a, b) => distance(P, a) - distance(P, b))[0] || null;
  }
  return {
    find, board, refreshIn, offered, mark, accept, advance, abandon, kill, raidWon, watch, spots, inspect,
    act: deeds2, choices, label, text, goal, stepOf, enough, nextTale,
    catVisible: () => true,
  };
})();
