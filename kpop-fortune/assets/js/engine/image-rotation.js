/*!
 * KPF Image Rotation — 아이돌 이미지 풀 · 일일 로테이션 (Phase 3-1)
 *
 *  images[] 스키마: { url, thumb, credit, license, taken, tags[], weight, active }
 *  기존 imageUrl 은 images[0] 으로 자동 변환(하위 호환).
 *
 *  표시 사진 선택 우선순위
 *    1) overrides 의 imagePin (날짜 지정 고정)
 *    2) 생일 · 데뷔 기념일 tags 사진 ('생일'/'birthday', '기념'/'debut')
 *    3) 시드 로테이션 seed.pick(images, todayKey()+memberId+'img', {weights})
 *       - 어제와 같은 사진이면 다음 사진으로 이동
 *
 *  기준 날짜는 Asia/Seoul 자정(seed.todayKey)이라 모든 기기에서 같은 날 같은 사진이 나옵니다.
 *  사진이 없으면 url 이 비고, 화면은 그룹 컬러 그라데이션 + 이니셜 아바타로 대체합니다.
 */
(function (global) {
  'use strict';

  function S() { return global.KPF && global.KPF.seed; }

  function todayKey() {
    var s = S();
    if (s && s.todayKey) return s.todayKey();
    return new Date().toISOString().slice(0, 10);
  }

  function shiftKey(dateKey, days) {
    var p = String(dateKey || todayKey()).split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    d.setUTCDate(d.getUTCDate() + (days || 0));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function str(v) { return v === undefined || v === null ? '' : String(v); }

  /* 이미지 1장 정규화 */
  function normalizeImage(raw, fallback) {
    if (!raw) return null;
    var o = typeof raw === 'string' ? { url: raw } : raw;
    var url = str(o.url || o.src || o.image || '').trim();
    if (!url) return null;
    var tags = Array.isArray(o.tags) ? o.tags.filter(Boolean).map(str) : (o.tags ? [str(o.tags)] : []);
    return {
      url: url,
      thumb: str(o.thumb || o.thumbnail || ''),
      credit: str(o.credit || (fallback && fallback.credit) || ''),
      license: str(o.license || (fallback && fallback.license) || ''),
      taken: str(o.taken || o.date || ''),
      tags: tags,
      weight: typeof o.weight === 'number' && o.weight > 0 ? o.weight : 1,
      active: o.active !== false
    };
  }

  /* 멤버의 images[] (없으면 imageUrl → images[0]) */
  function imagesOf(m, fallback) {
    if (!m) return [];
    var out = [];
    if (Array.isArray(m.images)) {
      m.images.forEach(function (raw) {
        var n = normalizeImage(raw, fallback);
        if (n) out.push(n);
      });
    }
    if (!out.length) {
      var url = str(m.imageUrl || m.photo || m.image || '').trim();
      if (url) {
        out.push(normalizeImage({
          url: url, thumb: m.thumb || '', credit: m.imageCredit || '',
          license: m.imageLicense || '', taken: m.imageTaken || '',
          tags: m.imageTags || [], weight: 1, active: true
        }, fallback));
      }
    }
    return out.filter(Boolean);
  }

  function pool(m) {
    return imagesOf(m).filter(function (i) { return i.active !== false && i.url; });
  }

  function tagMatch(img, words) {
    var tags = (img.tags || []).map(function (x) { return str(x).toLowerCase(); });
    for (var i = 0; i < words.length; i++) {
      if (tags.indexOf(words[i]) >= 0) return true;
    }
    return false;
  }

  /* 기념일(생일·데뷔일) 사진 인덱스 — 없으면 -1 */
  function eventIndex(m, dateKey) {
    var list = pool(m);
    if (!list.length) return -1;
    var md = str(dateKey).slice(5);
    var birth = str(m.birth).slice(5);
    if (birth && birth === md) {
      for (var i = 0; i < list.length; i++) {
        if (tagMatch(list[i], ['생일', 'birthday', 'birth', 'bday'])) return i;
      }
    }
    var g = m.group && global.KPF && global.KPF.data && global.KPF.data.group ? global.KPF.data.group(m.group) : null;
    var debut = str(m.groupDebut || (g && g.debut) || '').slice(5);
    if (debut && debut === md) {
      for (var j = 0; j < list.length; j++) {
        if (tagMatch(list[j], ['기념', '데뷔', 'debut', 'anniversary'])) return j;
      }
    }
    return -1;
  }

  function pinIndex(m, dateKey) {
    var pin = m && m.imagePin;
    if (!pin || typeof pin !== 'object') return -1;
    var idx = Number(pin.index);
    if (!isFinite(idx) || idx < 0) return -1;
    if (pin.date && pin.date !== 'always' && pin.date !== dateKey) return -1;
    var list = pool(m);
    return idx < list.length ? idx : -1;
  }

  /* 시드 기반 기본 선택 인덱스 */
  function baseIndex(m, dateKey) {
    var list = pool(m);
    if (!list.length) return -1;
    var s = S();
    var key = String(dateKey) + str(m.id) + 'img';
    var weights = list.map(function (x) { return typeof x.weight === 'number' && x.weight > 0 ? x.weight : 1; });
    var hit = null;
    if (s && s.pick) hit = s.pick(list, key, { weights: weights });
    if (!hit) {
      var h = s && s.hash ? s.hash(key) : 0;
      hit = list[h % list.length];
    }
    var idx = list.indexOf(hit);
    return idx < 0 ? 0 : idx;
  }

  /* 오늘의 사진 인덱스 (핀 > 기념일 > 시드 + 어제 회피) */
  function indexFor(m, dateKey) {
    var key = dateKey || todayKey();
    var list = pool(m);
    if (!list.length) return -1;
    var pin = pinIndex(m, key);
    if (pin >= 0) return pin;
    var ev = eventIndex(m, key);
    if (ev >= 0) return ev;
    var idx = baseIndex(m, key);
    if (list.length > 1) {
      var prev = baseIndex(m, shiftKey(key, -1));
      /* 어제 사진과 겹치면 다음 사진으로 (핀·기념일이 없는 경우에만) */
      if (prev >= 0 && idx === prev) idx = (idx + 1) % list.length;
    }
    return idx;
  }

  /**
   * 오늘의 표시 사진
   * @returns {{url:string, thumb:string, credit:string, license:string, taken:string, index:number, source:string, total:number}}
   */
  function forMember(m, dateKey) {
    var key = dateKey || todayKey();
    var list = pool(m);
    if (!list.length) {
      return { url: '', thumb: '', credit: '', license: '', taken: '', index: -1, source: 'none', total: 0 };
    }
    var idx = indexFor(m, key);
    var img = list[idx] || list[0];
    var src = pinIndex(m, key) >= 0 ? 'pin' : (eventIndex(m, key) >= 0 ? 'event' : 'seed');
    return {
      url: img.url, thumb: img.thumb || img.url, credit: img.credit, license: img.license,
      taken: img.taken, tags: img.tags || [], index: idx, source: src, total: list.length
    };
  }

  /* 데이터 로드 직후: 멤버의 표시 사진을 오늘 기준으로 채웁니다(화면 코드는 imageUrl 만 보면 됩니다). */
  function applyToMembers(members, dateKey) {
    if (!Array.isArray(members)) return members;
    var seen = {};
    members.forEach(function (m) {
      if (!m) return;
      if (!m.images || !m.images.length) m.images = imagesOf(m);
      if (m.imageUrl && m.imageUrlBase === undefined) m.imageUrlBase = m.imageUrl;
      var pick = forMember(m, dateKey);
      m.imagePick = pick;
      if (pick.url) {
        m.imageUrl = pick.url;
        m.imageThumb = pick.thumb;
        if (!m.imageCredit && pick.credit) m.imageCredit = pick.credit;
      }
      seen[m.id] = 1;
    });
    return members;
  }

  /* 관리자·점검 도구용: 사진 상태 분류 */
  function statusOf(m, dateKey) {
    var list = pool(m);
    if (!list.length) return 'missing';
    var now = dateKey || todayKey();
    var oldest = null;
    list.forEach(function (i) {
      var t = str(i.taken);
      var y = parseInt(t.slice(0, 4), 10);
      if (y && (!oldest || y < oldest)) oldest = y;
    });
    var nowY = parseInt(now.slice(0, 4), 10) || 2026;
    if (oldest && nowY - oldest >= 2) return 'old';
    return 'ok';
  }

  global.KPF = global.KPF || {};
  global.KPF.images = {
    todayKey: todayKey,
    shiftKey: shiftKey,
    normalizeImage: normalizeImage,
    imagesOf: imagesOf,
    pool: pool,
    indexFor: indexFor,
    baseIndex: baseIndex,
    eventIndex: eventIndex,
    pinIndex: pinIndex,
    forMember: forMember,
    applyToMembers: applyToMembers,
    statusOf: statusOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
