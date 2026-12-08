#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tier 1/2 언어 UI 사전 생성 — i18n/{lang}.json + data/i18n-meta.json

- 기준 사전: i18n/ko.json, i18n/en.json (tools/build_i18n.py 가 만든 원본)
- 아래 CORE 번역이 있는 키는 번역문을, 나머지 키는 영어 원문을 넣습니다.
  (화면 폴백 체인은 ja → en → ko 이므로, 미번역 키는 영어로 자연스럽게 대체됩니다)
- meta.partial = true 인 파일은 'AI 번역 초안' 표시 대상입니다.

사용: python3 tools/build_i18n.py && python3 tools/build_i18n_langs.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from i18n_extra import EXTRA  # 같은 폴더의 추가 번역(홈·운세·타로 핵심 키)
from i18n_extra2 import EXTRA2  # 2차(브랜드·프리미엄·푸터·신규 카드)

LANGS = [
    {"code": "ko", "name": "한국어", "nativeName": "한국어", "tier": 1, "dir": "ltr", "font": "", "fallback": ["en"]},
    {"code": "en", "name": "English", "nativeName": "English", "tier": 1, "dir": "ltr", "font": "", "fallback": ["ko"]},
    {"code": "ja", "name": "Japanese", "nativeName": "日本語", "tier": 1, "dir": "ltr", "font": "Noto Sans JP", "fallback": ["en", "ko"]},
    {"code": "zh-Hans", "name": "Chinese (Simplified)", "nativeName": "简体中文", "tier": 1, "dir": "ltr", "font": "Noto Sans SC", "fallback": ["en", "ko"]},
    {"code": "zh-Hant", "name": "Chinese (Traditional)", "nativeName": "繁體中文", "tier": 1, "dir": "ltr", "font": "Noto Sans TC", "fallback": ["en", "ko"]},
    {"code": "es", "name": "Spanish", "nativeName": "Español", "tier": 1, "dir": "ltr", "font": "", "fallback": ["en", "ko"]},
    {"code": "id", "name": "Indonesian", "nativeName": "Bahasa Indonesia", "tier": 1, "dir": "ltr", "font": "", "fallback": ["en", "ko"]},
    {"code": "th", "name": "Thai", "nativeName": "ไทย", "tier": 1, "dir": "ltr", "font": "Noto Sans Thai", "fallback": ["en", "ko"]},
    {"code": "vi", "name": "Vietnamese", "nativeName": "Tiếng Việt", "tier": 1, "dir": "ltr", "font": "", "fallback": ["en", "ko"]},
    {"code": "pt-BR", "name": "Portuguese (Brazil)", "nativeName": "Português (BR)", "tier": 1, "dir": "ltr", "font": "", "fallback": ["en", "ko"]},
    {"code": "ar", "name": "Arabic", "nativeName": "العربية", "tier": 2, "dir": "rtl", "font": "Noto Naskh Arabic", "fallback": ["en", "ko"], "beta": True},
]

