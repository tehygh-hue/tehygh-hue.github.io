#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""푸터·법적 고지 i18n 키 추가 (11개 언어). 실행 후 tools/check_i18n.py 로 검증."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KO = {
    "footer.refund": "결제·환불",
    "footer.legalDisclaimer": "재미로 보는 가상 궁합(실제 인물·소속사와 무관)",
    "footer.tarotNote": "타로는 정해진 해석을 무작위로 뽑는 재미용 콘텐츠입니다. 미래를 확정하지 않습니다.",
    "footer.fortuneNote": "사주명리 계산 규칙으로 만든 재미용 운세입니다. 투자·의료 등 중요한 결정의 근거로 사용하지 마세요.",
    "footer.newyearNote": "신년 운세는 사주명리 계산 규칙으로 만든 재미용 콘텐츠입니다. 투자·의료 등 중요한 결정의 근거로 사용하지 마세요.",
    "footer.rankingNote": "팬 수·출석은 데모 집계입니다. 점수는 사주 엔진 계산값입니다.",
    "footer.friendsNote": "친구 생년월일은 이 브라우저에만 저장되며 서버로 전송되지 않습니다.",
    "footer.authNote": "이 MVP는 서버 없이 브라우저(localStorage)에 계정을 저장합니다. 실제 서비스에서는 서버 인증으로 교체해야 합니다.",
    "footer.idolsNote": "아이돌 정보는 공개 프로필 기준이며, 생년월일은 사주 계산에만 사용됩니다. 실제 인물과 무관한 가상 궁합입니다.",
    "footer.calendarNote": "생일·데뷔일은 공개 프로필 기준이며 변경될 수 있습니다.",
    "footer.homeNote": "이 서비스의 궁합·운세는 사주명리 계산 규칙을 재미로 풀어낸 가상 결과이며, 실제 인물·소속사와 무관합니다. 사주 계산: 태양 황경 기반 24절기 · 삭망 기반 음양력 변환 · 60갑자 일진 (한국 표준시 Asia/Seoul). 아이돌 프로필 사진: Wikipedia/Wikimedia 공개 이미지.",
}

