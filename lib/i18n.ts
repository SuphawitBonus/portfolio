// UI text for both languages, and the Thai version of the content in lib/content.ts.
// Numbers, names, links and tech terms stay exactly as in content.ts: only wording is translated.

import { moreWork, profile, projects, skills, type Link, type Project } from "@/lib/content";

export type Lang = "en" | "th";

export const ui = {
  en: {
    home: "/",
    other: { lang: "th" as Lang, href: "/th", label: "ไทย", aria: "อ่านเป็นภาษาไทย" },
    skip: "Skip to work",
    sections: "Sections",
    nav: { work: "Work", skills: "Skills", contact: "Contact" },
    school: profile.school,
    intro:
      "I build web apps that know what they don't know: from raw government data or a legal text to a tested, live product that says clearly where its answers stop.",
    openTo: "Open to internships",
    looking: ["Looking for a ", "frontend", ", ", "full-stack", " or ", "data", " internship."],
    based: `Based in ${profile.location}.`,
    emailMe: "Email me",
    stats: {
      apps: "Live web apps",
      recognition: "Recognition",
      nsc: "NSC 2026 regional round",
      nstda: "NSTDA development grant",
      award: "Award",
      kgi: "KGI ALGO Trading 2026, solo",
      leadership: "Leadership",
      managedBefore: "",
      managedAfter: " managed",
      treasurer: "Treasurer, ICT Student Union",
    },
    titles: { work: ["Selected", "work"], more: ["Also", "building"], skills: ["Tools", "I use"] },
    built: "What I built",
    limits: "Limits",
    projectsNav: "Projects",
    contact: "Contact",
    contactTitle: "Let's talk about an internship.",
    footer: "No analytics, no cookies. Built with Next.js 16 and Tailwind CSS ·",
    source: "source",
    metric: {
      ask: 'How was "{label}" measured?',
      askShort: "How was this measured?",
      how: "How it was measured",
      noLink: "Not publicly linkable",
      back: "Back",
    },
    media: { play: "Play clip", pause: "Pause clip", hint: "Play the clip" },
    room: { open: "How it was built", close: "Close details" },
    tank: {
      title: "Four bettas, four projects",
      hint: "Tap a betta to choose its project. Tap the water to feed them, or sweep through it to stir it.",
      alt: "Pixel-art betta tank on a blue-and-white base, with a sunken Thai chedi, water plants and four bettas, beside a small server rack and a screen.",
      read: "Read this project",
      play: "Play",
      pause: "Pause",
      replay: "Replay opening",
    },
    lives: {
      title: "One dot, one life",
      from: "From the project",
      see: "See “One dot, one life”",
      alt: "12,146 dots, one for each road death, which regroup by year, by vehicle and by area of Bangkok. The figures are in the text beside it.",
      switcher: "Four ways to see the data",
      play: "Play",
      pause: "Pause",
      scenes: [
        { id: "lives-all", tab: "Everyone", value: "12,146", label: "road deaths in Bangkok, 2011 to March 2026", text: "Each dot is one person in the Department of Disease Control's open data." },
        { id: "lives-years", tab: "By year", value: "822", label: "deaths a year on average, 2011–2024", text: "The count drifts down by about six a year, but p = 0.155, so that could be chance. 2025 and 2026 are still incomplete." },
        { id: "lives-vehicles", tab: "By vehicle", value: "92.5%", label: "were on motorcycles, where the vehicle is known", text: "That is 5,383 of 5,818. For the other 6,328 nobody recorded the vehicle, so they are shown too." },
        { id: "lives-map", tab: "On the map", value: "7,356", label: "deaths placed on the map", text: "Below it are the 4,790 that are not: 4,617 have no usable coordinates, and 173 happened where so few people died that a dot could point at one of them." },
      ],
      note: "Dots are dealt out again from totals for each picture, so no dot follows one person. On the map every dot is moved on purpose, most by less than 1 km, and no area shown has fewer than three deaths.",
      links: [
        { label: "Live map", href: "https://bangkok-road-deaths-chat.vercel.app" },
        { label: "Notebook", href: "https://github.com/SuphawitBonus/NeXT-Traffic/blob/main/analysis/bangkok-road-deaths.ipynb" },
      ],
      credit: "River © OpenStreetMap contributors",
      words: {
        years: Array.from({ length: 16 }, (_, i) => String(2011 + i)),
        kinds: ["Motorcycle", "Car", "On foot", "Other", "Not recorded"],
        incomplete: "incomplete",
        apart: "Not on the map",
        places: ["Don Mueang", "Nong Chok", "Old town", "Lat Krabang", "Bang Khun Thian"],
      },
    },
    skipIntro: "Skip",
    theme: { toDark: "Switch to dark mode", toLight: "Switch to light mode", neutral: "Switch colour theme" },
  },
  th: {
    home: "/th",
    other: { lang: "en" as Lang, href: "/", label: "EN", aria: "Read in English" },
    skip: "ข้ามไปที่ผลงาน",
    sections: "ส่วนต่าง ๆ ของหน้า",
    nav: { work: "ผลงาน", skills: "ทักษะ", contact: "ติดต่อ" },
    school: "วท.บ. ICT · มหาวิทยาลัยมหิดล · 2025–2029",
    intro:
      "ผมสร้างเว็บแอปที่รู้ว่าตัวเองไม่รู้อะไร ตั้งแต่ข้อมูลดิบของภาครัฐหรือตัวบทกฎหมาย ไปจนถึงผลงานที่ใช้งานได้จริง ผ่านการทดสอบ และบอกชัดว่าคำตอบของมันไปได้ถึงแค่ไหน",
    openTo: "กำลังหาที่ฝึกงาน",
    looking: ["สนใจฝึกงานสาย ", "frontend", ", ", "full-stack", " หรือ ", "data", ""],
    based: "อยู่ที่นครปฐม",
    emailMe: "ส่งอีเมลหาผม",
    stats: {
      apps: "เว็บแอปที่ใช้งานได้จริง",
      recognition: "ผลการแข่งขัน",
      nsc: "เข้ารอบภูมิภาค NSC 2026",
      nstda: "ได้ทุนพัฒนาจาก สวทช.",
      award: "รางวัล",
      kgi: "KGI ALGO Trading 2026 (แข่งเดี่ยว)",
      leadership: "ความเป็นผู้นำ",
      managedBefore: "ดูแลงบ ",
      managedAfter: "",
      treasurer: "เหรัญญิก สโมสรนักศึกษาคณะ ICT",
    },
    titles: { work: ["ผลงาน", "ที่คัดมา"], more: ["งาน", "อื่น ๆ"], skills: ["เครื่องมือ", "ที่ใช้"] },
    built: "สิ่งที่ผมทำ",
    limits: "ข้อจำกัด",
    projectsNav: "โปรเจกต์",
    contact: "ติดต่อ",
    contactTitle: "คุยเรื่องฝึกงานกันได้เลยครับ",
    footer: "ไม่มีตัวเก็บสถิติ ไม่มีคุกกี้ · สร้างด้วย Next.js 16 และ Tailwind CSS ·",
    source: "ซอร์สโค้ด",
    metric: {
      ask: 'ตัวเลข "{label}" วัดอย่างไร',
      askShort: "ตัวเลขนี้วัดอย่างไร",
      how: "วิธีวัด",
      noLink: "ไม่มีลิงก์สาธารณะ",
      back: "กลับ",
    },
    media: { play: "เล่นคลิป", pause: "หยุดคลิป", hint: "กดเพื่อเล่นคลิป" },
    room: { open: "ดูรายละเอียด", close: "ปิดรายละเอียด" },
    tank: {
      title: "ปลากัด 4 ตัว ผลงาน 4 ชิ้น",
      hint: "กดที่ปลาเพื่อเลือกผลงาน กดที่น้ำเพื่อให้อาหารปลา หรือปัดผ่านน้ำเพื่อกวนน้ำ",
      alt: "ตู้ปลากัดแบบพิกเซลบนฐานลายน้ำเงินขาว มีเจดีย์จมน้ำ พรรณไม้น้ำ และปลากัดสี่ตัว ข้างตู้มีชั้นเซิร์ฟเวอร์เล็กกับจอภาพ",
      read: "อ่านผลงานนี้",
      play: "เล่น",
      pause: "หยุด",
      replay: "ดูฉากเปิดอีกครั้ง",
    },
    lives: {
      title: "หนึ่งจุด คือหนึ่งชีวิต",
      from: "จากงาน",
      see: "ดู “หนึ่งจุด คือหนึ่งชีวิต”",
      alt: "จุด 12,146 จุด หนึ่งจุดแทนผู้เสียชีวิตบนถนนหนึ่งคน จัดกลุ่มใหม่ตามปี ตามพาหนะ และตามพื้นที่ในกรุงเทพฯ ตัวเลขอยู่ในข้อความข้างภาพ",
      switcher: "มองข้อมูลชุดนี้ได้ 4 แบบ",
      play: "เล่น",
      pause: "หยุด",
      scenes: [
        { id: "lives-all", tab: "ทั้งหมด", value: "12,146", label: "คนเสียชีวิตบนถนนในกรุงเทพฯ ปี 2554 ถึงมีนาคม 2569", text: "จุดแต่ละจุดคือคนหนึ่งคนในข้อมูลเปิดของกรมควบคุมโรค" },
        { id: "lives-years", tab: "รายปี", value: "822", label: "คนต่อปีโดยเฉลี่ย ปี 2554–2567", text: "แนวโน้มลดลงราวปีละ 6 คน แต่ p = 0.155 จึงอาจเป็นแค่ความบังเอิญ ส่วนปี 2568 และ 2569 ข้อมูลยังไม่ครบ" },
        { id: "lives-vehicles", tab: "ตามพาหนะ", value: "92.5%", label: "ใช้มอเตอร์ไซค์ นับเฉพาะรายที่รู้พาหนะ", text: "คือ 5,383 จาก 5,818 คน อีก 6,328 คนไม่มีใครบันทึกพาหนะไว้ จึงแสดงให้เห็นด้วย" },
        { id: "lives-map", tab: "บนแผนที่", value: "7,356", label: "คนที่วางบนแผนที่ได้", text: "แถบด้านล่างคืออีก 4,790 คนที่ไม่ได้วาง: 4,617 คนไม่มีพิกัดที่ใช้ได้ และ 173 คนอยู่ในจุดที่มีผู้เสียชีวิตน้อยมาก จนจุดเดียวอาจชี้ตัวบุคคลได้" },
      ],
      note: "ทุกภาพแจกจุดใหม่จากยอดรวม จุดหนึ่งจึงไม่ได้ตามคนคนเดิม บนแผนที่ ทุกจุดถูกตั้งใจขยับออกจากที่เกิดเหตุจริง ส่วนใหญ่ไม่เกิน 1 กม. และไม่แสดงพื้นที่ที่มีผู้เสียชีวิตน้อยกว่า 3 คน",
      links: [
        { label: "แผนที่จริง", href: "https://bangkok-road-deaths-chat.vercel.app" },
        { label: "โน้ตบุ๊กวิเคราะห์", href: "https://github.com/SuphawitBonus/NeXT-Traffic/blob/main/analysis/bangkok-road-deaths.ipynb" },
      ],
      credit: "แม่น้ำ © OpenStreetMap contributors",
      words: {
        years: Array.from({ length: 16 }, (_, i) => String(2554 + i)),
        kinds: ["มอเตอร์ไซค์", "รถยนต์", "คนเดินเท้า", "อื่น ๆ", "ไม่ได้บันทึก"],
        incomplete: "ยังไม่ครบ",
        apart: "ไม่ได้วางบนแผนที่",
        places: ["ดอนเมือง", "หนองจอก", "เมืองเก่า", "ลาดกระบัง", "บางขุนเทียน"],
      },
    },
    skipIntro: "ข้าม",
    theme: { toDark: "เปลี่ยนเป็นโหมดมืด", toLight: "เปลี่ยนเป็นโหมดสว่าง", neutral: "สลับธีมสี" },
  },
};

