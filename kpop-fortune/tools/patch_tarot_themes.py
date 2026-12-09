# -*- coding: utf-8 -*-
"""타로 주제별 문장 보강 — food(오늘 뭐 먹지) 구체 메뉴 + 주제별 오늘 할 일 + 3장 자리 이름.

usage: python3 tools/patch_tarot_themes.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "data", "tarot-frames.json")

THEMES = ["today", "love", "crush", "reunion", "soulmate", "money",
          "idolCompatibility", "fan", "study", "work", "social", "food"]

POS = {
 "es": {
  "today": ["Mensaje de hoy"],
  "love": ["Tu corazón", "Su corazón", "Hacia dónde va"],
  "crush": ["Lo que sientes", "Su mirada", "Cuándo acercarte"],
  "reunion": ["Su corazón hoy", "Lo que queda", "Posibilidad de volver"],
  "soulmate": ["Cómo será esa persona", "Cuándo la conoces", "Qué preparar"],
  "money": ["Flujo del dinero", "Por dónde se escapa", "Oportunidad"],
  "idolCompatibility": ["Tu corazón", "La energía de tu bias", "Su química"],
  "fan": ["Suerte con entradas", "Suerte con photocards", "Suerte en el fansign"],
  "study": ["Concentración de hoy", "Suerte en el examen", "Cómo estudiar hoy"],
  "work": ["Flujo del trabajo", "La gente con la que trabajas", "Qué cuidar"],
  "social": ["Temperatura de la relación", "Lo que siente de verdad", "Qué hacer primero"],
  "food": ["Lo que te apetece", "Lo que te asienta", "El plato de hoy"],
 },
 "id": {
  "today": ["Pesan hari ini"],
  "love": ["Hatimu", "Hatinya", "Arah hubungan"],
  "crush": ["Perasaanmu", "Pandangannya", "Kapan mendekat"],
  "reunion": ["Hatinya sekarang", "Yang tersisa", "Peluang kembali"],
  "soulmate": ["Seperti apa dia", "Kapan bertemu", "Apa yang disiapkan"],
  "money": ["Aliran uang", "Dari mana bocor", "Peluang"],
  "idolCompatibility": ["Hatimu", "Energi bias-mu", "Kecocokan kita"],
  "fan": ["Hoki tiket", "Hoki photocard", "Hoki fansign"],
  "study": ["Fokus sekarang", "Hoki ujian", "Cara belajar hari ini"],
  "work": ["Alur kerja", "Orang yang bekerja denganmu", "Yang perlu dijaga"],
  "social": ["Suhu hubungan", "Isi hati sebenarnya", "Langkah pertama"],
  "food": ["Yang kamu inginkan", "Yang menenangkan perut", "Menu hari ini"],
 },
 "th": {
  "today": ["ข้อความวันนี้"],
  "love": ["ใจของคุณ", "ใจของเขา", "ทิศทางความสัมพันธ์"],
  "crush": ["ความรู้สึกของคุณ", "สายตาของเขา", "จังหวะที่ควรเข้าใกล้"],
  "reunion": ["ใจเขาเวลานี้", "สิ่งที่ยังเหลือ", "โอกาสกลับมา"],
  "soulmate": ["ลักษณะของคนนั้น", "เวลาที่จะพบ", "สิ่งที่ต้องเตรียม"],
  "money": ["กระแสเงิน", "จุดที่รั่ว", "โอกาส"],
  "idolCompatibility": ["ใจของคุณ", "พลังของไบแอส", "เคมีของเรา"],
  "fan": ["ดวงตั๋ว", "ดวงโฟโต้การ์ด", "ดวงแฟนไซน์"],
  "study": ["สมาธิตอนนี้", "ดวงสอบ", "วิธีอ่านหนังสือวันนี้"],
  "work": ["กระแสงาน", "คนที่ทำงานด้วย", "สิ่งที่ต้องระวัง"],
  "social": ["อุณหภูมิความสัมพันธ์", "ใจจริงของเขา", "สิ่งที่ควรทำก่อน"],
  "food": ["รสที่อยากกิน", "เมนูที่ทำให้ท้องสบาย", "มื้อวันนี้"],
 },
 "vi": {
  "today": ["Thông điệp hôm nay"],
  "love": ["Lòng bạn", "Lòng người ấy", "Hướng của mối quan hệ"],
  "crush": ["Cảm xúc của bạn", "Ánh nhìn của người ấy", "Khi nào nên đến gần"],
  "reunion": ["Lòng người ấy bây giờ", "Điều còn lại", "Khả năng quay lại"],
  "soulmate": ["Người ấy thế nào", "Khi nào gặp", "Cần chuẩn bị gì"],
  "money": ["Dòng tiền", "Chỗ rò rỉ", "Cơ hội"],
  "idolCompatibility": ["Lòng bạn", "Khí chất của bias", "Độ hợp của hai ta"],
  "fan": ["Vận mua vé", "Vận photocard", "Vận fansign"],
  "study": ["Sự tập trung hiện tại", "Vận thi cử", "Cách học hôm nay"],
  "work": ["Dòng công việc", "Người làm cùng", "Điều cần để ý"],
  "social": ["Nhiệt độ quan hệ", "Lòng thật của người ấy", "Việc nên làm trước"],
  "food": ["Vị bạn đang thèm", "Món làm dịu bụng", "Bữa của hôm nay"],
 },
 "pt-BR": {
  "today": ["Mensagem de hoje"],
  "love": ["Seu coração", "O coração dela(e)", "Para onde vai"],
  "crush": ["O que você sente", "O olhar dela(e)", "Quando chegar perto"],
  "reunion": ["O coração dela(e) agora", "O que restou", "Chance de voltar"],
  "soulmate": ["Como essa pessoa é", "Quando vocês se encontram", "O que preparar"],
  "money": ["Fluxo do dinheiro", "Por onde vaza", "Oportunidade"],
  "idolCompatibility": ["Seu coração", "A energia do seu bias", "Nossa química"],
  "fan": ["Sorte no ingresso", "Sorte no photocard", "Sorte no fansign"],
  "study": ["Foco de agora", "Sorte na prova", "Como estudar hoje"],
  "work": ["Fluxo do trabalho", "Quem trabalha com você", "O que observar"],
  "social": ["Temperatura da relação", "O que ela(e) sente de fato", "O que fazer primeiro"],
  "food": ["O que você quer comer", "O que assenta o estômago", "O prato de hoje"],
 },
 "ar": {
  "today": ["رسالة اليوم"],
  "love": ["قلبك", "قلب الطرف الآخر", "إلى أين تسير العلاقة"],
  "crush": ["ما تشعر به", "نظرته إليك", "متى تقترب"],
  "reunion": ["قلبه الآن", "ما بقي من الرابط", "فرصة العودة"],
  "soulmate": ["صفات هذا الشخص", "وقت اللقاء", "ما تستعد له"],
  "money": ["مسار المال", "من أين يتسرب", "الفرصة"],
  "idolCompatibility": ["قلبك", "طاقة الباياس", "كيمياء العلاقة"],
  "fan": ["حظ التذاكر", "حظ البطاقات", "حظ لقاء التوقيع"],
  "study": ["تركيزك الآن", "حظ الاختبار", "طريقة الدراسة اليوم"],
  "work": ["مسار العمل", "من تعمل معه", "ما يجب الحذر منه"],
  "social": ["حرارة العلاقة", "ما يشعر به فعلًا", "أول خطوة"],
  "food": ["ما تشتهيه", "ما يريح معدتك", "طبق اليوم"],
 },
 "zh-Hans": {
  "today": ["今天的信息"],
  "love": ["我的心意", "对方的心意", "关系的走向"],
  "crush": ["我的感情", "对方的视线", "靠近的时机"],
  "reunion": ["对方现在的心意", "剩下的缘分", "复合的可能"],
  "soulmate": ["缘分的特征", "相遇的时机", "要准备的事"],
  "money": ["钱的流向", "漏财之处", "机会"],
  "idolCompatibility": ["我的心意", "本命的气场", "我们的默契"],
  "fan": ["抢票运", "小卡运", "签售运"],
  "study": ["现在的专注力", "考试运", "今天的学习法"],
  "work": ["工作走向", "一起工作的人", "要注意的事"],
  "social": ["关系的温度", "对方的真心", "先做的事"],
  "food": ["现在想吃的味道", "安抚肠胃的一道", "今天的一餐"],
 },
 "zh-Hant": {
  "today": ["今天的訊息"],
  "love": ["我的心意", "對方的心意", "關係的走向"],
  "crush": ["我的感情", "對方的視線", "靠近的時機"],
  "reunion": ["對方現在的心意", "剩下的緣分", "復合的可能"],
  "soulmate": ["緣分的特徵", "相遇的時機", "要準備的事"],
  "money": ["錢的流向", "漏財之處", "機會"],
  "idolCompatibility": ["我的心意", "本命的氣場", "我們的默契"],
  "fan": ["搶票運", "小卡運", "簽售運"],
  "study": ["現在的專注力", "考試運", "今天的學習法"],
  "work": ["工作走向", "一起工作的人", "要注意的事"],
  "social": ["關係的溫度", "對方的真心", "先做的事"],
  "food": ["現在想吃的味道", "安撫腸胃的一道", "今天的一餐"],
 },
}

FOOD_POS = {
 "ko": ["지금 당기는 맛", "속을 달래 줄 메뉴", "오늘의 한 끼"],
 "en": ["What you crave", "What settles you", "Today's plate"],
 "ja": ["今食べたい味", "胃をなだめる一品", "今日のごはん"],
 "zh-Hans": ["现在想吃的味道", "安抚肠胃的一道", "今天的一餐"],
 "zh-Hant": ["現在想吃的味道", "安撫腸胃的一道", "今天的一餐"],
 "es": ["Lo que te apetece", "Lo que te asienta", "El plato de hoy"],
 "id": ["Yang kamu inginkan", "Yang menenangkan perut", "Menu hari ini"],
 "th": ["รสที่อยากกิน", "เมนูที่ทำให้ท้องสบาย", "มื้อวันนี้"],
 "vi": ["Vị bạn đang thèm", "Món làm dịu bụng", "Bữa của hôm nay"],
 "pt-BR": ["O que você quer comer", "O que assenta o estômago", "O prato de hoje"],
 "ar": ["ما تشتهيه", "ما يريح معدتك", "طبق اليوم"],
}

THEME_ACT = {
 "ko": {
  "today": "오늘 하나만 골라 끝내면 나머지가 따라와요.",
  "love": "좋아하는 마음을 먼저 한 문장으로 말해 보세요.",
  "crush": "답장을 기다리기보다 안부를 먼저 건네요.",
  "reunion": "연락은 짧게, 기대는 조금만 걸어 두세요.",
  "soulmate": "새 사람을 만날 자리 하나를 이번 주에 잡아 두세요.",
  "money": "오늘 쓴 돈 세 줄만 적어 보세요. 새는 곳이 보여요.",
  "idolCompatibility": "최애에게 오늘의 마음 한 줄을 적어 보세요.",
  "fan": "응원 예산과 시간을 먼저 정해 두면 마음이 편해요.",
  "study": "25분 타이머 하나로 지금 바로 시작하세요.",
  "work": "확인 질문 하나를 오늘 안에 보내 두세요.",
  "social": "연락이 뜸했던 한 사람에게 안부를 먼저 보내요.",
  "food": "메뉴는 하나로 정하고, 물은 따뜻하게 곁들이세요."
 },
 "en": {
  "today": "Finish one thing today and the rest follows.",
  "love": "Say what you feel in one sentence first.",
  "crush": "Send the first hello instead of waiting for a reply.",
  "reunion": "Keep the message short and the hope small.",
  "soulmate": "Put one chance to meet someone new on this week's calendar.",
  "money": "Write down three things you spent today; the leak shows up.",
  "idolCompatibility": "Write one line to your bias about today.",
  "fan": "Set the budget and the hour before you queue.",
  "study": "Start now with a single 25-minute timer.",
  "work": "Send the one confirming question before the day ends.",
  "social": "Message the person you have gone quiet with.",
  "food": "Pick one menu and keep the drink warm."
 },
 "ja": {
  "today": "今日は一つ終わらせれば、残りはついてきます。",
  "love": "好きな気持ちを先に一文で伝えてみて。",
  "crush": "返事を待つより、先に挨拶を一つ。",
  "reunion": "連絡は短く、期待は少しだけ。",
  "soulmate": "新しい人に会う予定を今週一つ入れて。",
  "money": "今日使ったお金を三行だけ書いて。漏れが見えます。",
  "idolCompatibility": "推しへの今日の気持ちを一行書いてみて。",
  "fan": "応援の予算と時間を先に決めると楽になります。",
  "study": "25分のタイマー一つで今すぐ始めて。",
  "work": "確認の質問を一つ、今日中に送って。",
  "social": "ご無沙汰の人に先に連絡を。",
  "food": "メニューは一つに決めて、飲み物は温かく。"
 },
 "zh-Hans": {
  "today": "今天先完成一件，剩下的会跟上。",
  "love": "先把喜欢说成一句话。",
  "crush": "别等回复，先打个招呼。",
  "reunion": "联系短一点，期待小一点。",
  "soulmate": "这周先约一个能遇见新人的场合。",
  "money": "把今天花的三笔记下来，漏洞就看得见。",
  "idolCompatibility": "给本命写一句今天的心情。",
  "fan": "先把应援的预算和时间定下来，心会轻松。",
  "study": "用一个二十五分钟的计时器，现在就开。",
  "work": "今天把那个确认的问题发出去。",
  "social": "先联系那个很久没说话的人。",
  "food": "菜单只定一个，饮料选热的。"
 },
 "zh-Hant": {
  "today": "今天先完成一件，剩下的會跟上。",
  "love": "先把喜歡說成一句話。",
  "crush": "別等回覆，先打個招呼。",
  "reunion": "聯繫短一點，期待小一點。",
  "soulmate": "這週先約一個能遇見新人的場合。",
  "money": "把今天花的三筆記下來，漏洞就看得見。",
  "idolCompatibility": "給本命寫一句今天的心情。",
  "fan": "先把應援的預算和時間定下來，心會輕鬆。",
  "study": "用一個二十五分鐘的計時器，現在就開。",
  "work": "今天把那個確認的問題發出去。",
  "social": "先聯繫那個很久沒說話的人。",
  "food": "菜單只定一個，飲料選熱的。"
 },
 "es": {
  "today": "Termina una cosa hoy y el resto llega.",
  "love": "Di lo que sientes en una frase, primero.",
  "crush": "Escribe tú primero en vez de esperar respuesta.",
  "reunion": "Mensaje corto y esperanza pequeña.",
  "soulmate": "Apunta esta semana una ocasión de conocer a alguien.",
  "money": "Apunta tres gastos de hoy: la fuga aparece.",
  "idolCompatibility": "Escribe una línea a tu bias sobre hoy.",
  "fan": "Fija presupuesto y hora antes de la fila.",
  "study": "Empieza ya con un temporizador de 25 minutos.",
  "work": "Envía hoy la pregunta que confirma.",
  "social": "Escribe primero a quien tienes abandonado.",
  "food": "Elige un solo plato y toma la bebida caliente."
 },
 "id": {
  "today": "Selesaikan satu hal hari ini, sisanya mengikuti.",
  "love": "Ucapkan perasaanmu dulu dalam satu kalimat.",
  "crush": "Sapa dulu daripada menunggu balasan.",
  "reunion": "Pesan singkat, harapan kecil.",
  "soulmate": "Jadwalkan satu kesempatan bertemu orang baru minggu ini.",
  "money": "Catat tiga pengeluaran hari ini; kebocorannya terlihat.",
  "idolCompatibility": "Tulis satu baris untuk bias-mu hari ini.",
  "fan": "Tetapkan anggaran dan jam sebelum antre.",
  "study": "Mulai sekarang dengan timer 25 menit.",
  "work": "Kirim satu pertanyaan konfirmasi hari ini.",
  "social": "Hubungi dulu orang yang sudah lama diam.",
  "food": "Pilih satu menu dan minum yang hangat."
 },
 "th": {
  "today": "วันนี้ทำสักอย่างให้จบ ที่เหลือจะตามมา",
  "love": "บอกความรู้สึกเป็นประโยคเดียวไปก่อน",
  "crush": "ทักก่อนดีกว่ารอคำตอบ",
  "reunion": "ข้อความสั้น ๆ ความหวังเล็ก ๆ",
  "soulmate": "จองโอกาสพบคนใหม่สักครั้งในสัปดาห์นี้",
  "money": "จดรายจ่ายวันนี้สามบรรทัด รอยรั่วจะโผล่",
  "idolCompatibility": "เขียนถึงไบแอสหนึ่งบรรทัดวันนี้",
  "fan": "ตั้งงบและเวลาก่อนต่อคิว",
  "study": "เริ่มเลยด้วยตัวจับเวลา 25 นาที",
  "work": "ส่งคำถามยืนยันหนึ่งข้อวันนี้",
  "social": "ทักคนที่ห่างหายไปก่อน",
  "food": "เลือกเมนูเดียว แล้วดื่มอะไรอุ่น ๆ"
 },
 "vi": {
  "today": "Hôm nay xong một việc là phần còn lại theo sau.",
  "love": "Nói cảm xúc thành một câu trước đã.",
  "crush": "Nhắn trước thay vì chờ hồi âm.",
  "reunion": "Tin nhắn ngắn, hy vọng nhỏ.",
  "soulmate": "Đặt một dịp gặp người mới trong tuần này.",
  "money": "Ghi ba khoản chi hôm nay, chỗ rò sẽ hiện ra.",
  "idolCompatibility": "Viết một dòng cho bias hôm nay.",
  "fan": "Đặt ngân sách và giờ trước khi xếp hàng.",
  "study": "Bắt đầu ngay với hẹn giờ 25 phút.",
  "work": "Gửi câu hỏi xác nhận trong hôm nay.",
  "social": "Nhắn trước cho người đã lâu không liên lạc.",
  "food": "Chọn một món và uống đồ ấm."
 },
 "pt-BR": {
  "today": "Termine uma coisa hoje e o resto acompanha.",
  "love": "Diga o que sente em uma frase, primeiro.",
  "crush": "Mande você a primeira mensagem em vez de esperar.",
  "reunion": "Mensagem curta e esperança pequena.",
  "soulmate": "Marque nesta semana uma chance de conhecer alguém.",
  "money": "Anote três gastos de hoje: o vazamento aparece.",
  "idolCompatibility": "Escreva uma linha para o seu bias hoje.",
  "fan": "Defina orçamento e horário antes da fila.",
  "study": "Comece agora com um timer de 25 minutos.",
  "work": "Envie hoje a pergunta que confirma.",
  "social": "Fale primeiro com quem está em silêncio.",
  "food": "Escolha um prato e beba algo quente."
 },
 "ar": {
  "today": "أنهِ شيئًا واحدًا اليوم ويأتي الباقي.",
  "love": "قل ما تشعر به في جملة واحدة أولًا.",
  "crush": "أرسل التحية أولًا بدل انتظار الرد.",
  "reunion": "رسالة قصيرة وأمل صغير.",
  "soulmate": "ضع هذا الأسبوع فرصة للقاء شخص جديد.",
  "money": "اكتب ثلاثة مصاريف اليوم؛ سيظهر التسرب.",
  "idolCompatibility": "اكتب سطرًا لباياسك اليوم.",
  "fan": "حدد الميزانية والوقت قبل الطابور.",
  "study": "ابدأ الآن بمؤقت 25 دقيقة.",
  "work": "أرسل سؤال التأكيد اليوم.",
  "social": "بادر بالرسالة لمن انقطعت عنه.",
  "food": "اختر طبقًا واحدًا واشرب شيئًا دافئًا."
 },
}

FOOD = {
 "ko": {
  "elem": {
   "불": {"dish": "매콤한 떡볶이·제육볶음·숯불구이", "alt": "김치볶음밥", "mood": "속이 확 달아오르는 맛", "reason": "오늘 기운이 빨라서 자극이 약이 돼요"},
   "물": {"dish": "칼국수·순두부찌개·해물우동", "alt": "계란국", "mood": "목과 마음이 같이 눅는 국물", "reason": "말이 많은 날엔 국물이 목을 편하게 해요"},
   "공기": {"dish": "샌드위치·샐러드파스타·요거트볼", "alt": "토스트와 커피", "mood": "가볍게 정리되는 한 접시", "reason": "머리가 맑아야 선택이 빨라져요"},
   "흙": {"dish": "비빔밥·제육덮밥·돈가스 정식", "alt": "주먹밥", "mood": "오후까지 버티는 든든함", "reason": "기운을 바닥에 붙여 오래 가게 해요"}
  },
  "suit": {"wands": "매콤한 구이·볶음", "cups": "따뜻한 국물·면", "swords": "샐러드·브런치처럼 가벼운 것", "pentacles": "밥·덮밥처럼 든든한 것", "major": "평소 안 먹던 메뉴 하나"},
  "lens": {"up": "{dish} 어때요? {mood}.", "rev": "{dish}은 오늘 조금 무거워요. {alt}처럼 가볍게 가요."},
  "syn": "오늘의 한 끼는 {dish}. {reason}. {mood}도 같이 챙겨요.",
  "act": "메뉴는 {dish} 하나로 정하고, 물은 따뜻하게 곁들이세요."
 },
 "en": {
  "elem": {
   "불": {"dish": "spicy tteokbokki, stir-fried pork or charcoal-grilled meat", "alt": "kimchi fried rice", "mood": "something that warms you right through", "reason": "your energy moves fast today, so a little heat helps"},
   "물": {"dish": "kalguksu noodles, soft tofu stew or seafood udon", "alt": "egg drop soup", "mood": "a broth that loosens your voice and your mood", "reason": "on a talkative day, soup keeps your throat easy"},
   "공기": {"dish": "a sandwich, salad pasta or a yogurt bowl", "alt": "toast and coffee", "mood": "a light plate that clears your head", "reason": "a clear head makes choices faster"},
   "흙": {"dish": "bibimbap, a pork rice bowl or a full set meal", "alt": "rice balls", "mood": "something that holds you until evening", "reason": "it keeps your energy grounded and steady"}
  },
  "suit": {"wands": "something spicy, grilled or stir-fried", "cups": "warm soup or noodles", "swords": "something light like salad or brunch", "pentacles": "rice or a filling bowl", "major": "one menu you rarely order"},
  "lens": {"up": "How about {dish}? {mood}.", "rev": "{dish} may sit heavy today — go lighter with {alt}."},
  "syn": "Today's plate: {dish}. {reason}. Add {mood}.",
  "act": "Pick one menu — {dish} — and keep the drink warm."
 },
 "ja": {
  "elem": {
   "불": {"dish": "ピリ辛トッポッキ・豚肉炒め・炭火焼き", "alt": "キムチチャーハン", "mood": "体の芯まで温まる味", "reason": "今日は気の巡りが速いので、少しの刺激が薬になります"},
   "물": {"dish": "カルグクス・スンドゥブ・海鮮うどん", "alt": "卵スープ", "mood": "喉と気持ちをゆるめるスープ", "reason": "話が多い日はスープが喉を楽にします"},
   "공기": {"dish": "サンドイッチ・サラダパスタ・ヨーグルトボウル", "alt": "トーストとコーヒー", "mood": "頭が軽くなる一皿", "reason": "頭が澄むと選択が早くなります"},
   "흙": {"dish": "ビビンバ・豚丼・定食", "alt": "おにぎり", "mood": "夕方まで持つ満足感", "reason": "気を地に着けて長く保たせます"}
  },
  "suit": {"wands": "辛い焼き物・炒め物", "cups": "温かいスープ・麺", "swords": "サラダやブランチのような軽いもの", "pentacles": "ご飯・丼のようなしっかりしたもの", "major": "普段頼まないメニューを一つ"},
  "lens": {"up": "{dish} はどうですか？{mood}。", "rev": "{dish} は今日は少し重いかも。{alt} のように軽く。"},
  "syn": "今日の一食は {dish}。{reason}。{mood}も一緒に。",
  "act": "メニューは {dish} に決めて、飲み物は温かいものに。"
 },
 "zh-Hans": {
  "elem": {
   "불": {"dish": "香辣炒年糕、辣炒猪肉、炭火烤肉", "alt": "泡菜炒饭", "mood": "从里到外暖起来的味道", "reason": "今天气走得快，一点辣反而帮你"},
   "물": {"dish": "刀削面、嫩豆腐汤、海鲜乌冬", "alt": "蛋花汤", "mood": "让喉咙和心情都松开的汤", "reason": "话多的一天，汤让喉咙舒服"},
   "공기": {"dish": "三明治、沙拉意面、酸奶碗", "alt": "吐司配咖啡", "mood": "让脑袋清爽的一盘", "reason": "头脑清楚，选择就快"},
   "흙": {"dish": "拌饭、猪肉盖饭、定食", "alt": "饭团", "mood": "能撑到晚上的踏实", "reason": "把气落在地上，才走得久"}
  },
  "suit": {"wands": "辣的烤物或炒菜", "cups": "热汤或面", "swords": "沙拉、早午餐这类轻食", "pentacles": "米饭、盖饭这类扎实的", "major": "平时不点的一个菜单"},
  "lens": {"up": "{dish}怎么样？{mood}。", "rev": "{dish}今天可能偏重，换成{alt}轻一点。"},
  "syn": "今天的一餐是{dish}。{reason}。也配上{mood}。",
  "act": "菜单就定{dish}，饮料选热的。"
 },
 "zh-Hant": {
  "elem": {
   "불": {"dish": "香辣炒年糕、辣炒豬肉、炭火烤肉", "alt": "泡菜炒飯", "mood": "從裡到外暖起來的味道", "reason": "今天氣走得快，一點辣反而幫你"},
   "물": {"dish": "刀削麵、嫩豆腐湯、海鮮烏龍", "alt": "蛋花湯", "mood": "讓喉嚨和心情都鬆開的湯", "reason": "話多的一天，湯讓喉嚨舒服"},
   "공기": {"dish": "三明治、沙拉義麵、優格碗", "alt": "吐司配咖啡", "mood": "讓腦袋清爽的一盤", "reason": "頭腦清楚，選擇就快"},
   "흙": {"dish": "拌飯、豬肉蓋飯、定食", "alt": "飯糰", "mood": "能撐到晚上的踏實", "reason": "把氣落在地上，才走得久"}
  },
  "suit": {"wands": "辣的烤物或炒菜", "cups": "熱湯或麵", "swords": "沙拉、早午餐這類輕食", "pentacles": "米飯、蓋飯這類紮實的", "major": "平時不點的一個菜單"},
  "lens": {"up": "{dish}怎麼樣？{mood}。", "rev": "{dish}今天可能偏重，換成{alt}輕一點。"},
  "syn": "今天的一餐是{dish}。{reason}。也配上{mood}。",
  "act": "菜單就定{dish}，飲料選熱的。"
 },
 "es": {
  "elem": {
   "불": {"dish": "tteokbokki picante, cerdo salteado o carne a la parrilla", "alt": "arroz frito con kimchi", "mood": "algo que te calienta por dentro", "reason": "hoy tu energía va rápida y un poco de picante ayuda"},
   "물": {"dish": "fideos kalguksu, sopa de tofu suave o udon de marisco", "alt": "sopa de huevo", "mood": "un caldo que afloja la voz y el ánimo", "reason": "en un día de hablar mucho, el caldo cuida la garganta"},
   "공기": {"dish": "un sándwich, pasta con ensalada o un bol de yogur", "alt": "tostada y café", "mood": "un plato ligero que despeja la cabeza", "reason": "con la cabeza clara eliges más rápido"},
   "흙": {"dish": "bibimbap, bol de arroz con cerdo o un menú completo", "alt": "bolas de arroz", "mood": "algo que te sostiene hasta la noche", "reason": "mantiene tu energía en el suelo y estable"}
  },
  "suit": {"wands": "algo picante, a la parrilla o salteado", "cups": "sopa caliente o fideos", "swords": "algo ligero como ensalada o brunch", "pentacles": "arroz o un bol contundente", "major": "un plato que casi nunca pides"},
  "lens": {"up": "¿{dish}? {mood}.", "rev": "Hoy {dish} puede caer pesado: mejor {alt}."},
  "syn": "El plato de hoy: {dish}. {reason}. Añade {mood}.",
  "act": "Elige {dish} y toma la bebida caliente."
 },
 "id": {
  "elem": {
   "불": {"dish": "tteokbokki pedas, tumis daging, atau daging bakar arang", "alt": "nasi goreng kimchi", "mood": "hangat sampai ke dalam", "reason": "energimu cepat hari ini, sedikit pedas membantu"},
   "물": {"dish": "mi kalguksu, sundubu, atau udon seafood", "alt": "sup telur", "mood": "kuah yang melemaskan tenggorokan dan hati", "reason": "hari banyak bicara, kuah menjaga tenggorokan"},
   "공기": {"dish": "sandwich, pasta salad, atau yogurt bowl", "alt": "roti panggang dan kopi", "mood": "sajian ringan yang menjernihkan kepala", "reason": "kepala jernih membuat pilihan cepat"},
   "흙": {"dish": "bibimbap, rice bowl daging, atau set menu lengkap", "alt": "nasi kepal", "mood": "kenyang sampai malam", "reason": "menjaga energimu tetap membumi"}
  },
  "suit": {"wands": "pedas, bakar atau tumis", "cups": "kuah hangat atau mi", "swords": "ringan seperti salad atau brunch", "pentacles": "nasi atau mangkuk kenyang", "major": "satu menu yang jarang kamu pesan"},
  "lens": {"up": "{dish}? {mood}.", "rev": "{dish} mungkin berat hari ini — pilih {alt} yang ringan."},
  "syn": "Menu hari ini: {dish}. {reason}. Tambahkan {mood}.",
  "act": "Pilih {dish} dan minum yang hangat."
 },
 "th": {
  "elem": {
   "불": {"dish": "ต็อกบกกีเผ็ด หมูผัด หรือเนื้อย่างถ่าน", "alt": "ข้าวผัดกิมจิ", "mood": "รสที่อุ่นถึงข้างใน", "reason": "วันนี้พลังเดินเร็ว เครื่องเผ็ดนิดหน่อยช่วยได้"},
   "물": {"dish": "คัลกุกซู ซุปเต้าหู้อ่อน หรืออูดงทะเล", "alt": "ซุปไข่", "mood": "น้ำซุปที่คลายทั้งคอและใจ", "reason": "วันที่พูดเยอะ น้ำซุปทำให้คอสบาย"},
   "공기": {"dish": "แซนด์วิช พาสต้าสลัด หรือโยเกิร์ตโบล", "alt": "ขนมปังปิ้งกับกาแฟ", "mood": "จานเบา ๆ ที่ทำให้หัวโล่ง", "reason": "หัวโล่งเลือกได้เร็ว"},
   "흙": {"dish": "บิบิมบับ ข้าวหน้าหมู หรือชุดอาหารครบ", "alt": "ข้าวปั้น", "mood": "อิ่มท้องถึงเย็น", "reason": "ทำให้พลังอยู่กับที่และอยู่นาน"}
  },
  "suit": {"wands": "ของเผ็ด ย่าง หรือผัด", "cups": "ซุปอุ่นหรือเส้น", "swords": "ของเบาเช่นสลัดหรือบรันช์", "pentacles": "ข้าวหรือชามที่อิ่มจริง", "major": "เมนูที่ไม่ค่อยสั่ง"},
  "lens": {"up": "{dish} เป็นยังไง? {mood}", "rev": "วันนี้ {dish} อาจหนักไป เปลี่ยนเป็น {alt} เบา ๆ"},
  "syn": "มื้อวันนี้คือ {dish} {reason} เสริมด้วย {mood}",
  "act": "เลือก {dish} แล้วดื่มอะไรอุ่น ๆ"
 },
 "vi": {
  "elem": {
   "불": {"dish": "tteokbokki cay, thịt xào hoặc thịt nướng than", "alt": "cơm rang kimchi", "mood": "vị nóng ấm từ trong ra", "reason": "hôm nay năng lượng đi nhanh, một chút cay sẽ tốt"},
   "물": {"dish": "mì kalguksu, canh đậu non hoặc udon hải sản", "alt": "canh trứng", "mood": "bát nước dùng làm mềm giọng và lòng", "reason": "ngày nói nhiều, nước dùng giữ cổ họng dễ chịu"},
   "공기": {"dish": "sandwich, pasta salad hoặc bát sữa chua", "alt": "bánh mì nướng và cà phê", "mood": "một đĩa nhẹ làm đầu óc thoáng", "reason": "đầu óc thoáng thì chọn nhanh"},
   "흙": {"dish": "bibimbap, cơm thịt hoặc set ăn đầy đủ", "alt": "cơm nắm", "mood": "đủ chắc đến tối", "reason": "giữ năng lượng bám đất và bền"}
  },
  "suit": {"wands": "món cay, nướng hoặc xào", "cups": "canh nóng hoặc mì", "swords": "món nhẹ như salad hay brunch", "pentacles": "cơm hoặc bát đầy đặn", "major": "một món bạn ít khi gọi"},
  "lens": {"up": "{dish} nhé? {mood}.", "rev": "Hôm nay {dish} hơi nặng — chọn {alt} nhẹ hơn."},
  "syn": "Bữa hôm nay là {dish}. {reason}. Thêm {mood}.",
  "act": "Chọn {dish} và uống đồ ấm."
 },
 "pt-BR": {
  "elem": {
   "불": {"dish": "tteokbokki apimentado, porco salteado ou carne na brasa", "alt": "arroz frito com kimchi", "mood": "algo que aquece por dentro", "reason": "hoje sua energia corre rápido e um pouco de pimenta ajuda"},
   "물": {"dish": "macarrão kalguksu, sopa de tofu ou udon de frutos do mar", "alt": "sopa de ovo", "mood": "um caldo que solta a voz e o humor", "reason": "em dia de muita fala, o caldo poupa a garganta"},
   "공기": {"dish": "sanduíche, massa com salada ou bowl de iogurte", "alt": "torrada e café", "mood": "um prato leve que limpa a cabeça", "reason": "cabeça limpa decide mais rápido"},
   "흙": {"dish": "bibimbap, arroz com porco ou menu completo", "alt": "bolinhos de arroz", "mood": "algo que segura até a noite", "reason": "mantém a energia no chão e estável"}
  },
  "suit": {"wands": "algo apimentado, grelhado ou salteado", "cups": "sopa quente ou macarrão", "swords": "algo leve como salada ou brunch", "pentacles": "arroz ou um bowl reforçado", "major": "um prato que você quase nunca pede"},
  "lens": {"up": "{dish}? {mood}.", "rev": "Hoje {dish} pode pesar — vá de {alt}."},
  "syn": "O prato de hoje: {dish}. {reason}. Junte {mood}.",
  "act": "Escolha {dish} e beba algo quente."
 },
 "ar": {
  "elem": {
   "불": {"dish": "توكبوكي حار، لحم مقلي أو مشويات على الفحم", "alt": "أرز مقلي بالكيمتشي", "mood": "طعم يدفئك من الداخل", "reason": "طاقتك سريعة اليوم وقليل من الحر يساعدك"},
   "물": {"dish": "نودلز كالكوكسو، شوربة توفو أو أودون بحري", "alt": "شوربة بيض", "mood": "مرق يرخي الصوت والمزاج", "reason": "في يوم كثير الكلام، المرق يريح الحلق"},
   "공기": {"dish": "ساندويتش، معكرونة بالسلطة أو وعاء زبادي", "alt": "توست وقهوة", "mood": "طبق خفيف يصفّي الرأس", "reason": "الرأس الصافي يختار أسرع"},
   "흙": {"dish": "بيبيمباب، أرز باللحم أو وجبة كاملة", "alt": "كرات أرز", "mood": "شبع يبقى حتى المساء", "reason": "يثبّت طاقتك في الأرض"}
  },
  "suit": {"wands": "حار أو مشوي أو مقلي", "cups": "شوربة دافئة أو نودلز", "swords": "خفيف كالسلطة أو الفطور المتأخر", "pentacles": "أرز أو وعاء مشبع", "major": "طبق لا تطلبه عادة"},
  "lens": {"up": "{dish}؟ {mood}.", "rev": "اليوم قد يكون {dish} ثقيلًا — اختر {alt} الأخف."},
  "syn": "طبق اليوم: {dish}. {reason}. أضف {mood}.",
  "act": "اختر {dish} واشرب شيئًا دافئًا."
 },
}


def main():
    with open(PATH, encoding="utf-8") as f:
        data = json.load(f)
    langs = data["langs"]
    for lang, pack in langs.items():
        # 1) 3장 자리 이름 — 모든 주제
        pos = pack.setdefault("positions", {})
        for theme in THEMES:
            if theme == "food":
                pos[theme] = FOOD_POS[lang]
            elif theme not in pos or not pos[theme]:
                pos[theme] = POS[lang][theme]
        # 2) 주제별 오늘 할 일
        pack["themeAct"] = THEME_ACT[lang]
        # 3) food 구체 메뉴
        pack["food"] = FOOD[lang]
        # 4) food 초점 문장은 food.syn 이 대신하므로 단순 문장 유지(폴백용)
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("patched", PATH)


if __name__ == "__main__":
    main()