T = {
    "en": {
        "footer.refund": "Payment & refunds",
        "footer.legalDisclaimer": "Fictional compatibility for fun (not affiliated with any real person or agency)",
        "footer.tarotNote": "Tarot is a fun format that draws fixed readings at random. It does not settle the future.",
        "footer.fortuneNote": "Readings are fun content built from saju rules. Do not use them as a basis for investment or medical decisions.",
        "footer.newyearNote": "The New Year reading is fun content built from saju rules. Do not use it as a basis for investment or medical decisions.",
        "footer.rankingNote": "Fan counts and check-ins are demo figures. Scores come from the saju engine.",
        "footer.friendsNote": "A friend's birth date is stored only in this browser and is never sent to a server.",
        "footer.authNote": "This MVP stores accounts in your browser (localStorage) with no server. A real service should use server authentication.",
        "footer.idolsNote": "Idol information comes from public profiles, and birth dates are used only for saju calculation. This is a fictional compatibility, unrelated to the real people.",
        "footer.calendarNote": "Birthdays and debut dates follow public profiles and may change.",
        "footer.homeNote": "Compatibility and readings here are fictional results that reinterpret saju rules for fun, unrelated to the real people or their agencies. Saju: 24 solar terms from solar longitude, lunisolar conversion, 60-day cycle (Asia/Seoul). Idol photos: public Wikipedia/Wikimedia images.",
    },
    "ja": {
        "footer.refund": "決済・返金",
        "footer.legalDisclaimer": "遊びで見る仮想の相性（実在の人物・事務所とは無関係）",
        "footer.tarotNote": "タロットは決まった解釈をランダムに引くお楽しみコンテンツです。未来を確定するものではありません。",
        "footer.fortuneNote": "四柱推命の計算規則で作ったお楽しみの運勢です。投資・医療などの重要な判断の根拠にしないでください。",
        "footer.newyearNote": "新年運勢は四柱推命の計算規則で作ったお楽しみコンテンツです。投資・医療などの重要な判断の根拠にしないでください。",
        "footer.rankingNote": "ファン数・出席はデモ集計です。点数は四柱エンジンの計算値です。",
        "footer.friendsNote": "友達の生年月日はこのブラウザにのみ保存され、サーバーには送信されません。",
        "footer.authNote": "このMVPはサーバーなしでブラウザ（localStorage）にアカウントを保存します。実サービスではサーバー認証に置き換える必要があります。",
        "footer.idolsNote": "アイドル情報は公開プロフィール基準で、生年月日は四柱計算にのみ使われます。実在の人物とは無関係な仮想の相性です。",
        "footer.calendarNote": "誕生日・デビュー日は公開プロフィール基準で、変更されることがあります。",
        "footer.homeNote": "このサービスの相性・運勢は四柱推命の計算規則を遊びとして解釈した仮想の結果で、実在の人物・事務所とは無関係です。四柱計算：太陽黄経による24節気・朔望による陰陽暦変換・60干支（Asia/Seoul）。アイドル写真：Wikipedia/Wikimedia の公開画像。",
    },
    "zh-Hans": {
        "footer.refund": "支付与退款",
        "footer.legalDisclaimer": "仅供娱乐的虚拟契合度（与真实人物及公司无关）",
        "footer.tarotNote": "塔罗是把固定解读随机抽出的娱乐内容，并不决定未来。",
        "footer.fortuneNote": "运势是依据四柱命理规则制作的娱乐内容，请勿作为投资、医疗等重要决定的依据。",
        "footer.newyearNote": "新年运势是依据四柱命理规则制作的娱乐内容，请勿作为投资、医疗等重要决定的依据。",
        "footer.rankingNote": "粉丝数与签到为演示数据，分数由四柱引擎计算。",
        "footer.friendsNote": "好友的出生日期只保存在此浏览器中，不会发送到服务器。",
        "footer.authNote": "此 MVP 不使用服务器，账户保存在浏览器（localStorage）中。正式服务应改为服务器认证。",
        "footer.idolsNote": "偶像信息基于公开资料，出生日期仅用于四柱计算。这是与真实人物无关的虚拟契合度。",
        "footer.calendarNote": "生日与出道日基于公开资料，可能会变更。",
        "footer.homeNote": "本服务的契合度与运势是把四柱命理规则娱乐化的虚拟结果，与真实人物及公司无关。四柱计算：基于太阳黄经的24节气、朔望阴阳历换算、60甲子（Asia/Seoul）。偶像照片：Wikipedia/Wikimedia 公开图片。",
    },
    "es": {
        "footer.refund": "Pago y reembolsos",
        "footer.legalDisclaimer": "Compatibilidad ficticia por diversión (sin relación con personas ni agencias reales)",
        "footer.tarotNote": "El tarot es contenido de entretenimiento que saca lecturas fijas al azar. No determina el futuro.",
        "footer.fortuneNote": "Las lecturas son contenido de entretenimiento hecho con reglas de saju. No las uses como base para decisiones de inversión o médicas.",
        "footer.newyearNote": "La lectura de Año Nuevo es contenido de entretenimiento hecho con reglas de saju. No la uses como base para decisiones de inversión o médicas.",
        "footer.rankingNote": "Los recuentos de fans y las visitas son datos de demostración. Las puntuaciones salen del motor saju.",
        "footer.friendsNote": "La fecha de nacimiento de un amigo se guarda solo en este navegador y nunca se envía a un servidor.",
        "footer.authNote": "Este MVP guarda las cuentas en el navegador (localStorage) sin servidor. Un servicio real debería usar autenticación en servidor.",
        "footer.idolsNote": "La información de los idols proviene de perfiles públicos y la fecha de nacimiento solo se usa para el cálculo saju. Es una compatibilidad ficticia, sin relación con las personas reales.",
        "footer.calendarNote": "Los cumpleaños y debuts siguen perfiles públicos y pueden cambiar.",
        "footer.homeNote": "La compatibilidad y las lecturas son resultados ficticios que reinterpretan reglas de saju por diversión, sin relación con las personas reales ni sus agencias. Saju: 24 términos solares por longitud solar, conversión lunisolar, ciclo de 60 días (Asia/Seoul). Fotos de idols: imágenes públicas de Wikipedia/Wikimedia.",
    },
    "id": {
        "footer.refund": "Pembayaran & pengembalian",
        "footer.legalDisclaimer": "Kecocokan fiktif untuk hiburan (tidak terkait orang atau agensi nyata)",
        "footer.tarotNote": "Tarot adalah konten hiburan yang menarik tafsir tetap secara acak. Tidak menentukan masa depan.",
        "footer.fortuneNote": "Ramalan adalah konten hiburan dari aturan saju. Jangan dijadikan dasar keputusan investasi atau medis.",
        "footer.newyearNote": "Ramalan tahun baru adalah konten hiburan dari aturan saju. Jangan dijadikan dasar keputusan investasi atau medis.",
        "footer.rankingNote": "Jumlah penggemar dan kehadiran adalah data demo. Skor dihitung mesin saju.",
        "footer.friendsNote": "Tanggal lahir teman hanya disimpan di browser ini dan tidak dikirim ke server.",
        "footer.authNote": "MVP ini menyimpan akun di browser (localStorage) tanpa server. Layanan nyata sebaiknya memakai autentikasi server.",
        "footer.idolsNote": "Info idol berasal dari profil publik dan tanggal lahir hanya dipakai untuk hitungan saju. Ini kecocokan fiktif, tidak terkait orang sebenarnya.",
        "footer.calendarNote": "Ulang tahun dan tanggal debut mengikuti profil publik dan bisa berubah.",
        "footer.homeNote": "Kecocokan dan ramalan di sini adalah hasil fiktif yang menafsirkan aturan saju untuk hiburan, tidak terkait orang atau agensi nyata. Saju: 24 istilah matahari, konversi kalender lunar, siklus 60 hari (Asia/Seoul). Foto idol: gambar publik Wikipedia/Wikimedia.",
    },
    "th": {
        "footer.refund": "การชำระเงินและการคืนเงิน",
        "footer.legalDisclaimer": "ความเข้ากันแบบสมมติเพื่อความบันเทิง (ไม่เกี่ยวข้องกับบุคคลหรือต้นสังกัดจริง)",
        "footer.tarotNote": "ทาโรต์เป็นคอนเทนต์บันเทิงที่สุ่มคำทำนายสำเร็จรูป ไม่ได้กำหนดอนาคต",
        "footer.fortuneNote": "ดวงเป็นคอนเทนต์บันเทิงที่สร้างจากกฎซาจู อย่าใช้เป็นเหตุผลตัดสินใจลงทุนหรือการแพทย์",
        "footer.newyearNote": "ดวงปีใหม่เป็นคอนเทนต์บันเทิงที่สร้างจากกฎซาจู อย่าใช้เป็นเหตุผลตัดสินใจลงทุนหรือการแพทย์",
        "footer.rankingNote": "จำนวนแฟนและการเช็กอินเป็นข้อมูลตัวอย่าง คะแนนคำนวณจากเอนจินซาจู",
        "footer.friendsNote": "วันเกิดของเพื่อนถูกเก็บไว้ในเบราว์เซอร์นี้เท่านั้น ไม่ส่งไปเซิร์ฟเวอร์",
        "footer.authNote": "MVP นี้เก็บบัญชีในเบราว์เซอร์ (localStorage) โดยไม่มีเซิร์ฟเวอร์ บริการจริงควรใช้การยืนยันตัวตนฝั่งเซิร์ฟเวอร์",
        "footer.idolsNote": "ข้อมูลไอดอลอ้างอิงโปรไฟล์สาธารณะ และวันเกิดใช้เพียงคำนวณซาจู นี่คือความเข้ากันแบบสมมติ ไม่เกี่ยวกับบุคคลจริง",
        "footer.calendarNote": "วันเกิดและวันเดบิวต์อ้างอิงโปรไฟล์สาธารณะและอาจเปลี่ยนแปลงได้",
        "footer.homeNote": "ความเข้ากันและดวงในบริการนี้เป็นผลสมมติจากการตีความกฎซาจูเพื่อความบันเทิง ไม่เกี่ยวข้องกับบุคคลหรือต้นสังกัดจริง การคำนวณซาจู: 24 ฤดูกาลตามลองจิจูดสุริยะ แปลงปฏิทินจันทรคติ วัฏจักร 60 วัน (Asia/Seoul) รูปไอดอล: ภาพสาธารณะ Wikipedia/Wikimedia",
    },
    "vi": {
        "footer.refund": "Thanh toán & hoàn tiền",
        "footer.legalDisclaimer": "Độ hợp mang tính hư cấu cho vui (không liên quan người thật hay công ty)",
        "footer.tarotNote": "Tarot là nội dung giải trí rút ngẫu nhiên các lời giải có sẵn. Không quyết định tương lai.",
        "footer.fortuneNote": "Vận may là nội dung giải trí dựng từ quy tắc saju. Đừng dùng làm căn cứ cho quyết định đầu tư hay y tế.",
        "footer.newyearNote": "Vận may năm mới là nội dung giải trí dựng từ quy tắc saju. Đừng dùng làm căn cứ cho quyết định đầu tư hay y tế.",
        "footer.rankingNote": "Số fan và điểm danh là số liệu demo. Điểm do engine saju tính.",
        "footer.friendsNote": "Ngày sinh của bạn bè chỉ lưu trong trình duyệt này và không gửi lên máy chủ.",
        "footer.authNote": "MVP này lưu tài khoản trong trình duyệt (localStorage), không có máy chủ. Dịch vụ thật nên dùng xác thực máy chủ.",
        "footer.idolsNote": "Thông tin idol dựa trên hồ sơ công khai và ngày sinh chỉ dùng để tính saju. Đây là độ hợp hư cấu, không liên quan người thật.",
        "footer.calendarNote": "Sinh nhật và ngày debut theo hồ sơ công khai và có thể thay đổi.",
        "footer.homeNote": "Độ hợp và vận may ở đây là kết quả hư cấu diễn giải quy tắc saju cho vui, không liên quan người thật hay công ty. Cách tính saju: 24 tiết khí theo kinh độ mặt trời, chuyển lịch âm dương, chu kỳ 60 ngày (Asia/Seoul). Ảnh idol: hình công khai Wikipedia/Wikimedia.",
    },
    "pt-BR": {
        "footer.refund": "Pagamento e reembolsos",
        "footer.legalDisclaimer": "Compatibilidade fictícia por diversão (sem relação com pessoas ou agências reais)",
        "footer.tarotNote": "O tarô é conteúdo de entretenimento que sorteia leituras fixas. Não determina o futuro.",
        "footer.fortuneNote": "As leituras são conteúdo de entretenimento feito com regras de saju. Não use como base para decisões de investimento ou médicas.",
        "footer.newyearNote": "A leitura de Ano-Novo é conteúdo de entretenimento feito com regras de saju. Não use como base para decisões de investimento ou médicas.",
        "footer.rankingNote": "Contagens de fãs e check-ins são dados de demonstração. As notas vêm do motor saju.",
        "footer.friendsNote": "A data de nascimento de um amigo fica só neste navegador e nunca é enviada a um servidor.",
        "footer.authNote": "Este MVP guarda as contas no navegador (localStorage), sem servidor. Um serviço real deve usar autenticação no servidor.",
        "footer.idolsNote": "As informações dos idols vêm de perfis públicos e a data de nascimento só é usada no cálculo saju. É uma compatibilidade fictícia, sem relação com as pessoas reais.",
        "footer.calendarNote": "Aniversários e datas de estreia seguem perfis públicos e podem mudar.",
        "footer.homeNote": "A compatibilidade e as leituras aqui são resultados fictícios que reinterpretam regras de saju por diversão, sem relação com as pessoas reais ou suas agências. Saju: 24 termos solares pela longitude solar, conversão lunissolar, ciclo de 60 dias (Asia/Seoul). Fotos de idols: imagens públicas da Wikipedia/Wikimedia.",
    },
    "ar": {
        "footer.refund": "الدفع والاسترداد",
        "footer.legalDisclaimer": "توافق خيالي للتسلية (لا علاقة له بأشخاص أو وكالات حقيقية)",
        "footer.tarotNote": "التارو محتوى ترفيهي يسحب قراءات جاهزة عشوائيًا، ولا يحدد المستقبل.",
        "footer.fortuneNote": "القراءات محتوى ترفيهي مبني على قواعد الساجو. لا تستخدمها أساسًا لقرارات استثمارية أو طبية.",
        "footer.newyearNote": "قراءة العام الجديد محتوى ترفيهي مبني على قواعد الساجو. لا تستخدمها أساسًا لقرارات استثمارية أو طبية.",
        "footer.rankingNote": "أعداد المعجبين والحضور بيانات تجريبية، والدرجات يحسبها محرك الساجو.",
        "footer.friendsNote": "يُحفظ تاريخ ميلاد الصديق في هذا المتصفح فقط ولا يُرسل إلى أي خادم.",
        "footer.authNote": "يحفظ هذا الإصدار الحسابات في المتصفح (localStorage) دون خادم. الخدمة الحقيقية تحتاج تحققًا من الخادم.",
        "footer.idolsNote": "معلومات الآيدول من ملفات عامة، وتاريخ الميلاد يُستخدم لحساب الساجو فقط. هذا توافق خيالي لا علاقة له بالأشخاص الحقيقيين.",
        "footer.calendarNote": "أعياد الميلاد ومواعيد الظهور وفق الملفات العامة وقد تتغير.",
        "footer.homeNote": "التوافق والأحكام هنا نتائج خيالية تعيد تفسير قواعد الساجو للتسلية، ولا علاقة لها بالأشخاص أو وكالاتهم. الحساب: 24 فترة شمسية، تحويل التقويم القمري، دورة 60 يومًا (Asia/Seoul). صور الآيدول: صور عامة من Wikipedia/Wikimedia.",
    },
}


def apply(lang, add):
    path = os.path.join(ROOT, "i18n", lang + ".json")
    d = json.load(open(path, encoding="utf-8"))
    d["keys"].update(add)
    tr = d.setdefault("meta", {}).setdefault("translated", [])
    tr[:] = sorted(set(tr) | set(add))
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(lang, len(d["keys"]))


def main():
    apply("ko", KO)
    apply("en", T["en"])
    for lang, add in T.items():
        if lang == "en":
            continue
        apply(lang, add)
    # 번체: 간체 값을 OpenCC 로 변환해 채움
    try:
        import opencc
    except ImportError:
        print("opencc 없음 — zh-Hant 수동 확인 필요")
        return
    cc = opencc.OpenCC("s2twp")
    path = os.path.join(ROOT, "i18n", "zh-Hant.json")
    d = json.load(open(path, encoding="utf-8"))
    add = {k: cc.convert(v) for k, v in T["zh-Hans"].items()}
    d["keys"].update(add)
    tr = d.setdefault("meta", {}).setdefault("translated", [])
    tr[:] = sorted(set(tr) | set(add))
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("zh-Hant", len(d["keys"]))


if __name__ == "__main__":
    main()
