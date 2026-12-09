/* K-STAR Tarot — 카드 조합 엔진 (스테이징)
 *
 * 사용법 (브라우저)
 *   <script src="engine/compose.js"></script>
 *   KStarTarot.init({ major: <data/major.json>.cards, minor: <data/minor.json>.cards,
 *                     keywords: <data/i18n/keywords.json>, frames: <frames.json>.langs });
 *   const r = KStarTarot.compose({ cards: [{id:'minor-wands-03', reversed:false}, ...],
 *                                  theme: 'love', lang: 'ko' });
 *
 * 사용법 (Node/테스트)
 *   const T = require('./compose.js');
 *   const compose = T.createComposer({major, minor, keywords, frames});
 *   compose({cards, theme, lang});
 *
 * 반환: { perCard:[{title,text}], synthesis:{title,text}, action:string, combination:{...} }
 * - 같은 카드 조합·주제·언어면 항상 같은 글이 나온다(무작위 없음).
 * - 한 장이라도 달라지면 문장이 달라진다(종합운세가 카드 이름·원소 분포·인접 관계를 직접 쓴다).
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KStarTarot = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'id', 'th', 'vi', 'pt-BR', 'ar'];
  var THEME_KEYS = ['today', 'love', 'crush', 'reunion', 'soulmate', 'money',
    'idolCompatibility', 'fan', 'study', 'work', 'social', 'food'];

  var SCARY_KO = /이별|무너|반드시|절대|파멸|재앙|죽음|저주/;

  var THEME_ALIAS = {
    destiny: 'soulmate', idol: 'idolCompatibility', compatibility: 'idolCompatibility',
    daily: 'today', exam: 'study', job: 'work', relationship: 'social', meal: 'food',
    future: 'soulmate', 'future-love': 'soulmate', 'money-flow': 'money'
  };

  /* 원소 표기 통일: 메이저 데이터는 '땅', 마이너는 '흙' */
  var ELEM_FIX = { '땅': '흙', '지': '흙', '수': '물', '화': '불', '목': '공기', '금': '공기' };

  /* 원소 두 개가 만났을 때의 결 (인접 카드 상호작용) */
  var REL_PAIR = {
    '불|공기': 'fan', '공기|불': 'fan',
    '물|흙': 'root', '흙|물': 'root',
    '불|흙': 'warm', '흙|불': 'warm',
    '물|공기': 'talk', '공기|물': 'talk',
    '불|물': 'steam', '물|불': 'steam',
    '공기|흙': 'ground', '흙|공기': 'ground'
  };

  function clean(s) {
    return String(s).replace(/\s+/g, ' ').replace(/\s+([,.!?;:。、，])/g, '$1').trim();
  }

  function fill(tpl, vars) {
    return clean(tpl.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] === undefined || vars[k] === null ? '' : String(vars[k]);
    }));
  }

  function normalizeLang(lang) {
    if (!lang) return 'en';
    if (lang === 'pt') return 'pt-BR';
    if (lang === 'zh') return 'zh-Hans';
    if (lang === 'zh-CN') return 'zh-Hans';
    if (lang === 'zh-TW' || lang === 'zh-HK') return 'zh-Hant';
    return LANGS.indexOf(lang) >= 0 ? lang : 'en';
  }

  function normalizeTheme(theme) {
    if (!theme) return 'today';
    var t = String(theme);
    if (THEME_KEYS.indexOf(t) >= 0) return t;
    if (THEME_ALIAS[t]) return THEME_ALIAS[t];
    return 'today';
  }

  function elementOf(card) {
    var e = card.element || '';
    return ELEM_FIX[e] || e || '공기';
  }

  function createComposer(data) {
    if (!data || !data.major || !data.minor || !data.frames) {
      throw new Error('createComposer: {major, minor, keywords, frames} 가 필요합니다');
    }
    var frames = {};
    /* frames 는 frames.json 의 langs 객체(언어키 → 팩) 또는 {langs:{...}} 둘 다 허용 */
    var src = data.frames.langs || data.frames;
    LANGS.forEach(function (l) { if (src[l]) frames[l] = src[l]; });
    var keywords = data.keywords || {};

    var deck = {};
    data.major.forEach(function (c) { deck[c.id] = c; });
    data.minor.forEach(function (c) { deck[c.id] = c; });
    var byId = deck;

    function pack(lang) { return frames[normalizeLang(lang)] || frames.en; }

    function cardName(card, langCode) {
      if (card.name && card.name[langCode]) return card.name[langCode];
      var p = pack(langCode);
      if (card.suit && p.suitName && p.rankWords && p.namePattern) {
        var i = (card.num || 1) - 1;
        return fill(p.namePattern, { s: p.suitName[card.suit] || card.suit, r: p.rankWords[i] || String(card.num) });
      }
      if (card.name && card.name.en) return card.name.en;
      return card.id;
    }

    function kwList(card, dir, langCode) {
      if (!card.keywords || !card.keywords[dir]) return [];
      var raw = card.keywords[dir];
      if (card.arcana === 'major') return raw[langCode] || raw.en || [];
      if (langCode === 'ko') return raw.slice();
      return raw.map(function (k) {
        var e = keywords[k];
        if (!e) return k;
        return e[langCode] || e.en || k;
      });
    }

    function essenceOf(card, rev, langCode, theme) {
      /* 한국어 메이저는 기존 사이트의 주제별 해석을 쓰되, 겁주는·단정적 문장은 건너뛰고 기본 문장으로 */
      if (card.arcana === 'major' && langCode === 'ko' && card.themesKo && card.themesKo[theme]) {
        var t = card.themesKo[theme];
        var txt = (rev ? t.rev : t.up) || '';
        if (txt && !SCARY_KO.test(txt)) return txt;
      }
      if (card.arcana === 'major' && card.essenceRev) {
        return (rev ? card.essenceRev[langCode] : card.essence[langCode]) || '';
      }
      if (card.essence && card.essence[langCode]) return card.essence[langCode];
      return '';
    }

    /* 카드 조언은 ko/en/ja 만 들어 있다. 나머지 언어는 언어별 문장 틀로 만든다. */
    function adviceOf(card, langCode) {
      if (card.suit && langCode !== 'ko' && langCode !== 'en' && langCode !== 'ja') return '';
      return (card.advice && (card.advice[langCode] || card.advice.en)) || '';
    }

    /* 문장 중간에 들어갈 때 첫 글자만 소문자로 (대소문자 있는 언어) */
    var CASED = ['en', 'es', 'id', 'vi', 'pt-BR'];
    function soften(kw, langCode) {
      if (!kw || CASED.indexOf(langCode) < 0) return kw;
      if (kw.length > 1 && kw.charAt(1) === kw.charAt(1).toUpperCase() && /[A-Z]/.test(kw.charAt(1))) return kw;
      return kw.charAt(0).toLowerCase() + kw.slice(1);
    }

    function positionsFor(theme, langCode, given, count) {
      if (given && given.length) return given;
      var p = pack(langCode);
      var list = p.positions && p.positions[theme];
      if (list && list.length) return list;
      var out = [];
      for (var i = 0; i < count; i++) out.push(fill(p.ui.cardN, { n: i + 1 }));
      return out;
    }

    function analyze(entries) {
      var n = entries.length;
      var majors = 0, revs = 0;
      var elemCount = { '불': 0, '물': 0, '공기': 0, '흙': 0 };
      var suitCount = { wands: 0, cups: 0, swords: 0, pentacles: 0 };
      var minors = 0;
      entries.forEach(function (e) {
        if (e.card.arcana === 'major') majors++; else {
          minors++;
          if (e.card.suit) suitCount[e.card.suit] = (suitCount[e.card.suit] || 0) + 1;
        }
        if (e.rev) revs++;
        var el = elementOf(e.card);
        elemCount[el] = (elemCount[el] || 0) + 1;
      });
      var elOrder = ['불', '물', '공기', '흙'];
      var present = elOrder.filter(function (el) { return elemCount[el] > 0; });
      var domEl = present.slice().sort(function (a, b) {
        if (elemCount[b] !== elemCount[a]) return elemCount[b] - elemCount[a];
        return elOrder.indexOf(a) - elOrder.indexOf(b);
      })[0] || '공기';

      var domSuit = null, maxSuit = 0;
      ['wands', 'cups', 'swords', 'pentacles'].forEach(function (s) {
        if (suitCount[s] > maxSuit) { maxSuit = suitCount[s]; domSuit = s; }
      });
      var oneSuit = minors >= 2 && maxSuit === minors;

      var shape;
      if (n >= 2 && majors === n) shape = 'allMajor';
      else if (majors >= 2) shape = 'majorHeavy';
      else if (revs === n) shape = 'allRev';
      else if (revs === 0) shape = 'allUp';
      else if (oneSuit) shape = 'oneSuit';
      else shape = 'mixed';

      var rels = [];
      for (var i = 0; i < entries.length - 1; i++) {
        var a = elementOf(entries[i].card), b = elementOf(entries[i + 1].card);
        rels.push(a === b ? 'same' : (REL_PAIR[a + '|' + b] || 'warm'));
      }
      if (!rels.length) rels.push('solo');

      return {
        n: n, majors: majors, minors: minors, revs: revs, ups: n - revs,
        elemCount: elemCount, present: present, domEl: domEl,
        suitCount: suitCount, domSuit: domSuit, oneSuit: oneSuit,
        shape: shape, rels: rels
      };
    }

    function compose(opts) {
      opts = opts || {};
      var langCode = normalizeLang(opts.lang);
      var P = pack(langCode);
      var theme = normalizeTheme(opts.theme);
      var input = opts.cards || [];
      if (!input.length) throw new Error('compose: cards 가 비어 있습니다');
      if (input.length > 5) throw new Error('compose: 카드는 최대 5장');

      var entries = input.map(function (c) {
        var card = byId[c.id];
        if (!card) throw new Error('compose: 알 수 없는 카드 id ' + c.id);
        return { id: c.id, card: card, rev: !!c.reversed };
      });

      var f = analyze(entries);
      var positions = positionsFor(theme, langCode, opts.positions, entries.length);
      var syn = P.syn;
      var lensPack = P.lens && P.lens[theme] ? P.lens[theme] : (P.lensGeneric || { up: '', rev: '' });
      /* food(오늘 뭐 먹지): 카드 원소·수트에 맞는 실제 메뉴를 말합니다. */
      var FOOD = theme === 'food' && P.food ? P.food : null;
      function foodOf(card) {
        var e = FOOD && FOOD.elem ? (FOOD.elem[elementOf(card)] || FOOD.elem['공기']) : null;
        return e || { dish: '', alt: '', mood: '', reason: '' };
      }
      var domFood = FOOD ? foodOf({ element: f.domEl }) : null;

      /* ---------- 카드별 ---------- */
      var perCard = entries.map(function (e, i) {
        var dir = e.rev ? 'rev' : 'up';
        var kws = kwList(e.card, dir, langCode);
        var name = cardName(e.card, langCode);
        var revMark = e.rev ? (P.ui.revMark || '') : (P.ui.upMark || '');
        var pos = positions[i] || fill(P.ui.cardN, { n: i + 1 });
        var k1 = soften(kws[0] || '', langCode), k2 = soften(kws[1] || '', langCode);
        var lens = lensPack[dir] ? fill(lensPack[dir], { kw1: k1, kw2: k2, pos: pos, name: name }) : '';
        var essence = essenceOf(e.card, e.rev, langCode, theme);
        var advice = adviceOf(e.card, langCode);
        if (!advice && P.advTpl) advice = fill(P.advTpl, { k1: k1, k2: k2 });
        var revNote = (e.rev && e.card.arcana === 'minor') ? (P.ui.revNote || '') : '';
        var vars = { pos: pos, name: name, revMark: revMark, lens: lens, essence: essence, revNote: revNote, advice: advice, kw1: k1, kw2: k2 };
        var text = fill(P.cardText, vars);
        if (FOOD) {
          /* 음식 주제: 카드 일반 해석 대신, 이 카드의 원소·수트에 맞는 메뉴 한 접시를 제안합니다. */
          var fe = foodOf(e.card);
          var suitNote = FOOD.suit && FOOD.suit[e.card.suit || 'major'] ? FOOD.suit[e.card.suit || 'major'] : (FOOD.suit && FOOD.suit.major) || '';
          var foodLens = fill((e.rev ? FOOD.lens.rev : FOOD.lens.up), {
            dish: fe.dish, alt: fe.alt, mood: fe.mood, reason: fe.reason, kw1: k1, kw2: k2
          });
          var fvars = { pos: pos, name: name, revMark: revMark, lens: foodLens, suit: suitNote, kw1: k1, kw2: k2 };
          return {
            title: fill('{pos} · {name}{revMark}', fvars),
            text: fill(FOOD.cardText || P.cardText, fvars)
          };
        }
        return {
          title: fill('{pos} · {name}{revMark}', vars),
          text: text
        };
      });

      /* ---------- 종합 운세 ---------- */
      var parts = [];
      parts.push(syn.open[f.shape] || syn.open.mixed);

      var dist = f.present.map(function (el) {
        return (P.elementName[el] || el) + ' ' + f.elemCount[el];
      }).join(' · ');
      if (dist && syn.split && f.n > 1) parts.push(fill(syn.split, { dist: dist }));
      if (f.present.length > 1 && f.elemCount[f.domEl] > 1 && syn.dom) {
        parts.push(fill(syn.dom, { el: P.elementName[f.domEl] || f.domEl }));
      }

      var c1 = { name: cardName(entries[0].card, langCode), m1: entries[0].rev ? (P.ui.revMark || '') : '' };
      var arcText = f.rels.map(function (r) { return syn.arc[r] || syn.arc.solo; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' ');
      if (f.n >= 3) {
        var c2 = { name: cardName(entries[1].card, langCode), m2: entries[1].rev ? (P.ui.revMark || '') : '' };
        var c3 = { name: cardName(entries[f.n - 1].card, langCode), m3: entries[f.n - 1].rev ? (P.ui.revMark || '') : '' };
        parts.push(fill(syn.flow, { c1: c1.name, m1: c1.m1, c2: c2.name, m2: c2.m2, c3: c3.name, m3: c3.m3, arc: arcText }));
      } else if (f.n === 2) {
        var c2 = { name: cardName(entries[1].card, langCode), m2: entries[1].rev ? (P.ui.revMark || '') : '' };
        parts.push(fill(syn.flow2, { c1: c1.name, m1: c1.m1, c2: c2.name, m2: c2.m2, arc: arcText }));
      } else {
        parts.push(fill(syn.flow1, { c1: c1.name, m1: c1.m1, arc: arcText }));
      }

      var closeKey = f.domSuit && f.suitCount[f.domSuit] > 0 ? f.domSuit : 'major';
      if (!FOOD) parts.push(syn.close[closeKey] || syn.close.major);
      if (f.revs >= 2 && f.shape !== 'allRev' && syn.close.revHeavy) parts.push(syn.close.revHeavy);
      if (FOOD) {
        parts.push(fill(FOOD.syn, {
          dish: domFood.dish, alt: domFood.alt, mood: domFood.mood, reason: domFood.reason,
          el: P.elementName[f.domEl] || f.domEl
        }));
      } else if (syn.focus && syn.focus[theme]) parts.push(syn.focus[theme]);

      var actKey = f.domSuit && f.suitCount[f.domSuit] > 0 ? f.domSuit : 'major';
      var actionText;
      if (FOOD) actionText = fill(FOOD.act, { dish: domFood.dish, alt: domFood.alt, mood: domFood.mood, reason: domFood.reason });
      else if (P.themeAct && P.themeAct[theme]) actionText = P.themeAct[theme];
      else actionText = syn.act[actKey] || syn.act.major;
      var action = (P.ui.actPrefix || '') + actionText;

      return {
        perCard: perCard,
        synthesis: {
          title: fill(P.ui.synTitle + ' · ' + (P.elementName[f.domEl] || f.domEl), {}),
          text: parts.join(' ')
        },
        action: action,
        combination: {
          shape: f.shape, majors: f.majors, minors: f.minors, ups: f.ups, revs: f.revs,
          element: f.domEl, elementCounts: f.elemCount, suitCounts: f.suitCount,
          dominantSuit: f.domSuit, oneSuit: f.oneSuit, order: entries.map(function (e) { return e.id + (e.rev ? 'R' : ''); }),
          relations: f.rels
        }
      };
    }

    return compose;
  }

  var defaultCompose = null;

  var api = {
    LANGS: LANGS,
    THEME_KEYS: THEME_KEYS,
    init: function (data) {
      defaultCompose = createComposer(data);
      return api;
    },
    compose: function (opts) {
      if (!defaultCompose) throw new Error('KStarTarot.init({major, minor, keywords, frames}) 를 먼저 호출하세요');
      return defaultCompose(opts);
    },
    createComposer: createComposer,
    /* 테스트·디버그용 */
    analyzeCards: function (cards, data) {
      var c = createComposer(data);
      return c({ cards: cards, theme: 'today', lang: 'ko' }).combination;
    }
  };
  return api;
});