export type UI = (typeof ui)["en"];

/* ---------- Thai content ---------- */

const LINK_TH: Record<string, string> = { "Live app": "เปิดแอป", "Live map": "เปิดแผนที่", Code: "โค้ด", Notebook: "Notebook" };
const linksTh = (links: Link[]) => links.map((l) => ({ ...l, label: LINK_TH[l.label] ?? l.label }));

type ProjectTh = Pick<Project, "tagline" | "role" | "problem" | "built" | "limits"> & {
  alt: string;
  /** Same order as the English proof list; `value` only where the English value is a word. */
  proof: { value?: string; label: string; how: string }[];
};

const projectsTh: Record<string, ProjectTh> = {
  "check-before-sign": {
    tagline: "ตัวช่วยเช็กสัญญาเช่าแบบไทยที่อ้างอิงตัวบทกฎหมาย และไม่ยอมเดา",
    role: "โปรเจกต์ส่วนตัว",
    alt: "หน้าแรกของ Check Before Sign: หัวข้อถามว่าสัญญาเช่าข้อไหนผิดกฎหมาย พร้อมปุ่มเริ่ม",
    problem:
      "ประกาศคุ้มครองผู้บริโภคปี 2568 ห้ามสัญญาเช่ามีข้อตกลงบางแบบ เช่น ยึดเงินประกันทั้งที่ผู้เช่าไม่ได้ทำผิด แต่ผู้เช่ายังไม่มีวิธีเช็กสัญญาของตัวเองได้อย่างรวดเร็ว",
    built: [
      "Rule engine ด้วย TypeScript แบบมี type: คำถาม 21 ข้อให้ผลตัดสินกับข้อตกลง 18 ข้อ (ผิด, ไม่ผิด หรือบอกไม่ได้) ทุกข้ออ้างอิงข้อในราชกิจจานุเบกษา",
      "“บอกไม่ได้” เป็นคำตอบที่ออกแบบไว้ตั้งแต่ต้น สัญญาที่อยู่นอกขอบเขตของกฎหมายหรือทำก่อนวันบังคับใช้จะจบแบบสอบถามก่อน แทนที่จะได้ผลตัดสินที่ผิด",
      "ทุกอย่างทำงานในเบราว์เซอร์ แชร์ผลผ่าน URL hash ไม่มีตัวเก็บสถิติ และไม่เรียกบริการภายนอก",
    ],
    proof: [
      { label: "ข้อตกลงที่แปลงเป็นกฎ", how: "หนึ่งกฎต่อหนึ่งข้อของประกาศปี 2568 อยู่ใน rental pack และตรวจกับ Zod schema" },
      { label: "unit tests", how: "Vitest 3 ไฟล์: ตัว engine, กฎสัญญาเช่า และเคสคำตอบตัวอย่าง ผ่านครบทั้ง 135 ข้อ" },
      { label: "การตรวจ UI อัตโนมัติ", how: "สคริปต์ Puppeteer รันบน production build ที่ 375 px และ 1366 px ตรวจ contrast, การล้นจอ, ขนาดตัวอักษร, request ที่ออกไปภายนอก และหน้า 404 ผ่าน 209 ไม่ผ่าน 0" },
      { label: "หน้าแรกบนมือถือสั้นลง", how: "วัดความสูงหน้าที่ 375 px ด้วยสคริปต์เดียวกันก่อนและหลังแก้: จาก 5,954 px เหลือ 2,403 px" },
    ],
    limits: "เช็กจากคำตอบของผู้ใช้ ไม่ได้อ่านไฟล์สัญญาเอง ครอบคลุมสัญญาเช่าที่อยู่อาศัยที่ให้เช่าตั้งแต่ 3 ห้องขึ้นไป และทำสัญญาตั้งแต่ 5 ก.ย. 2568",
  },
  totan: {
    tagline: "ระบบประเมินอายุกระดูกด้วย AI สำหรับเด็กไทย ส่งเข้า NSC 2026 และได้ทุนจาก สวทช.",
    role: "Frontend developer · ทีม 3 คน",
    alt: "หน้าแรกของ Toh-Tan มีภาพเอกซเรย์มือเรืองแสงและหัวข้อภาษาไทยเรื่องติดตามการเจริญเติบโตด้วย AI",
    problem: "การอ่านอายุกระดูกจากภาพเอกซเรย์มือต้องทำด้วยมือและพึ่งเวลาของผู้เชี่ยวชาญ จากนั้นยังต้องอธิบายผลให้ผู้ปกครองเข้าใจอีก",
    built: [
      "เว็บแอป Next.js สำหรับแพทย์ ผู้ปกครอง และแอดมิน: ระเบียนผู้ป่วย อัปโหลดเอกซเรย์ มุมมอง Grad-CAM กราฟการเจริญเติบโต และรายงาน PDF",
      "การคำนวณทางคลินิกด้วย TypeScript: เปอร์เซ็นไทล์การเจริญเติบโตของ WHO จากตาราง LMS การจัดกลุ่มอายุกระดูก และส่วนสูงตอนโตที่คาดการณ์เทียบกับส่วนสูงเป้าหมาย",
      "เชื่อม UI กับโมเดล ConvNeXt ของทีมผ่าน Hugging Face Space และ API gateway รวมทั้งเตรียมชุดข้อมูลสำหรับเทรน",
    ],
    proof: [
      { value: "4.61 เดือน", label: "MAE ของโมเดลบน RSNA", how: "จากรายงานฉบับสมบูรณ์ของโปรเจกต์: MAE 4.61 เดือน (RMSE 5.85) บนภาพ RSNA ทั้งหมด 14,236 ภาพ และ 6.21 เดือนบนภาพ DHA 1,203 ภาพ เว็บจริงแสดง 4.36 ซึ่งเป็น MAE บนชุดทดสอบที่แยกไว้" },
      { label: "คะแนนความใช้งานง่าย (SUS) จากผู้ใช้ 50 คน", how: "จากรายงานฉบับสมบูรณ์: System Usability Scale (0–100) ค่าเฉลี่ย 77.8 (SD 15.1) จากผู้ใช้ 50 คน ผู้ปกครอง 79.4 (n = 43) บุคลากรทางการแพทย์ 68.6 (n = 7) ค่าเฉลี่ยทั่วไปของอุตสาหกรรมอยู่ราว 68" },
      { value: "สวทช.", label: "ทุนพัฒนา", how: "โปรเจกต์ได้รับการสนับสนุนจากสำนักงานพัฒนาวิทยาศาสตร์และเทคโนโลยีแห่งชาติ (สวทช.) ภายใต้ NSC 2026 ตามที่ระบุไว้ในประกาศสิทธิ์ของแอป" },
      { value: "รอบภูมิภาค", label: "NSC 2026", how: "Toh-Tan ผ่านเข้ารอบภูมิภาคของการแข่งขันพัฒนาโปรแกรมคอมพิวเตอร์แห่งประเทศไทย (NSC) 2026" },
    ],
    limits: "สร้างมาเพื่อช่วยแพทย์ ไม่ได้มาแทนการอ่านผลของแพทย์",
  },
  "road-deaths": {
    tagline: "ข้อมูลเปิด 14 ปี ทำความสะอาด ทดสอบ แสดงเป็นแผนที่ 3 มิติ และถามด้วยภาษาธรรมดาได้",
    role: "โปรเจกต์ส่วนตัว",
    alt: "แผนที่หกเหลี่ยม 3 มิติแสดงผู้เสียชีวิตจากอุบัติเหตุทางถนนทั่วกรุงเทพฯ พร้อมกราฟแท่งรายปีและตัวกรองในแถบข้าง",
    problem:
      "ข้อมูลผู้เสียชีวิตจากอุบัติเหตุทางถนนของภาครัฐไม่เรียบร้อย พิกัดสลับกัน และครึ่งหนึ่งของแถวไม่มีประเภทยานพาหนะ กราฟที่สร้างจากข้อมูลนี้จึงชี้นำผิดได้โดยไม่มีใครสังเกต",
    built: [
      "ทำความสะอาดและวิเคราะห์ข้อมูล 12,146 แถวด้วย pandas และ SciPy แก้พิกัดที่สลับกัน 479 จุด และบอกตัวหารทุกครั้งที่ข้อมูลขาด",
      "แผนที่ 3 มิติด้วย deck.gl และ H3 ฐานข้อมูลจริงเก็บเฉพาะจำนวนรายเดือนต่อช่องหกเหลี่ยม เข้าถึงผ่าน role ที่ทำได้แค่ SELECT และซ่อนช่องที่มีผู้เสียชีวิตต่ำกว่า 3 ราย",
      "Backend แปลงคำถามเป็น SQL ด้วย Claude tool use ผ่านตัวกรอง SQL ตรวจด้วยชุดคำถามไทย/อังกฤษ 50 ข้อ และเทียบผลกับโค้ด Python ที่เขียนแยกต่างหาก",
    ],
    proof: [
      { label: "แถวที่ทำความสะอาดแล้ว", how: "จำนวนแถวในข้อมูลเปิดของกรมควบคุมโรคสำหรับกรุงเทพฯ ปี 2011–2026 หลังทำความสะอาด แก้พิกัดที่สลับกัน 479 จุด" },
      { label: "ของผู้เสียชีวิตที่ทราบประเภทยานพาหนะคือรถจักรยานยนต์", how: "5,383 จาก 5,818 รายที่บันทึกประเภทยานพาหนะ (ราวครึ่งหนึ่งของแถวไม่ได้บันทึก) ช่วงความเชื่อมั่น 95%: 91.8–93.2% คำนวณไว้ใน notebook" },
      { label: "แนวโน้ม 14 ปี ไม่มีนัยสำคัญ", how: "Linear regression ของจำนวนผู้เสียชีวิตรายปี: −5.9 รายต่อปี p = 0.155, R² = 0.161 ค่า p สูงกว่า 0.05 การลดลงจึงอาจเป็นความบังเอิญ และ notebook ก็เขียนไว้ตามนั้น" },
      { label: "คำถามทดสอบ", how: "คำถามภาษาไทยและอังกฤษ 50 ข้อพร้อมคำตอบที่คาดไว้ มีโค้ด Python ที่เขียนแยกต่างหากคอยตรวจผลของ SQL" },
    ],
    limits: "ผู้เสียชีวิตปี 2011–2024 มีพิกัดแค่ 64% แผนที่แสดงเฉพาะส่วนนี้ และบอกไว้บนหน้าจอ",
  },
  nexttraffic: {
    tagline: "สภาพจราจรกรุงเทพฯ แบบสด พร้อมนับรถในเบราว์เซอร์",
    role: "โปรเจกต์ส่วนตัว",
    alt: "แดชบอร์ดสีเข้มของ NextTraffic: หัวข้อเรื่องข้อมูลจราจรและน้ำท่วมกรุงเทพฯ พร้อมการ์ดคำถามสำหรับผู้ใช้แต่ละกลุ่ม",
    problem: "ข้อมูลจราจรและน้ำท่วมของกรุงเทพฯ กระจายอยู่หลายหน่วยงาน และยากจะรู้ว่าชุดข้อมูลไหนตอบคำถามของเราได้จริง",
    built: [
      "กล้อง CCTV สด (HLS) บนแผนที่ Leaflet นับรถด้วย TensorFlow.js COCO-SSD บน WebGL วิดีโอจึงไม่ออกจากเครื่องเลย",
      "Serverless API บน Vercel ที่สตรีมคำตอบจาก Claude จำกัดจำนวนครั้งต่อ IP และสลับไปใช้ข้อมูลที่แคชไว้เมื่อจำเป็น",
      "แคตตาล็อกที่เริ่มจากคำถาม: เลือกเรื่องที่ต้องตัดสินใจ แล้วดูว่าชุดข้อมูลไหนตอบได้ และบอกอะไรไม่ได้บ้าง",
    ],
    proof: [
      { label: "เฟรมวิดีโอที่ส่งไปเซิร์ฟเวอร์", how: "COCO-SSD รันในเบราว์เซอร์ด้วย TensorFlow.js บน WebGL และอ่าน video element ในเครื่อง ไม่มีโค้ดอัปโหลดเลย" },
      { label: "ชุดข้อมูลจริง", how: "ชุดข้อมูลในแคตตาล็อกที่ไม่ได้ระบุว่าเป็นข้อมูลจำลอง: ทั้งหมด 8 ชุด เป็นข้อมูลจำลอง 1 ชุดและติดป้ายไว้ชัดเจน" },
      { value: "ต่อ IP", label: "จำกัดจำนวนการเรียกใช้", how: "endpoint AI แบบ serverless จำกัดจำนวน request ต่อ IP ก่อนเรียกโมเดล ผู้เข้าชมคนเดียวจึงทำให้ค่าใช้จ่ายพุ่งไม่ได้" },
    ],
    limits: "ข้อมูลจำลองติดป้ายไว้บนหน้าจอทุกจุดที่ยังไม่มีข้อมูลจริง",
  },
};