CORE = {
    "ja": {
        "nav.home": "ホーム", "nav.idols": "アイドル", "nav.match": "相性", "nav.tarot": "タロット",
        "nav.my": "MY", "nav.admin": "管理", "nav.login": "ログイン", "nav.stars": "スター",
        "common.close": "閉じる", "common.save": "保存", "common.edit": "編集", "common.delete": "削除",
        "common.add": "追加", "common.viewAll": "すべて見る", "common.more": "もっと見る", "common.search": "検索",
        "common.free": "無料", "common.beta": "ベータ", "common.today": "今日", "common.loading": "読み込み中…",
        "common.share": "共有", "common.copy": "コピー",
        "home.hero.kicker": "✦ 今日の運気を読む四柱推命エンジン",
        "home.hero.title1": "私の四柱で見る", "home.hero.title2": "推しとの相性",
        "home.hero.lead": "生年月日から読む私の基本タイプと今日の運気で、アイドルとの縁を数字で確認しましょう。",
        "home.entry.fortune": "今日の運勢", "home.entry.fortuneDesc": "今日の運気と私のタイプで読む一日",
        "home.entry.idols": "推しを選ぶ", "home.entry.match": "今日の相性",
        "home.entry.matchDesc": "運気・スピード・バランスを4段階で計算",
        "home.entry.tarot": "無料タロット", "home.entry.tarotDesc": "7テーマ・1日1枚無料",
        "home.entry.premium": "プレミアム四柱", "home.entry.favorites": "お気に入り・出席",
        "home.entry.friends": "3人相性", "home.entry.ranking": "ファンダムランキング",
        "home.entry.calendar": "推しの記念日",
        "home.section.picks": "今日のおすすめアイドル", "home.section.teaser": "今日の運勢プレビュー", "home.section.detail": "詳しく →",
        "fortune.title": "今日の運勢", "fortune.subtitle": "私のタイプと今日の運気で読む一日",
        "fortune.tab.total": "総運", "fortune.tab.love": "恋愛", "fortune.tab.study": "学業", "fortune.tab.work": "仕事",
        "fortune.tab.money": "金運", "fortune.tab.social": "人間関係", "fortune.tab.health": "コンディション", "fortune.tab.fandom": "推し活",
        "fortune.section.three": "今日の3つ", "fortune.good": "良いこと", "fortune.caution": "気をつけること",
        "fortune.action": "おすすめ行動", "fortune.why": "なぜ？",
        "tarot.title": "無料タロット", "tarot.subtitle": "テーマを選んでカードを引いてみましょう。大アルカナ22枚。",
        "tarot.step.question": "質問を思い浮かべる", "tarot.step.shuffle": "カードを混ぜる",
        "tarot.step.pick": "カードを選ぶ", "tarot.step.flip": "カードをめくる",
        "tarot.summary": "総合リーディング", "tarot.again": "もう一度引く", "tarot.copy": "結果をコピー", "tarot.freeLeft": "今日の無料1枚が残っています",
        "premium.title": "プレミアム", "premium.betaTitle": "今はベータ・スターで開けます",
        "premium.myStars": "保有スター", "premium.earn": "スターの貯め方", "premium.support": "応援する",
        "footer.terms": "利用規約", "footer.privacy": "プライバシー",
    },
    "zh-Hans": {
        "nav.home": "首页", "nav.idols": "偶像", "nav.match": "契合", "nav.tarot": "塔罗",
        "nav.my": "我的", "nav.admin": "管理", "nav.login": "登录", "nav.stars": "星星",
        "common.close": "关闭", "common.save": "保存", "common.edit": "编辑", "common.delete": "删除",
        "common.add": "添加", "common.viewAll": "查看全部", "common.more": "更多", "common.search": "搜索",
        "common.free": "免费", "common.beta": "测试版", "common.today": "今天", "common.loading": "加载中…",
        "common.share": "分享", "common.copy": "复制",
        "home.hero.kicker": "✦ 读取今日气运的八字引擎",
        "home.hero.title1": "用我的八字看", "home.hero.title2": "与偶像的契合度",
        "home.hero.lead": "用出生日期读出的你的性格和今日气运，数字化你与偶像的缘分。",
        "home.entry.fortune": "今日运势", "home.entry.fortuneDesc": "今日气运与你的类型读一天",
        "home.entry.idols": "选择偶像", "home.entry.match": "今日契合",
        "home.entry.matchDesc": "气运·速度·平衡四步计算",
        "home.entry.tarot": "免费塔罗", "home.entry.tarotDesc": "7个主题 · 每天1张免费",
        "home.entry.premium": "高级八字", "home.entry.favorites": "收藏 · 签到",
        "home.entry.friends": "三人契合", "home.entry.ranking": "粉丝排名",
        "home.entry.calendar": "偶像纪念日",
        "home.section.picks": "今日推荐偶像", "home.section.teaser": "今日运势预览", "home.section.detail": "详情 →",
        "fortune.title": "今日运势", "fortune.subtitle": "用你的类型与今日气运读一天",
        "fortune.tab.total": "总运", "fortune.tab.love": "恋爱", "fortune.tab.study": "学业", "fortune.tab.work": "工作",
        "fortune.tab.money": "财运", "fortune.tab.social": "人际", "fortune.tab.health": "状态", "fortune.tab.fandom": "追星",
        "fortune.section.three": "今日三件事", "fortune.good": "好的方面", "fortune.caution": "注意的地方",
        "fortune.action": "推荐行动", "fortune.why": "为什么？",
        "tarot.title": "免费塔罗", "tarot.subtitle": "选择主题后抽牌。大阿卡纳22张。",
        "tarot.step.question": "想好问题", "tarot.step.shuffle": "洗牌",
        "tarot.step.pick": "选牌", "tarot.step.flip": "翻牌",
        "tarot.summary": "综合解读", "tarot.again": "再抽一次", "tarot.copy": "复制结果", "tarot.freeLeft": "今天还有1张免费",
        "premium.title": "高级会员", "premium.betaTitle": "测试期间 · 用星星解锁",
        "premium.myStars": "持有星星", "premium.earn": "如何获得星星", "premium.support": "赞助支持",
        "footer.terms": "服务条款", "footer.privacy": "隐私政策",
    },
    "zh-Hant": {
        "nav.home": "首頁", "nav.idols": "偶像", "nav.match": "契合", "nav.tarot": "塔羅",
        "nav.my": "我的", "nav.admin": "管理", "nav.login": "登入", "nav.stars": "星星",
        "common.close": "關閉", "common.save": "儲存", "common.edit": "編輯", "common.delete": "刪除",
        "common.add": "新增", "common.viewAll": "查看全部", "common.more": "更多", "common.search": "搜尋",
        "common.free": "免費", "common.beta": "測試版", "common.today": "今天", "common.loading": "載入中…",
        "common.share": "分享", "common.copy": "複製",
        "home.hero.kicker": "✦ 讀取今日氣運的八字引擎",
        "home.hero.title1": "用我的八字看", "home.hero.title2": "與偶像的契合度",
        "home.hero.lead": "用出生日期讀出你的性格與今日氣運，把與偶像的緣分變成數字。",
        "home.entry.fortune": "今日運勢", "home.entry.fortuneDesc": "今日氣運與你的類型讀一天",
        "home.entry.idols": "選擇偶像", "home.entry.match": "今日契合",
        "home.entry.matchDesc": "氣運·速度·平衡四步計算",
        "home.entry.tarot": "免費塔羅", "home.entry.tarotDesc": "7個主題 · 每天1張免費",
        "home.entry.premium": "進階八字", "home.entry.favorites": "收藏 · 簽到",
        "home.entry.friends": "三人契合", "home.entry.ranking": "粉絲排名",
        "home.entry.calendar": "偶像紀念日",
        "home.section.picks": "今日推薦偶像", "home.section.teaser": "今日運勢預覽", "home.section.detail": "詳情 →",
        "fortune.title": "今日運勢", "fortune.subtitle": "用你的類型與今日氣運讀一天",
        "fortune.tab.total": "總運", "fortune.tab.love": "戀愛", "fortune.tab.study": "學業", "fortune.tab.work": "工作",
        "fortune.tab.money": "財運", "fortune.tab.social": "人際", "fortune.tab.health": "狀態", "fortune.tab.fandom": "追星",
        "fortune.section.three": "今日三件事", "fortune.good": "好的方面", "fortune.caution": "注意的地方",
        "fortune.action": "推薦行動", "fortune.why": "為什麼？",
        "tarot.title": "免費塔羅", "tarot.subtitle": "選擇主題後抽牌。大阿卡納22張。",
        "tarot.step.question": "想好問題", "tarot.step.shuffle": "洗牌",
        "tarot.step.pick": "選牌", "tarot.step.flip": "翻牌",
        "tarot.summary": "綜合解讀", "tarot.again": "再抽一次", "tarot.copy": "複製結果", "tarot.freeLeft": "今天還有1張免費",
        "premium.title": "進階會員", "premium.betaTitle": "測試期間 · 用星星解鎖",
        "premium.myStars": "持有星星", "premium.earn": "如何獲得星星", "premium.support": "贊助支持",
        "footer.terms": "服務條款", "footer.privacy": "隱私政策",
    },
    "es": {
        "nav.home": "Inicio", "nav.idols": "Idols", "nav.match": "Química", "nav.tarot": "Tarot",
        "nav.my": "MI", "nav.admin": "Admin", "nav.login": "Entrar", "nav.stars": "Estrellas",
        "common.close": "Cerrar", "common.save": "Guardar", "common.edit": "Editar", "common.delete": "Eliminar",
        "common.add": "Añadir", "common.viewAll": "Ver todo", "common.more": "Más", "common.search": "Buscar",
        "common.free": "Gratis", "common.beta": "Beta", "common.today": "Hoy", "common.loading": "Cargando…",
        "common.share": "Compartir", "common.copy": "Copiar",
        "home.hero.kicker": "✦ Un motor de saju para la energía de hoy",
        "home.hero.title1": "Mi saju, mi", "home.hero.title2": "química con mi bias",
        "home.hero.lead": "Lee tu tipo base y la energía de hoy a partir de tu fecha de nacimiento y mira tu vínculo con tu idol en números.",
        "home.entry.fortune": "Fortuna de hoy", "home.entry.fortuneDesc": "Tu día según la energía de hoy",
        "home.entry.idols": "Elige tu bias", "home.entry.match": "Química de hoy",
        "home.entry.matchDesc": "Energía, ritmo y equilibrio en 4 pasos",
        "home.entry.tarot": "Tarot gratis", "home.entry.tarotDesc": "7 temas · 1 carta gratis al día",
        "home.entry.premium": "Saju premium", "home.entry.favorites": "Favoritos · registro",
        "home.entry.friends": "Química de 3", "home.entry.ranking": "Ranking de fandoms",
        "home.entry.calendar": "Aniversarios",
        "home.section.picks": "Idols recomendados hoy", "home.section.teaser": "Vista previa de hoy", "home.section.detail": "Ver más →",
        "fortune.title": "Fortuna de hoy", "fortune.subtitle": "Tu día según tu tipo y la energía de hoy",
        "fortune.tab.total": "Total", "fortune.tab.love": "Amor", "fortune.tab.study": "Estudio", "fortune.tab.work": "Trabajo",
        "fortune.tab.money": "Dinero", "fortune.tab.social": "Social", "fortune.tab.health": "Salud", "fortune.tab.fandom": "Fandom",
        "fortune.section.three": "Las 3 de hoy", "fortune.good": "Lo bueno", "fortune.caution": "Cuidado",
        "fortune.action": "Acción recomendada", "fortune.why": "¿Por qué?",
        "tarot.title": "Tarot gratis", "tarot.subtitle": "Elige un tema y saca tus cartas. 22 arcanos mayores.",
        "tarot.step.question": "Piensa tu pregunta", "tarot.step.shuffle": "Barajar",
        "tarot.step.pick": "Elegir cartas", "tarot.step.flip": "Voltear",
        "tarot.summary": "Lectura final", "tarot.again": "Sacar otra", "tarot.copy": "Copiar resultado", "tarot.freeLeft": "Queda 1 gratis hoy",
        "premium.title": "Premium", "premium.betaTitle": "Beta · desbloquea con estrellas",
        "premium.myStars": "Mis estrellas", "premium.earn": "Cómo ganar estrellas", "premium.support": "Apoyar",
        "footer.terms": "Términos", "footer.privacy": "Privacidad",
    },
    "id": {
        "nav.home": "Beranda", "nav.idols": "Idol", "nav.match": "Kecocokan", "nav.tarot": "Tarot",
        "nav.my": "SAYA", "nav.admin": "Admin", "nav.login": "Masuk", "nav.stars": "Bintang",
        "common.close": "Tutup", "common.save": "Simpan", "common.edit": "Ubah", "common.delete": "Hapus",
        "common.add": "Tambah", "common.viewAll": "Lihat semua", "common.more": "Lainnya", "common.search": "Cari",
        "common.free": "Gratis", "common.beta": "Beta", "common.today": "Hari ini", "common.loading": "Memuat…",
        "common.share": "Bagikan", "common.copy": "Salin",
        "home.hero.kicker": "✦ Mesin saju untuk energi hari ini",
        "home.hero.title1": "Saju-ku,", "home.hero.title2": "kecocokan dengan bias",
        "home.hero.lead": "Baca tipe dasar dan energi hari ini dari tanggal lahirmu, lalu lihat ikatanmu dengan idol dalam angka.",
        "home.entry.fortune": "Ramalan hari ini", "home.entry.fortuneDesc": "Harimu dari energi hari ini",
        "home.entry.idols": "Pilih bias", "home.entry.match": "Kecocokan hari ini",
        "home.entry.matchDesc": "Energi, tempo, keseimbangan dalam 4 langkah",
        "home.entry.tarot": "Tarot gratis", "home.entry.tarotDesc": "7 tema · 1 kartu gratis per hari",
        "home.entry.premium": "Saju premium", "home.entry.favorites": "Favorit · absen",
        "home.entry.friends": "Kecocokan 3 orang", "home.entry.ranking": "Peringkat fandom",
        "home.entry.calendar": "Hari jadi bias",
        "home.section.picks": "Idol rekomendasi hari ini", "home.section.teaser": "Pratinjau ramalan hari ini", "home.section.detail": "Selengkapnya →",
        "fortune.title": "Ramalan hari ini", "fortune.subtitle": "Harimu dari tipe dasar dan energi hari ini",
        "fortune.tab.total": "Total", "fortune.tab.love": "Cinta", "fortune.tab.study": "Belajar", "fortune.tab.work": "Kerja",
        "fortune.tab.money": "Uang", "fortune.tab.social": "Sosial", "fortune.tab.health": "Kondisi", "fortune.tab.fandom": "Fandom",
        "fortune.section.three": "Tiga hal hari ini", "fortune.good": "Yang baik", "fortune.caution": "Hati-hati",
        "fortune.action": "Aksi disarankan", "fortune.why": "Kenapa?",
        "tarot.title": "Tarot gratis", "tarot.subtitle": "Pilih tema lalu ambil kartu. 22 arcana mayor.",
        "tarot.step.question": "Pikirkan pertanyaan", "tarot.step.shuffle": "Kocok kartu",
        "tarot.step.pick": "Pilih kartu", "tarot.step.flip": "Balik kartu",
        "tarot.summary": "Pembacaan akhir", "tarot.again": "Ambil lagi", "tarot.copy": "Salin hasil", "tarot.freeLeft": "Sisa 1 gratis hari ini",
        "premium.title": "Premium", "premium.betaTitle": "Beta · buka dengan bintang",
        "premium.myStars": "Bintangku", "premium.earn": "Cara dapat bintang", "premium.support": "Dukung",
        "footer.terms": "Ketentuan", "footer.privacy": "Privasi",
    },
    "th": {
        "nav.home": "หน้าแรก", "nav.idols": "ไอดอล", "nav.match": "ความเข้ากัน", "nav.tarot": "ไพ่ทาโรต์",
        "nav.my": "ของฉัน", "nav.admin": "ผู้ดูแล", "nav.login": "เข้าสู่ระบบ", "nav.stars": "ดาว",
        "common.close": "ปิด", "common.save": "บันทึก", "common.edit": "แก้ไข", "common.delete": "ลบ",
        "common.add": "เพิ่ม", "common.viewAll": "ดูทั้งหมด", "common.more": "เพิ่มเติม", "common.search": "ค้นหา",
        "common.free": "ฟรี", "common.beta": "เบต้า", "common.today": "วันนี้", "common.loading": "กำลังโหลด…",
        "common.share": "แชร์", "common.copy": "คัดลอก",
        "home.hero.kicker": "✦ เอนจินซาจูอ่านพลังวันนี้",
        "home.hero.title1": "ซาจูของฉัน", "home.hero.title2": "ความเข้ากันกับไอดอล",
        "home.hero.lead": "อ่านประเภทพื้นฐานและพลังวันนี้จากวันเกิด แล้วดูสายสัมพันธ์กับไอดอลเป็นตัวเลข",
        "home.entry.fortune": "ดวงวันนี้", "home.entry.fortuneDesc": "วันของคุณจากพลังวันนี้",
        "home.entry.idols": "เลือกไอดอลที่ชอบ", "home.entry.match": "ความเข้ากันวันนี้",
        "home.entry.matchDesc": "คำนวณพลัง จังหวะ สมดุล 4 ขั้น",
        "home.entry.tarot": "ทาโรต์ฟรี", "home.entry.tarotDesc": "7 ธีม · ฟรีวันละ 1 ใบ",
        "home.entry.premium": "ซาจูพรีเมียม", "home.entry.favorites": "รายการโปรด · เช็คอิน",
        "home.entry.friends": "ความเข้ากัน 3 คน", "home.entry.ranking": "อันดับแฟนด้อม",
        "home.entry.calendar": "วันครบรอบไอดอล",
        "home.section.picks": "ไอดอลแนะนำวันนี้", "home.section.teaser": "พรีวิว ดวงวันนี้", "home.section.detail": "ดูเพิ่ม →",
        "fortune.title": "ดวงวันนี้", "fortune.subtitle": "วันของคุณจากประเภทพื้นฐานและพลังวันนี้",
        "fortune.tab.total": "ภาพรวม", "fortune.tab.love": "ความรัก", "fortune.tab.study": "การเรียน", "fortune.tab.work": "การงาน",
        "fortune.tab.money": "การเงิน", "fortune.tab.social": "ความสัมพันธ์", "fortune.tab.health": "สุขภาพ", "fortune.tab.fandom": "แฟนด้อม",
        "fortune.section.three": "สามอย่างวันนี้", "fortune.good": "สิ่งดี", "fortune.caution": "ระวัง",
        "fortune.action": "สิ่งที่ควรทำ", "fortune.why": "ทำไม?",
        "tarot.title": "ทาโรต์ฟรี", "tarot.subtitle": "เลือกธีมแล้วจั่วไพ่ เมเจอร์อาร์คานา 22 ใบ",
        "tarot.step.question": "คิดคำถาม", "tarot.step.shuffle": "สับไพ่",
        "tarot.step.pick": "เลือกไพ่", "tarot.step.flip": "เปิดไพ่",
        "tarot.summary": "สรุปการอ่าน", "tarot.again": "จั่วอีกครั้ง", "tarot.copy": "คัดลอกผล", "tarot.freeLeft": "เหลือฟรี 1 ใบวันนี้",
        "premium.title": "พรีเมียม", "premium.betaTitle": "ช่วงเบต้า · ปลดล็อกด้วยดาว",
        "premium.myStars": "ดาวของฉัน", "premium.earn": "วิธีเก็บดาว", "premium.support": "สนับสนุน",
        "footer.terms": "ข้อกำหนด", "footer.privacy": "ความเป็นส่วนตัว",
    },
    "vi": {
        "nav.home": "Trang chủ", "nav.idols": "Idol", "nav.match": "Tương hợp", "nav.tarot": "Tarot",
        "nav.my": "CỦA TÔI", "nav.admin": "Quản trị", "nav.login": "Đăng nhập", "nav.stars": "Sao",
        "common.close": "Đóng", "common.save": "Lưu", "common.edit": "Sửa", "common.delete": "Xóa",
        "common.add": "Thêm", "common.viewAll": "Xem tất cả", "common.more": "Thêm", "common.search": "Tìm",
        "common.free": "Miễn phí", "common.beta": "Beta", "common.today": "Hôm nay", "common.loading": "Đang tải…",
        "common.share": "Chia sẻ", "common.copy": "Sao chép",
        "home.hero.kicker": "✦ Cỗ máy saju đọc vận khí hôm nay",
        "home.hero.title1": "Saju của tôi,", "home.hero.title2": "tương hợp với bias",
        "home.hero.lead": "Đọc kiểu người và vận khí hôm nay từ ngày sinh, rồi xem duyên với idol bằng con số.",
        "home.entry.fortune": "Vận may hôm nay", "home.entry.fortuneDesc": "Ngày của bạn qua vận khí hôm nay",
        "home.entry.idols": "Chọn bias", "home.entry.match": "Tương hợp hôm nay",
        "home.entry.matchDesc": "Tính 4 bước: khí, nhịp, cân bằng",
        "home.entry.tarot": "Tarot miễn phí", "home.entry.tarotDesc": "7 chủ đề · 1 lá miễn phí mỗi ngày",
        "home.entry.premium": "Saju cao cấp", "home.entry.favorites": "Yêu thích · điểm danh",
        "home.entry.friends": "Tương hợp 3 người", "home.entry.ranking": "Bảng xếp hạng fandom",
        "home.entry.calendar": "Ngày kỷ niệm idol",
        "home.section.picks": "Idol gợi ý hôm nay", "home.section.teaser": "Xem trước vận may hôm nay", "home.section.detail": "Chi tiết →",
        "fortune.title": "Vận may hôm nay", "fortune.subtitle": "Ngày của bạn qua kiểu người và vận khí hôm nay",
        "fortune.tab.total": "Tổng", "fortune.tab.love": "Tình duyên", "fortune.tab.study": "Học tập", "fortune.tab.work": "Công việc",
        "fortune.tab.money": "Tiền bạc", "fortune.tab.social": "Quan hệ", "fortune.tab.health": "Sức khỏe", "fortune.tab.fandom": "Fandom",
        "fortune.section.three": "Ba điều hôm nay", "fortune.good": "Điều tốt", "fortune.caution": "Cẩn thận",
        "fortune.action": "Hành động nên làm", "fortune.why": "Vì sao?",
        "tarot.title": "Tarot miễn phí", "tarot.subtitle": "Chọn chủ đề rồi rút bài. 22 lá ẩn chính.",
        "tarot.step.question": "Nghĩ câu hỏi", "tarot.step.shuffle": "Xáo bài",
        "tarot.step.pick": "Chọn bài", "tarot.step.flip": "Lật bài",
        "tarot.summary": "Luận giải tổng hợp", "tarot.again": "Rút lại", "tarot.copy": "Sao chép kết quả", "tarot.freeLeft": "Còn 1 lượt miễn phí hôm nay",
        "premium.title": "Cao cấp", "premium.betaTitle": "Beta · mở bằng sao",
        "premium.myStars": "Sao của tôi", "premium.earn": "Cách nhận sao", "premium.support": "Ủng hộ",
        "footer.terms": "Điều khoản", "footer.privacy": "Quyền riêng tư",
    },
    "pt-BR": {
        "nav.home": "Início", "nav.idols": "Idols", "nav.match": "Química", "nav.tarot": "Tarô",
        "nav.my": "MEU", "nav.admin": "Admin", "nav.login": "Entrar", "nav.stars": "Estrelas",
        "common.close": "Fechar", "common.save": "Salvar", "common.edit": "Editar", "common.delete": "Excluir",
        "common.add": "Adicionar", "common.viewAll": "Ver tudo", "common.more": "Mais", "common.search": "Buscar",
        "common.free": "Grátis", "common.beta": "Beta", "common.today": "Hoje", "common.loading": "Carregando…",
        "common.share": "Compartilhar", "common.copy": "Copiar",
        "home.hero.kicker": "✦ Um motor de saju para a energia de hoje",
        "home.hero.title1": "Meu saju, minha", "home.hero.title2": "química com o bias",
        "home.hero.lead": "Leia seu tipo base e a energia de hoje a partir da sua data de nascimento e veja seu vínculo com o idol em números.",
        "home.entry.fortune": "Sorte de hoje", "home.entry.fortuneDesc": "Seu dia pela energia de hoje",
        "home.entry.idols": "Escolha seu bias", "home.entry.match": "Química de hoje",
        "home.entry.matchDesc": "Energia, ritmo e equilíbrio em 4 etapas",
        "home.entry.tarot": "Tarô grátis", "home.entry.tarotDesc": "7 temas · 1 carta grátis por dia",
        "home.entry.premium": "Saju premium", "home.entry.favorites": "Favoritos · check-in",
        "home.entry.friends": "Química de 3", "home.entry.ranking": "Ranking de fandoms",
        "home.entry.calendar": "Aniversários do bias",
        "home.section.picks": "Idols recomendados hoje", "home.section.teaser": "Prévia da sorte de hoje", "home.section.detail": "Ver mais →",
        "fortune.title": "Sorte de hoje", "fortune.subtitle": "Seu dia pelo tipo base e a energia de hoje",
        "fortune.tab.total": "Total", "fortune.tab.love": "Amor", "fortune.tab.study": "Estudos", "fortune.tab.work": "Trabalho",
        "fortune.tab.money": "Dinheiro", "fortune.tab.social": "Social", "fortune.tab.health": "Saúde", "fortune.tab.fandom": "Fandom",
        "fortune.section.three": "Os 3 de hoje", "fortune.good": "O bom", "fortune.caution": "Atenção",
        "fortune.action": "Ação recomendada", "fortune.why": "Por quê?",
        "tarot.title": "Tarô grátis", "tarot.subtitle": "Escolha um tema e tire suas cartas. 22 arcanos maiores.",
        "tarot.step.question": "Pense na pergunta", "tarot.step.shuffle": "Embaralhar",
        "tarot.step.pick": "Escolher cartas", "tarot.step.flip": "Virar",
        "tarot.summary": "Leitura final", "tarot.again": "Tirar outra", "tarot.copy": "Copiar resultado", "tarot.freeLeft": "Resta 1 grátis hoje",
        "premium.title": "Premium", "premium.betaTitle": "Beta · desbloqueie com estrelas",
        "premium.myStars": "Minhas estrelas", "premium.earn": "Como ganhar estrelas", "premium.support": "Apoiar",
        "footer.terms": "Termos", "footer.privacy": "Privacidade",
    },
    "ar": {
        "nav.home": "الرئيسية", "nav.idols": "النجوم", "nav.match": "التوافق", "nav.tarot": "التاروت",
        "nav.my": "ملفي", "nav.admin": "الإدارة", "nav.login": "دخول", "nav.stars": "النجوم",
        "common.close": "إغلاق", "common.save": "حفظ", "common.edit": "تعديل", "common.delete": "حذف",
        "common.add": "إضافة", "common.viewAll": "عرض الكل", "common.more": "المزيد", "common.search": "بحث",
        "common.free": "مجاني", "common.beta": "تجريبي", "common.today": "اليوم", "common.loading": "جارٍ التحميل…",
        "common.share": "مشاركة", "common.copy": "نسخ",
        "home.hero.kicker": "✦ محرك ساجو لطاقة اليوم",
        "home.hero.title1": "ساجو الخاص بي", "home.hero.title2": "توافقي مع المفضل",
        "home.hero.lead": "اقرأ نوعك الأساسي وطاقة اليوم من تاريخ ميلادك، وشاهد رابطتك بالنجم بالأرقام.",
        "home.entry.fortune": "حظ اليوم", "home.entry.fortuneDesc": "يومك من طاقة اليوم",
        "home.entry.idols": "اختر مفضلك", "home.entry.match": "توافق اليوم",
        "home.entry.matchDesc": "أربع خطوات: الطاقة والإيقاع والتوازن",
        "home.entry.tarot": "تاروت مجاني", "home.entry.tarotDesc": "٧ موضوعات · بطاقة مجانية يوميًا",
        "home.entry.premium": "ساجو متقدم", "home.entry.favorites": "المفضلة · الحضور",
        "home.entry.friends": "توافق الثلاثة", "home.entry.ranking": "ترتيب الفاندوم",
        "home.entry.calendar": "ذكريات المفضل",
        "home.section.picks": "نجوم مقترحة اليوم", "home.section.teaser": "لمحة عن حظ اليوم", "home.section.detail": "التفاصيل ←",
        "fortune.title": "حظ اليوم", "fortune.subtitle": "يومك من نوعك الأساسي وطاقة اليوم",
        "fortune.tab.total": "عام", "fortune.tab.love": "الحب", "fortune.tab.study": "الدراسة", "fortune.tab.work": "العمل",
        "fortune.tab.money": "المال", "fortune.tab.social": "العلاقات", "fortune.tab.health": "الصحة", "fortune.tab.fandom": "الفاندوم",
        "fortune.section.three": "ثلاثة أشياء اليوم", "fortune.good": "الجيد", "fortune.caution": "احترس",
        "fortune.action": "خطوة مقترحة", "fortune.why": "لماذا؟",
        "tarot.title": "تاروت مجاني", "tarot.subtitle": "اختر موضوعًا ثم اسحب بطاقاتك. ٢٢ بطاقة كبرى.",
        "tarot.step.question": "فكر في سؤالك", "tarot.step.shuffle": "اخلط البطاقات",
        "tarot.step.pick": "اختر البطاقات", "tarot.step.flip": "اقلب البطاقة",
        "tarot.summary": "القراءة الشاملة", "tarot.again": "اسحب مرة أخرى", "tarot.copy": "نسخ النتيجة", "tarot.freeLeft": "بقيت بطاقة مجانية اليوم",
        "premium.title": "متقدم", "premium.betaTitle": "تجريبي · افتح بالنجوم",
        "premium.myStars": "نجومي", "premium.earn": "كيف تجمع النجوم", "premium.support": "ادعمنا",
        "footer.terms": "الشروط", "footer.privacy": "الخصوصية",
    },
}


