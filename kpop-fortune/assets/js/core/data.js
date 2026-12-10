/*!
 * KPF Data — 아이돌/타로 데이터 로더 + 스키마 어댑터 (v2)
 * 1순위: data/idols.json, data/tarot.json
 * 실패 시: assets/js/data/*-default.js 내장 데이터
 *
 * v2 (2026-12-08)
 *  - imageUrl(실제 사진) · active(노출 여부) · source · minor(참고 표시) 반영
 *  - 다중 그룹(member.groups) · 25개 이상 그룹 필터 지원(그룹별 인원·검색)
 *  - 생년월일 표기(YYYY-MM-DD / YYYY.MM.DD / YYYYMMDD) 정규화
 */
(function (global) {
  'use strict';
  var cache = null;

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]+/g, '');
  }

  var GROUP_FIX = {
    'le sserafim': 'lesserafim', 'lesserafim': 'lesserafim', '르세라핌': 'lesserafim',
    'stray kids': 'straykids', 'straykids': 'straykids', '스트레이 키즈': 'straykids',
    'newjeans': 'newjeans', '뉴진스': 'newjeans', 'seventeen': 'seventeen', '세븐틴': 'seventeen',
    'blackpink': 'blackpink', '블랙핑크': 'blackpink', 'bts': 'bts', '방탄소년단': 'bts',
    'day6': 'day6', '데이식스': 'day6', 'aespa': 'aespa', '에스파': 'aespa', 'ive': 'ive',
    '아이브': 'ive', 'twice': 'twice', '트와이스': 'twice', 'exo': 'exo', '엑소': 'exo'
  };

  function normalizeBirth(v) {
    if (!v) return '';
    var s = String(v).trim();
    var m = s.match(/^(\d{4})[.\-/]?(\d{1,2})[.\-/]?(\d{1,2})$/);
    if (!m) return s;
    return m[1] + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[3]).padStart(2, '0');
  }

  function groupId(raw, knownGroups) {
    if (!raw) return 'etc';
    var byId = knownGroups.filter(function (g) { return g.id === raw; })[0];
    if (byId) return byId.id;
    var byName = knownGroups.filter(function (g) { return g.name === raw || g.nameKo === raw; })[0];
    if (byName) return byName.id;
    var key = String(raw).toLowerCase();
    return GROUP_FIX[key] || GROUP_FIX[key.replace(/\s+/g, '')] || slug(key) || 'etc';
  }

  function normalizeIdols(raw) {
    var list = Array.isArray(raw) ? raw : (raw && raw.members) || [];
    var groupsRaw = (!Array.isArray(raw) && raw && raw.groups) || [];
    var palette = ['#C9A24A', '#C98F6E', '#8FA3B8', '#5F7FA8', '#B4796C', '#E0C089', '#7E8FA6', '#9FB39B', '#D8B36A', '#6E8C93', '#A8B6C8', '#CBB07C', '#4E6A93', '#D2A98F', '#8E9E7A', '#DBA99B'];

    var groups = groupsRaw.map(function (g) {
      return {
        id: g.id || slug(g.name),
        name: g.name || g.id, nameKo: g.nameKo || g.name || g.id,
        debut: g.debut || '', agency: g.agency || '', color: g.color || '#C9A24A',
        fandom: g.fandom || '', tags: g.tags || [],
        generation: g.generation || '', active: g.active !== false
      };
    });

    var members = list.map(function (m, i) {
      var gRaw = m.group || m.groupId || m.groupName || (m.groups && m.groups[0]);
      var gid = groupId(gRaw, groups);
      var extraGroups = (m.groups || []).map(function (x) { return groupId(x, groups); }).filter(function (x) { return x !== gid; });
      var gMeta = groups.filter(function (g) { return g.id === gid; })[0] || {};
      return {
        groupDebut: gMeta.debut || '',
        images: Array.isArray(m.images) ? m.images.slice() : [],
        imagePin: m.imagePin || null,
        id: m.id || (gid + '-' + i),
        group: gid,
        groups: [gid].concat(extraGroups),
        name: m.name || m.stageName || m.nameEn || '이름없음',
        nameEn: m.nameEn || m.nameEnFull || '',
        nameKo: m.nameKo || m.name || '',
        birth: normalizeBirth(m.birth || m.birthDate || m.birthday || ''),
        gender: (m.gender || 'F').toUpperCase().slice(0, 1),
        position: m.position || '',
        mbti: m.mbti || '',
        mbtiEstimated: !!m.mbtiEstimated,
        popularity: typeof m.popularity === 'number' ? m.popularity : (m.popularityScore || 80),
        photo: m.photo || '',
        imageUrl: m.imageUrl || m.image || m.photoUrl || '',
        imageCredit: m.imageCredit || '',
        active: m.active !== false,
        source: m.source || (raw && raw.source) || '',
        tags: m.tags || [],
        messages: m.messages || m.fandomMessageTemplates || [],
        debutSolo: m.debutSolo || ''
      };
    });

    /* 그룹 메타가 없으면 멤버에서 생성 */
    var have = {};
    groups.forEach(function (g) { have[g.id] = 1; });
    members.forEach(function (m) {
      if (!have[m.group]) {
        have[m.group] = 1;
        var sample = list.filter(function (x) { return groupId(x.group || x.groupId, groups) === m.group; })[0] || {};
        groups.push({
          id: m.group,
          name: sample.groupRaw || sample.group || m.group,
          nameKo: sample.group || m.group,
          debut: '', agency: '', fandom: '', tags: [], generation: '',
          color: palette[groups.length % palette.length], active: true
        });
      }
    });

    return {
      version: (raw && raw.version) || 1,
      updated: (raw && raw.updated) || '',
      source: (raw && raw.source) || '',
      groups: groups,
      members: members.filter(function (m) { return !!m.birth || true; })
    };
  }

  var SPREAD_STYLE = {
    today: { emoji: '🌙' }, love: { emoji: '💜' }, crush: { emoji: '💫' }, reunion: { emoji: '🕯️' },
    destiny: { emoji: '🌸', themeKey: 'soulmate' }, money: { emoji: '🪙' }, idol: { emoji: '🎤', themeKey: 'idolCompatibility' }
  };

  var DEFAULT_DECKS = [{
    id: 'neon-v1', name: '네온 기본 덱', back: 'assets/tarot/neon-v1/back.webp',
    path: 'assets/tarot/neon-v1/{id}.webp', thumbPath: 'assets/tarot/neon-v1/thumb/{id}.webp',
    credit: 'Rider-Waite-Smith (1909, 퍼블릭 도메인) / Wikimedia Commons', unlock: 'free', default: true, status: 'live', ratio: '3:5'
  }];

  function normalizeDecks(raw) {
    var decks = (!Array.isArray(raw) && raw && raw.decks) || [];
    if (!decks.length) decks = DEFAULT_DECKS;
    return decks.map(function (d, i) {
      return {
        id: d.id || ('deck-' + i),
        name: d.name || d.id || '기본 덱',
        back: d.back || '',
        path: d.path || '',
        thumbPath: d.thumbPath || '',
        credit: d.credit || '',
        unlock: d.unlock || 'free',
        default: !!d.default || i === 0,
        status: d.status || 'live',
        ratio: d.ratio || '3:5'
      };
    });
  }

  function normalizeTarot(raw) {
    var cards = Array.isArray(raw) ? raw : ((raw && raw.cards) || []);
    var spreads = (!Array.isArray(raw) && raw && raw.spreads) || [];
    if (!spreads.length && global.KPF_DEFAULT_TAROT) spreads = global.KPF_DEFAULT_TAROT.spreads || [];
    var decks = normalizeDecks(raw);

    cards = cards.map(function (c, i) {
      var themes = {};
      var t = c.themes || {};
      Object.keys(t).forEach(function (k) {
        var map = { soulmate: 'destiny', idolCompatibility: 'idol' };
        var key = map[k] || k;
        if (t[k] && (t[k].upright || t[k].reversed)) themes[key] = t[k];
      });
      var kw = c.keywords || {};
      var num = String(c.num !== undefined ? c.num : (typeof c.id === 'number' ? c.id : i));
      /* 카드 id는 문자열(major-00)로 확장하되, 기존 숫자 id는 별칭으로 유지 */
      var id = typeof c.id === 'string' ? c.id : ('major-' + String(num).padStart(2, '0'));
      var aliases = [];
      (c.aliasIds || []).forEach(function (a) { aliases.push(a); });
      aliases.push(num, c.id, i);
      return {
        id: id,
        aliasIds: aliases.filter(function (a, idx) { return a !== undefined && a !== null && aliases.indexOf(a) === idx; }),
        deck: c.deck || decks[0].id,
        arcana: c.arcana || (id.indexOf('minor-') === 0 ? 'minor' : 'major'),
        suit: c.suit || '',
        num: num,
        name: c.nameKo || c.name || ('카드 ' + i),
        en: c.nameEn || c.en || c.name || '',
        element: c.element || '',
        keywords: { up: kw.up || c.keywordsUpright || [], rev: kw.rev || c.keywordsReversed || [] },
        upright: c.upright || '', reversed: c.reversed || '', advice: c.advice || '',
        image: c.image || '', thumb: c.thumb || '',
        themes: themes
      };
    });

    spreads = spreads.map(function (s) {
      var style = SPREAD_STYLE[s.id] || {};
      return {
        id: s.id, name: s.name, emoji: s.emoji || style.emoji || '✦', desc: s.desc || '',
        cards: s.cards || (s.positions ? s.positions.length : 1),
        positions: s.positions || ['메시지'], intro: s.intro || '', closing: s.closing || '',
        themeKey: s.themeKey || style.themeKey || s.id
      };
    });

    var byId = {};
    cards.forEach(function (c) {
      byId[c.id] = c;
      (c.aliasIds || []).forEach(function (a) { byId[String(a)] = byId[String(a)] || c; });
    });

    return { version: (raw && raw.version) || 1, decks: decks, spreads: spreads, cards: cards, byId: byId };
  }

  /* 덱 경로 템플릿({id}) → 실제 이미지 주소 */
  function cardImagePath(card, deckId, thumb) {
    if (!card) return '';
    if (thumb && card.thumb) return card.thumb;
    if (!thumb && card.image) return card.image;
    var tarot = cache && cache.tarot;
    var deck = ((tarot && tarot.decks) || []).filter(function (d) { return d.id === (deckId || card.deck); })[0] || ((tarot && tarot.decks) || [])[0];
    if (!deck) return '';
    var tpl = thumb ? (deck.thumbPath || deck.path) : deck.path;
    if (!tpl) return '';
    return tpl.replace('{id}', card.id);
  }


  function ageOf(birth, today) {
    if (!birth) return null;
    var p = birth.split('-').map(Number);
    var t = today || (global.KPF.saju ? global.KPF.saju.todayParts() : { y: 2026, m: 12, d: 8 });
    var age = t.y - p[0];
    if (t.m < p[1] || (t.m === p[1] && t.d < p[2])) age -= 1;
    return age;
  }

  function decorate(list) {
    var today = global.KPF.saju ? global.KPF.saju.todayParts() : { y: 2026, m: 12, d: 8 };
    list.forEach(function (m) {
      m.age = ageOf(m.birth, today);
      m.minor = m.age !== null && m.age < 19; /* 참고 표시용 — 노출·궁합 제한에는 사용하지 않습니다. */
      localizeMember(m);
    });
    /* Phase 3-1: 오늘의 사진(핀 > 기념일 > 시드 로테이션)을 imageUrl 에 얹습니다. */
    if (global.KPF.images && global.KPF.images.applyToMembers) {
      try { global.KPF.images.applyToMembers(list); } catch (e) { }
    }
    return list;
  }

  /* ---------- 표시 이름·포지션·태그를 현재 언어로 (한국어 데이터는 그대로 보관) ---------- */
  function curLang() {
    return (global.KPF.i18n && global.KPF.i18n.current) ? global.KPF.i18n.current() : 'ko';
  }
  function trTerm(kind, v) {
    try {
      if (global.KPF.i18n && global.KPF.i18n.term) return global.KPF.i18n.term(kind, v);
    } catch (e) { }
    return v;
  }
  function sep() {
    try {
      if (global.KPF.i18n && global.KPF.i18n.listSep) return global.KPF.i18n.listSep();
    } catch (e) { }
    return ', ';
  }
  function localizeMember(m) {
    if (!m || m.__loc) return;
    m.__loc = true;
    var nameKo = m.nameKo || m.name || '';
    var nameEn = m.nameEn || m.name || nameKo;
    var posKo = m.position || '';
    var tagsKo = Array.isArray(m.tags) ? m.tags.slice() : [];
    try {
      Object.defineProperty(m, 'name', {
        configurable: true, enumerable: true,
        get: function () { return curLang() === 'ko' ? nameKo : nameEn; },
        set: function (v) { nameKo = v; }
      });
      Object.defineProperty(m, 'position', {
        configurable: true, enumerable: true,
        get: function () {
          if (curLang() === 'ko' || !posKo) return posKo;
          return posKo.split(/,\s*/).map(function (t) { return trTerm('pos', t); }).join(sep());
        },
        set: function (v) { posKo = v; }
      });
      Object.defineProperty(m, 'tags', {
        configurable: true, enumerable: true,
        get: function () {
          if (curLang() === 'ko') return tagsKo;
          return tagsKo.map(function (t) { return trTerm('tag', t); });
        },
        set: function (v) { tagsKo = v; }
      });
    } catch (e) { }
  }

  /* ---------- 저장소 data/overrides.json 병합 (운영자 커밋 반영) ---------- */
  function applyFileOverrides(idols, tarot, ov) {
    if (!ov) return;
    var im = ov.idols || {};
    idols.members.forEach(function (m) {
      var p = im[m.id];
      if (!p) return;
      var patch = Object.assign({}, p);
      var active = patch.active;
      delete patch.active;
      Object.assign(m, patch);
      if (active === false) m.active = false;
      if (active === true) m.active = true;
    });
    /* 파일에서 새로 추가한 멤버 */
    Object.keys(im).forEach(function (id) {
      if (idols.members.some(function (m) { return m.id === id; })) return;
      var p = Object.assign({ id: id }, im[id]);
      if (!p.birth) return;
      idols.members.push(p);
    });
    var gm = ov.groups || {};
    idols.groups.forEach(function (g) { if (gm[g.id]) Object.assign(g, gm[g.id]); });

    var t = ov.tarot || {};
    var cards = t.cards || {};
    tarot.cards.forEach(function (c) {
      var p = cards[c.id] !== undefined ? cards[c.id] : (typeof c.id === 'number' ? cards['major-' + String(c.id).padStart(2, '0')] : undefined);
      if (p) Object.assign(c, p);
    });
    (t.spreads || []).forEach(function (s) {
      var hit = tarot.spreads.filter(function (x) { return x.id === s.id; })[0];
      if (hit) Object.assign(hit, s);
    });
  }

  function load() {
    if (cache) return Promise.resolve(cache);
    var store = global.KPF.store;
    var idolsP = getJSON('data/idols.json').catch(function () { return global.KPF_DEFAULT_IDOLS; });
    var tarotP = getJSON('data/tarot.json').catch(function () { return global.KPF_DEFAULT_TAROT; });
    var ovP = getJSON('data/overrides.json').catch(function () { return null; });
    return Promise.all([idolsP, tarotP, ovP]).then(function (res) {
      var idols = normalizeIdols(res[0] || { members: [], groups: [] });
      var tarot = normalizeTarot(res[1] || { cards: [], spreads: [] });
      applyFileOverrides(idols, tarot, res[2] || null);
      var mergedIdols = store.applyIdolOverrides(idols);
      var mergedTarot = store.applyTarotOverrides(tarot);
      /* store 병합 결과에는 덱·카드 색인이 없으므로 여기서 다시 채웁니다. */
      mergedTarot.decks = tarot.decks;
      mergedTarot.byId = {};
      mergedTarot.cards.forEach(function (c) {
        mergedTarot.byId[c.id] = c;
        (c.aliasIds || []).forEach(function (a) {
          var k = String(a);
          if (!mergedTarot.byId[k]) mergedTarot.byId[k] = c;
        });
      });
      decorate(mergedIdols.members);
      cache = {
        idols: mergedIdols,
        tarot: mergedTarot,
        groups: mergedIdols.groups,
        members: mergedIdols.members,
        groupMap: mergedIdols.groups.reduce(function (o, g) { o[g.id] = g; return o; }, {}),
        memberMap: mergedIdols.members.reduce(function (o, m) { o[m.id] = m; return o; }, {}),
        notices: ((res[2] && res[2].notices) || []).filter(function (n) { return n && n.text; }),
        featured: (res[2] && res[2].featured) || null,
        overridesFile: !!res[2]
      };
      cache.stats = stats();
      return cache;
    });
  }

  function stats() {
    if (!cache) return { members: 0, groups: 0, active: 0 };
    return {
      members: cache.members.length,
      groups: cache.groups.length,
      active: cache.members.filter(function (m) { return m.active !== false; }).length
    };
  }

  function reload() { cache = null; return load(); }
  function group(id) { return cache ? cache.groupMap[id] : null; }
  function member(id) { return cache ? cache.memberMap[id] : null; }
  /* 아이돌 표시 이름 — 한국어가 아니면 nameEn(로마자) 우선 */
  function dispName(m) {
    if (!m) return '';
    var lang = (global.KPF.i18n && global.KPF.i18n.current) ? global.KPF.i18n.current() : 'ko';
    if (lang === 'ko') return m.nameKo || m.name || '';
    return m.nameEn || m.name || '';
  }
  function card(id) {
    if (!cache || !cache.tarot) return null;
    return cache.tarot.byId[String(id)] || null;
  }
  function deck(id) {
    if (!cache || !cache.tarot) return null;
    var decks = cache.tarot.decks || [];
    return decks.filter(function (d) { return d.id === id; })[0] || decks.filter(function (d) { return d.default; })[0] || decks[0] || null;
  }

  /* 그룹 목록 + 인원 (필터 UI용) */
  function groupsWithCounts(opts) {
    opts = opts || {};
    if (!cache) return [];
    var counts = {};
    cache.members.forEach(function (m) {
      if (m.active === false && !opts.includeInactive) return;
      (m.groups || [m.group]).forEach(function (g) { counts[g] = (counts[g] || 0) + 1; });
    });
    return cache.groups.map(function (g) {
      return { id: g.id, name: g.name, nameKo: g.nameKo, color: g.color, fandom: g.fandom, count: counts[g.id] || 0 };
    }).filter(function (g) { return g.count > 0 || opts.includeEmpty; })
      .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
  }

  function filterMembers(opts) {
    opts = opts || {};
    if (!cache) return [];
    var list = cache.members.slice();
    if (!opts.includeInactive) list = list.filter(function (m) { return m.active !== false; });
    if (opts.gender && opts.gender !== 'all') list = list.filter(function (m) { return m.gender === opts.gender; });
    if (opts.group && opts.group !== 'all') list = list.filter(function (m) { return (m.groups || [m.group]).indexOf(opts.group) >= 0; });
    if (opts.favoritesOnly) {
      var favs = global.KPF.store.favorites();
      list = list.filter(function (m) { return favs.indexOf(m.id) >= 0; });
    }
    if (opts.q) {
      var q = opts.q.trim().toLowerCase();
      list = list.filter(function (m) {
        var g = cache.groupMap[m.group] || {};
        return (m.name + (m.nameEn || '') + (m.nameKo || '') + (m.position || '') + (m.tags || []).join('') +
          (g.name || '') + (g.nameKo || '')).toLowerCase().indexOf(q) >= 0;
      });
    }
    var sort = opts.sort || 'popular';
    if (sort === 'popular') list.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
    else if (sort === 'name') list.sort(function (a, b) { return String(a.nameKo || a.name).localeCompare(String(b.nameKo || b.name), 'ko'); });
    else if (sort === 'birth') list.sort(function (a, b) { return String(a.birth).localeCompare(String(b.birth)); });
    else if (sort === 'group') list.sort(function (a, b) {
      var ga = (cache.groupMap[a.group] || {}).name || '', gb = (cache.groupMap[b.group] || {}).name || '';
      return ga.localeCompare(gb) || String(a.nameKo || a.name).localeCompare(String(b.nameKo || b.name), 'ko');
    });
    return list;
  }

  function loc(m) {
    if (m) localizeMember(m);
    return m;
  }

  global.KPF = global.KPF || {};
  global.KPF.data = {
    load: load, reload: reload, group: group, member: member, dispName: dispName, loc: loc, card: card, deck: deck,
    cardImagePath: cardImagePath,
    filterMembers: filterMembers,
    groupsWithCounts: groupsWithCounts, stats: stats, ageOf: ageOf,
    normalizeIdols: normalizeIdols, normalizeTarot: normalizeTarot, normalizeBirth: normalizeBirth,
    get: function () { return cache; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