const moreWorkTh = [
  {
    title: "บอทเทรดอัตโนมัติ",
    note: "ใช้บัญชีทดลองและบัญชีเดโมเท่านั้น",
    text: "บอท Python แบบมี type 2 ตัว (Pydantic, mypy, pytest) สำหรับ Binance futures และ MetaTrader 5 มีตัวคุมความเสี่ยงและ kill switch พบว่า win rate 100% ใน backtest มาจากการถัวขาลง โดย drawdown ของ ETH สูงถึง 176% ของเงินทุน",
  },
  {
    title: "KGI ALGO Trading Competition 2026 · Best Risk Control Award",
    note: "แข่งเดี่ยว · 20 วันทำการ, 2–27 พ.ย. 2026",
    text: "ได้รับรางวัล Best Risk Control Award ซึ่งมีรางวัลเดียวในการแข่งขัน จัดอันดับจาก Calmar ratio, excess return และ drawdown ที่ต่ำที่สุด เป็นกลยุทธ์อัตโนมัติสำหรับหุ้นใน SET บนพอร์ตจำลอง ฿10 ล้าน สร้างจาก backtest ด้วย Python และสคริปต์ตรวจก่อนส่ง จบที่ −3.68% ขณะที่ SET50 ลดลง 4.21% คิดเป็น excess return +0.53 pp มี max drawdown 5.42% เทียบกับ 5.83% ของดัชนี และผ่านเกณฑ์คุณสมบัติครบทั้ง 4 ข้อ",
  },
  {
    title: "เหรัญญิก สโมสรนักศึกษาคณะ ICT",
    note: "มหาวิทยาลัยมหิดล · 2026–2027",
    text: "ดูแลงบ ฿484,600 ของงาน Mahidol Open House 2026 (ผู้จัดงาน 335 คน) และ Welcome Freshy 2026 พร้อมแดชบอร์ด Excel เทียบงบที่จัดสรรกับที่ใช้จริง",
  },
];

const SKILL_GROUP_TH: Record<string, string> = { Quality: "คุณภาพและการทดสอบ" };

/** Everything the page shows, in one language. */
export function getContent(lang: Lang) {
  if (lang === "en") return { profile, projects, moreWork, skills };
  return {
    profile: { ...profile, cv: profile.cv.map((c) => ({ ...c, label: `${c.label} (EN)` })) },
    projects: projects.map((p): Project => {
      const t = projectsTh[p.id];
      if (!t) return p;
      return {
        ...p,
        tagline: t.tagline,
        role: t.role,
        problem: t.problem,
        built: t.built,
        limits: t.limits,
        image: { ...p.image, alt: t.alt },
        proof: p.proof.map((m, i) => {
          const x = t.proof[i];
          return x ? { ...m, value: x.value ?? m.value, label: x.label, how: x.how } : m;
        }),
        links: linksTh(p.links),
      };
    }),
    moreWork: moreWork.map((w, i) => ({ ...w, ...moreWorkTh[i] })),
    skills: skills.map((s) => ({ ...s, group: SKILL_GROUP_TH[s.group] ?? s.group })),
  };
}