def main():
    ko = json.load(open(os.path.join(ROOT, "i18n", "ko.json"), encoding="utf-8"))
    en = json.load(open(os.path.join(ROOT, "i18n", "en.json"), encoding="utf-8"))
    ko_keys, en_keys = ko.get("keys", {}), en.get("keys", {})
    all_keys = list(ko_keys.keys())
    for k in en_keys:
        if k not in ko_keys:
            all_keys.append(k)

    meta_langs, chain = [], {}
    for L in LANGS:
        code = L["code"]
        meta_langs.append({k: L[k] for k in ("code", "name", "nativeName", "tier", "dir", "font", "fallback") if k in L}
                          | ({"beta": True} if L.get("beta") else {}))
        chain[code] = L["fallback"]
    meta = {
        "version": 2,
        "default": "ko",
        "detect": ["query", "stored", "navigator", "default"],
        "timezone": "Asia/Seoul",
        "note": "날짜·숫자는 Intl API로 표시하며, 운세 기준일은 한국 시간(Asia/Seoul) 자정입니다.",
        "langs": meta_langs,
        "fallbackChain": chain,
    }
    with open(os.path.join(ROOT, "data", "i18n-meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    for L in LANGS:
        code = L["code"]
        if code in ("ko", "en"):
            continue
        tr = dict(CORE.get(code, {}))
        tr.update(EXTRA2.get(code, {}))
        tr.update(EXTRA.get(code, {}))
        keys = {}
        for k in all_keys:
            if k in tr:
                keys[k] = tr[k]
            elif k in en_keys:
                keys[k] = en_keys[k]
            elif k in ko_keys:
                keys[k] = ko_keys[k]
        data = {
            "meta": {"lang": code, "name": L["name"], "nativeName": L["nativeName"], "dir": L["dir"],
                     "tier": L["tier"], "fallback": L["fallback"], "partial": True,
                     "translated": sorted(tr.keys()),
                     "note": "AI 번역 초안 — 제보 링크로 개선 의견을 받습니다."},
            "keys": keys,
            "aliases": {},
        }
        with open(os.path.join(ROOT, "i18n", code + ".json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        print("wrote i18n/%s.json  keys=%d  translated=%d/%d" % (code, len(keys), len(tr), len(all_keys)))

    print("wrote data/i18n-meta.json  langs=%d" % len(LANGS))


if __name__ == "__main__":
    main()
