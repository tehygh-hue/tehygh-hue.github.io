#!/usr/bin/env python3
"""i18n 사전 빌드 — 키 기반 ko/en JSON을 생성합니다.

- 입력: tools/i18n-legacy-en.json (기존 i18n.js에 있던 한국어→영어 사전, 호환용 alias)
- 출력: i18n/ko.json, i18n/en.json, data/i18n-meta.json

키 규칙: page.section.item  (예: fortune.tab.love)
값은 문자열 또는 복수형 객체({"one": "...", "other": "..."})입니다.
실행: python3 tools/build_i18n.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# key: (ko, en)
KEYS = {
    # 브랜드 · 내비
    "brand.name": ("K-STAR", "K-STAR"),
    "brand.sub": ("사주", "Fate"),
    "nav.home": ("홈", "Home"),
    "nav.idols": ("아이돌", "Idols"),
    "nav.match": ("궁합", "Match"),
    "nav.tarot": ("타로", "Tarot"),
    "nav.my": ("MY", "MY"),
    "nav.admin": ("관리", "Admin"),
    "nav.login": ("로그인", "Log in"),
    "nav.stars": ("별 포인트", "Star points"),
    # 공통
    "common.close": ("닫기", "Close"),
    "common.later": ("나중에", "Later"),
    "common.save": ("저장", "Save"),
    "common.edit": ("수정", "Edit"),
    "common.delete": ("삭제", "Delete"),
    "common.add": ("추가", "Add"),
    "common.viewAll": ("전체 보기", "See all"),
    "common.more": ("더 보기", "More"),
    "common.search": ("검색", "Search"),
    "common.free": ("무료", "Free"),
    "common.beta": ("베타", "Beta"),
    "common.premium": ("프리미엄", "Premium"),
    "common.today": ("오늘", "Today"),
    "common.loading": ("불러오는 중…", "Loading…"),
    "common.soon": ("준비 중", "Coming soon"),
    "common.share": ("공유하기", "Share"),
    "common.saveImage": ("이미지 저장", "Save image"),
    "common.copy": ("복사", "Copy"),
    "common.copied": ("복사했어요", "Copied"),
    "common.minutes": ("분", "min"),
    "common.people": ("명", "people"),
    "common.days": ("일", "days"),
    "common.points": ("점", "pts"),
    "common.retry": ("다시 시도", "Try again"),
    # 홈
    "home.hero.kicker": ("✦ 오늘의 기운을 읽는 사주 엔진", "✦ A saju engine for today's energy"),
    "home.hero.title1": ("내 사주로 보는", "My saju, my"),
    "home.hero.title2": ("최애와의 궁합", "bias compatibility"),
    "home.hero.lead": (
        "생년월일로 읽은 나의 기본 타입과 오늘의 기운으로, 아이돌과의 인연을 숫자로 확인하세요.",
        "Read your core type and today's energy from your birth date, and see your bond with your bias in numbers.",
    ),
    "home.entry.fortune": ("오늘의 운세", "Today's fortune"),
    "home.entry.fortuneDesc": ("오늘의 기운과 나의 기본 타입으로 보는 하루", "Your day, read from today's energy"),
    "home.entry.idols": ("최애 아이돌 선택", "Pick your bias"),
    "home.entry.match": ("오늘의 궁합", "Today's compatibility"),
    "home.entry.matchDesc": ("기운·속도·균형·오늘을 4단계로 계산", "Four-step reading of energy, pace, balance"),
    "home.entry.tarot": ("무료 타로", "Free tarot"),
    "home.entry.tarotDesc": ("7가지 주제, 오늘 1장 무료 · 메이저 22장", "7 themes · 1 free card a day"),
    "home.entry.premium": ("프리미엄 사주", "Premium saju"),
    "home.entry.premiumDesc": ("나에게 필요한 기운·큰 흐름·연애·재물·직장운", "Useful energy · long cycles · love · money · work"),
    "home.entry.favorites": ("즐겨찾기 · 출석", "Favorites · check-in"),
    "home.entry.favoritesDesc": ("찜한 아이돌 점수 변화 · 7일 연속 무료권", "Score history · 7-day streak reward"),
    "home.entry.friends": ("3인 궁합", "3-way compatibility"),
    "home.entry.friendsDesc": ("나 · 친구 · 최애 삼각 궁합", "You · friend · bias triangle"),
    "home.entry.ranking": ("팬덤 랭킹", "Fandom ranking"),
    "home.entry.rankingDesc": ("그룹별 오늘 평균 궁합 대항전", "Group average score battle"),
    "home.entry.calendar": ("최애 기념일", "Bias anniversaries"),
    "home.entry.calendarDesc": ("생일·데뷔일 D-Day 캘린더", "Birthday & debut D-Day"),
    "home.section.picks": ("오늘의 추천 아이돌", "Today's picks"),
    "home.section.teaser": ("오늘의 운세 미리보기", "Today's fortune"),
    "home.section.detail": ("자세히 →", "More →"),
    "home.streak.title": ("연속 출석", "Check-in streak"),
    "home.streak.checkin": ("출석 체크", "Check in"),
    "home.streak.done": ("오늘 출석 완료", "Checked in"),
    "home.premium.kicker": ("BETA · 무료", "BETA · FREE"),
    "home.premium.title": ("베타 기간 · 별(★)로 프리미엄 열람", "Beta: unlock premium with stars (★)"),
    "home.premium.desc": ("출석·공유로 별을 모아 열고, 후원으로 응원해 주세요", "Earn stars by checking in and sharing, or support us"),
    # 운세
    "fortune.title": ("오늘의 운세", "Today's fortune"),
    "fortune.subtitle": ("내 기본 타입과 오늘의 기운으로 읽는 하루", "Your day, read from your core type and today's energy"),
    "fortune.needBirth": ("내 기본 타입을 알아야 오늘의 기운을 계산할 수 있어요.", "We need your birth date to read today's energy."),
    "fortune.birthCta": ("오늘 운세 보기", "See today's fortune"),
    "fortune.tab.total": ("총운", "Overall"),
    "fortune.tab.love": ("연애", "Love"),
    "fortune.tab.study": ("학업", "Study"),
    "fortune.tab.work": ("직장", "Work"),
    "fortune.tab.money": ("금전", "Money"),
    "fortune.tab.social": ("인간관계", "People"),
    "fortune.tab.health": ("컨디션", "Energy"),
    "fortune.tab.fandom": ("덕질", "Fandom"),
    "fortune.section.three": ("오늘의 3가지", "Three things today"),
    "fortune.good": ("좋은 것", "Good"),
    "fortune.caution": ("조심할 것", "Watch"),
    "fortune.action": ("추천 행동", "Do this"),
    "fortune.why": ("왜 그럴까?", "Why?"),
    "fortune.whyLead": ("오늘의 기운과 나의 기본 타입을 쉽게 풀면 이래요.", "Here is today's energy in plain words."),
    "fortune.lucky": ("행운 포인트", "Lucky points"),
    "fortune.luckyNumber": ("행운 숫자", "Lucky number"),
    "fortune.luckyColor": ("행운 색", "Lucky color"),
    "fortune.luckyTime": ("행운 시간", "Lucky time"),
    "fortune.typeLabel": ("나의 기본 타입", "My core type"),
    "fortune.energyLabel": ("오늘의 기운", "Today's energy"),
    "fortune.share": ("운세 카드 공유", "Share fortune card"),
    "fortune.weather.best": ("최고", "Best"),
    "fortune.weather.good": ("좋음", "Good"),
    "fortune.weather.ok": ("무난", "Fine"),
    "fortune.weather.caution": ("주의", "Care"),
    "fortune.weather.rest": ("휴식", "Rest"),
    # 타로
    "tarot.title": ("무료 타로", "Free tarot"),
    "tarot.subtitle": ("주제를 고르고 카드를 뽑아 보세요. 메이저 아르카나 22장.", "Pick a theme and draw. 22 major arcana."),
    "tarot.step.question": ("질문 떠올리기", "Hold a question"),
    "tarot.question.placeholder": ("질문을 적어 두면 포토카드에 함께 담겨요 (선택)", "Write your question to include it on the photo card (optional)"),
    "tarot.question.hint": ("3초 동안 천천히 숨을 고르며 마음속 질문을 떠올려 보세요.", "Breathe slowly for 3 seconds and hold your question."),
    "tarot.question.skip": ("질문 없이 시작", "Start without a question"),
    "tarot.step.shuffle": ("카드 섞기", "Shuffle"),
    "tarot.shuffleHint": ("카드를 길게 눌러 섞어 주세요.", "Press and hold the deck to shuffle."),
    "tarot.step.pick": ("카드 고르기", "Pick cards"),
    "tarot.pickHint": ("좌우로 넘기며 마음이 가는 카드를 골라 주세요.", "Swipe left and right, then tap the card you feel."),
    "tarot.step.flip": ("카드 뒤집기", "Flip"),
    "tarot.flipHint": ("카드를 하나씩 눌러 뒤집어 보세요.", "Tap each card to flip it."),
    "tarot.summary": ("종합 리딩", "Overall reading"),
    "tarot.again": ("다시 뽑기", "Draw again"),
    "tarot.copy": ("결과 복사", "Copy result"),
    "tarot.mute": ("소리 끄기", "Mute"),
    "tarot.unmute": ("소리 켜기", "Unmute"),
    "tarot.lucky": ("럭키 리딩", "Lucky reading"),
    "tarot.luckyBadge": ("도감에 럭키 리딩 배지를 받았어요", "Lucky reading badge added to your collection"),
    "tarot.saveCard": ("포토카드 저장", "Save photo card"),
    "tarot.shareCard": ("포토카드 공유", "Share photo card"),
    "tarot.freeLeft": ("오늘 무료 1장 남음", "1 free card left today"),
    # 프리미엄
    "premium.title": ("프리미엄", "Premium"),
    "premium.betaTitle": ("지금은 베타 · 별로 열어 보세요", "Beta: open with stars"),
    "premium.betaDesc": (
        "정식 결제 전까지 프리미엄 콘텐츠를 별(★)로 열 수 있어요. 별은 출석·공유·초대로 모으고, 결제는 하지 않습니다.",
        "Until launch, unlock premium content with stars (★). Earn stars by checking in, sharing, and inviting friends. No payment.",
    ),
    "premium.myStars": ("보유 별", "My stars"),
    "premium.unlockWithStars": ("별로 열람", "Unlock with stars"),
    "premium.open": ("열기", "Open"),
    "premium.notEnough": ("별이 부족해요", "Not enough stars"),
    "premium.earn": ("별 모으는 법", "How to earn stars"),
    "premium.support": ("후원으로 응원하기", "Support us"),
    "premium.access": ("내 권한", "My access"),
    "premium.starLog": ("내 별 내역", "Star history"),
    "premium.soonTitle": ("정식 오픈 예정 · 가격과 환불 안내", "Coming soon · pricing and refunds"),
    # 약관·푸터
    "footer.terms": ("이용약관", "Terms"),
    "footer.privacy": ("개인정보처리방침", "Privacy"),
    "footer.about": ("이용 안내 · 후원", "About · support"),
    "footer.sitemap": ("사이트맵", "Sitemap"),
    "footer.disclaimer": (
        "사주명리 계산 규칙으로 만든 재미용 콘텐츠입니다. 투자·의료 등 중요한 결정의 근거로 사용하지 마세요.",
        "Entertainment content built on saju rules. Not a basis for investment or medical decisions.",
    ),
    # Phase 4 — 다국어
    "lang.picker": ("언어", "Language"),
    "lang.beta": ("베타", "Beta"),
    "lang.aiDraft": ("AI 번역 초안", "AI translation draft"),
    "lang.feedback": ("번역 개선 제보", "Report a translation issue"),
    "lang.kstNote": ("운세 기준: 한국 시간(KST) 자정", "Fortune day starts at midnight KST"),
    # Phase 5 — 도감·미션·스트릭·신년
    "nav.dex": ("도감", "Dex"),
    "home.entry.dex": ("타로 도감", "Tarot dex"),
    "home.entry.dexDesc": ("모은 카드 · 정/역 수집 · 완성률", "Collected cards · upright/reversed · completion"),
    "home.entry.newyear": ("2027 신년 운세", "2027 New Year"),
    "home.entry.newyearDesc": ("월별 12개 한 줄 + 나의 키워드", "12 monthly lines + your keyword"),
    "home.top3.title": ("오늘 나와 케미 TOP3", "Top 3 chemistry today"),
    "home.top3.desc": ("즐겨찾기한 최애 중 오늘 가장 잘 맞는 3명", "Your best 3 biases today"),
    "home.tomorrow.title": ("내일의 한 줄 운세", "Tomorrow in one line"),
    "home.tomorrow.hint": ("밤 10시 이후에 미리 볼 수 있어요.", "Available after 10 pm."),
    "home.mission.title": ("오늘의 미션", "Today's missions"),
    "home.mission.desc": ("운세 보기 · 타로 1장 · 공유 1회 → 별 보상", "Fortune · 1 tarot · 1 share → stars"),
    "home.streak.shield": ("스트릭 보호권", "Streak shield"),
    "dex.title": ("타로 도감", "Tarot dex"),
    "dex.subtitle": ("뽑은 카드를 정·역으로 모아 보세요. 히든 카드는 실루엣으로 표시됩니다.", "Collect cards upright and reversed. Hidden cards show as silhouettes."),
    "dex.completion": ("완성률 {p}%", "{p}% complete"),
    "dex.collected": ("수집 {n} / {total}", "Collected {n} / {total}"),
    "dex.upright": ("정방향", "Upright"),
    "dex.reversed": ("역방향", "Reversed"),
    "dex.hidden": ("히든 카드", "Hidden card"),
    "dex.filter.all": ("전체", "All"),
    "dex.filter.mine": ("모은 카드", "Collected"),
    "dex.filter.missing": ("미수집", "Missing"),
    "dex.empty": ("아직 모은 카드가 없어요. 타로를 한 장 뽑아 보세요.", "No cards yet. Draw one tarot card."),
    "dex.lucky": ("럭키 리딩 배지", "Lucky reading badges"),
    "mission.fortune": ("오늘의 운세 보기", "View today's fortune"),
    "mission.tarot": ("타로 1장 뽑기", "Draw one tarot card"),
    "mission.share": ("결과 공유 1회", "Share a result once"),
    "mission.done": ("완료", "Done"),
    "mission.reward": ("별 +{n}", "+{n} stars"),
    "mission.allDone": ("오늘 미션 완료!", "All missions done!"),
    "streak.shieldBuy": ("별 {n}개로 보호권 사기", "Buy shield for {n} stars"),
    "streak.shieldOwned": ("보유 {n}장", "{n} in stock"),
    "streak.shieldUsed": ("보호권으로 연속 출석을 지켰어요", "A shield kept your streak alive"),
    "streak.reward30": ("30일 연속 · 별 500개", "30 days · 500 stars"),
    "streak.reward100": ("100일 연속 · 전용 배지", "100 days · exclusive badge"),
    "newyear.title": ("2027 신년 운세", "2027 New Year fortune"),
    "newyear.subtitle": ("월별 한 줄 12개와 2027 나의 키워드", "12 monthly lines and your 2027 keyword"),
    "newyear.monthly": ("월별 한 줄 운세", "Monthly one-liners"),
    "newyear.keyword": ("2027 나의 키워드", "My 2027 keyword"),
    "newyear.draw": ("카드 뽑기", "Draw a card"),
    "newyear.share": ("신년 카드 공유", "Share New Year card"),
    "newyear.closed": ("신년 운세는 12월 26일부터 열려요.", "New Year fortune opens on December 26."),
    "newyear.preview": ("미리보기", "Preview"),
    "newyear.hidden": ("신년 히든 카드", "New Year hidden card"),
    "friends.inviteLink": ("친구 초대 링크 만들기", "Create invite link"),
    "friends.invited": ("친구가 보낸 초대", "Invite from a friend"),
    "friends.copyEmoji": ("이모지 결과 복사", "Copy emoji result"),
    "friends.keyOnly": ("초대 링크에는 생일 원본 대신 사주 키(일간 기운)만 담깁니다.", "The invite link carries only your saju key, not your birth date."),
    "theme.pick": ("최애 테마 색", "Bias theme color"),
    "ad.label": ("광고", "Ad"),
    "ad.reward": ("광고 보고 한 번 더", "Watch an ad for one more"),
    "beta.feedbackHint": ("번역이 어색하면 알려 주세요.", "Tell us if the translation reads oddly."),
}


def main():
    legacy_path = os.path.join(ROOT, "tools", "i18n-legacy-en.json")
    legacy = {}
    if os.path.exists(legacy_path):
        with open(legacy_path, encoding="utf-8") as f:
            legacy = json.load(f)

    ko_keys = {k: v[0] for k, v in KEYS.items()}
    en_keys = {k: v[1] for k, v in KEYS.items()}

    os.makedirs(os.path.join(ROOT, "i18n"), exist_ok=True)
    ko = {
        "meta": {"lang": "ko", "name": "한국어", "dir": "ltr", "fallback": "en", "tier": 1},
        "keys": ko_keys,
        "aliases": {},
    }
    en = {
        "meta": {"lang": "en", "name": "English", "dir": "ltr", "fallback": "ko", "tier": 1},
        "keys": en_keys,
        "aliases": legacy,
    }
    for name, data in (("ko", ko), ("en", en)):
        with open(os.path.join(ROOT, "i18n", name + ".json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=False)

    meta = {
        "version": 1,
        "default": "ko",
        "detect": ["query", "stored", "navigator", "default"],
        "langs": [
            {"code": "ko", "name": "한국어", "nativeName": "한국어", "tier": 1, "dir": "ltr", "fallback": ["en"]},
            {"code": "en", "name": "English", "nativeName": "English", "tier": 1, "dir": "ltr", "fallback": ["ko"]},
        ],
        "fallbackChain": {"ko": ["en"], "en": ["ko"]},
    }
    meta_path = os.path.join(ROOT, "data", "i18n-meta.json")
    if os.path.exists(meta_path):
        print("data/i18n-meta.json 유지 — 언어 목록은 tools/build_i18n_langs.py 가 관리합니다")
    else:
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
    print(f"i18n: keys={len(KEYS)} aliases(en)={len(legacy)} -> i18n/ko.json, i18n/en.json")


if __name__ == "__main__":
    main()
