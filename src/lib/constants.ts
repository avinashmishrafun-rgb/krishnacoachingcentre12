import type {
  AchievementRecord,
  AnnouncementRecord,
  CourseClassRecord,
  StudyMaterialRecord,
  TeacherRecord,
  TestimonialRecord,
} from '../types';

export const INSTITUTE = {
  name: 'Krishna Coaching Center',
  shortName: 'KCC Kadipur',
  tagline: 'Structured Guidance for Classes 6–12, Board Toppers & Foundation Success',
  addressLine1: 'Sikshak Colony, Sarkari Tube Well Gali, Chanda Road',
  addressLine2: 'Near Petrol Pump, Kadipur, Sultanpur, Uttar Pradesh',
  fullAddress:
    'Sikshak Colony, Sarkari Tube Well Gali, Chanda Road, Near Petrol Pump, Kadipur, Sultanpur, Uttar Pradesh',
  phones: ['8887721981', '7704916280'],
  director: 'Sangeeta Mishra',
  directorQualification: 'M.A., B.Ed.',
  medium: 'English Medium with Hindi Support',
  session: '2026–27',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=Chanda+Road,+Kadipur,+Sultanpur,+Uttar+Pradesh&t=&z=15&ie=UTF8&iwloc=&output=embed',
  mapDirectUrl:
    'https://www.google.com/maps/search/?api=1&query=Sikshak+Colony,+Chanda+Road,+Near+Petrol+Pump,+Kadipur,+Sultanpur,+Uttar+Pradesh',
};

export const IMAGES = {
  heroClassroom: '/src/assets/images/hero_classroom_1798138921936.jpg',
  directorSangeeta: '/assets/aistudio/file_00000000e5e89211a44deb6a73a0fe77_5e4ef25e.png',
  topperAditya: '/assets/aistudio/IMG_20261225_114924_c9e96327.jpg',
  scienceMathLab: '/src/assets/images/science_math_lab_1798138922489.jpg',
  foundationGroup: '/src/assets/images/foundation_study_group_1798138919033.jpg',
  campusLibrary: '/src/assets/images/campus_library_1798138918277.jpg',
};

export const CLASS_OPTIONS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Navodaya Prep',
  'Sainik School Prep',
];

export const BOARD_OPTIONS = ['CBSE', 'ICSE', 'UP Board', 'Foundation', 'Entrance'] as const;

export const SUBJECT_OPTIONS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Hindi',
  'Social Science',
  'Reasoning & Mental Ability',
];

export const FEATURED_ACHIEVEMENT: AchievementRecord = {
  id: 'aditya-bhushan-pandey-2025-26',
  studentName: 'Aditya Bhushan Pandey',
  score: '96.83%',
  title: 'Sultanpur District Topper',
  rankText: 'Uttar Pradesh State Rank 6',
  board: 'UP Board',
  className: 'High School (Class 10)',
  session: '2025–26',
  description:
    'Secured 96.83% aggregate marks through consistent daily practice, weekly mock examinations, and personal mentorship at Krishna Coaching Center, Kadipur.',
  featured: true,
  isSample: false,
};

// Public fallback content shown before admin seeds/populates Firestore collections.
// Clearly marked with isSample: true where demonstrative.
export const INITIAL_CLASSES: CourseClassRecord[] = [
  {
    id: 'cls-6-8',
    name: 'Classes 6 to 8 Foundation',
    category: 'School Board',
    board: 'CBSE / ICSE / UP Board',
    subjects: ['Mathematics', 'Science', 'English', 'Social Science'],
    medium: 'English with Hindi Support',
    monthlyFee: 800,
    schedule: 'Mon–Sat · 3:30 PM – 5:00 PM',
    description:
      'Concept-first schooling support building rock-solid fundamentals in arithmetic, algebra, grammar, and experimental science.',
    isSample: true,
  },
  {
    id: 'cls-9-10',
    name: 'Classes 9 & 10 Board Excellence',
    category: 'School Board',
    board: 'CBSE / ICSE / UP Board',
    subjects: ['Mathematics', 'Science', 'English', 'Social Science'],
    medium: 'English with Hindi Support',
    monthlyFee: 1100,
    schedule: 'Mon–Sat · 4:00 PM – 6:00 PM',
    description:
      'Comprehensive NCERT & board syllabus mastery with chapter-wise tests, previous-year paper drills, and individual doubt sessions.',
    isSample: true,
  },
  {
    id: 'cls-11-12-sci',
    name: 'Classes 11 & 12 Science Stream',
    category: 'School Board',
    board: 'CBSE / ICSE / UP Board',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology'],
    medium: 'English with Hindi Support',
    monthlyFee: 1600,
    schedule: 'Mon–Sat · 5:00 PM – 7:30 PM',
    description:
      'Rigorous board preparation paired with numerical problem solving, practical record guidance, and regular mock evaluations.',
    isSample: true,
  },
  {
    id: 'cls-iit-neet',
    name: 'IIT & NEET Foundation',
    category: 'Foundation',
    board: 'CBSE / ICSE / UP Board',
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology'],
    medium: 'English with Hindi Support',
    monthlyFee: 1400,
    schedule: 'Tue, Thu, Sat · 6:00 PM – 7:30 PM',
    description:
      'Early competitive aptitude track for Classes 8–10 covering analytical thinking, Olympiad problems, and objective MCQ speed.',
    isSample: true,
  },
  {
    id: 'cls-navodaya',
    name: 'Navodaya Entrance Preparation',
    category: 'Entrance Prep',
    board: 'JNVST Pattern',
    subjects: ['Mathematics', 'Reasoning & Mental Ability', 'Hindi', 'English'],
    medium: 'Bilingual (Hindi & English)',
    monthlyFee: 700,
    schedule: 'Mon–Sat · 2:30 PM – 4:00 PM',
    description:
      'Focused OMR mock test practice, mental ability shortcuts, and arithmetic mastery for Jawahar Navodaya Vidyalaya selection.',
    isSample: true,
  },
  {
    id: 'cls-sainik',
    name: 'Sainik School Preparation',
    category: 'Entrance Prep',
    board: 'AISSEE Pattern',
    subjects: ['Mathematics', 'Reasoning & Mental Ability', 'English', 'General Knowledge'],
    medium: 'Bilingual (Hindi & English)',
    monthlyFee: 750,
    schedule: 'Mon–Sat · 2:30 PM – 4:00 PM',
    description:
      'Structured entrance coaching featuring speed mathematics, intelligence test sets, and weekly full-length OMR assessments.',
    isSample: true,
  },
];

export const INITIAL_TEACHERS: TeacherRecord[] = [
  {
    id: 't-director',
    name: 'Sangeeta Mishra',
    qualification: 'M.A., B.Ed.',
    subject: 'Director & Academic Mentor',
    experience: '15+ Years',
    classes: 'Academic Leadership & Guidance',
    bio: 'Leads curriculum planning, student discipline, parent communication, and personalized academic progress reviews at Krishna Coaching Center, Kadipur.',
    isDirector: true,
    order: 1,
    isSample: false,
  },
  {
    id: 't-sample-maths',
    name: 'Senior Mathematics Faculty (Sample)',
    qualification: 'M.Sc. Mathematics, B.Ed.',
    subject: 'Mathematics & IIT Foundation',
    experience: '10+ Years (Sample)',
    classes: 'Classes 9–12 & IIT Foundation',
    bio: 'Sample faculty entry for demonstration. Admin can replace this with verified teacher details from the Admin Dashboard.',
    isDirector: false,
    order: 2,
    isSample: true,
  },
  {
    id: 't-sample-science',
    name: 'Senior Science Faculty (Sample)',
    qualification: 'M.Sc. Physics / Chemistry',
    subject: 'Physics, Chemistry & Science',
    experience: '8+ Years (Sample)',
    classes: 'Classes 6–12 & NEET Foundation',
    bio: 'Sample faculty entry for demonstration. Admin can edit, add, or remove faculty profiles at any time.',
    isDirector: false,
    order: 3,
    isSample: true,
  },
  {
    id: 't-sample-entrance',
    name: 'Entrance Preparation Mentor (Sample)',
    qualification: 'B.Sc., B.Ed.',
    subject: 'Navodaya & Sainik School Prep',
    experience: '6+ Years (Sample)',
    classes: 'JNVST & AISSEE Batches',
    bio: 'Sample faculty entry for demonstration covering mental ability, reasoning drills, and bilingual arithmetic practice.',
    isDirector: false,
    order: 4,
    isSample: true,
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementRecord[] = [
  {
    id: 'ann-1',
    title: 'Admissions Open for Academic Session 2026–27',
    message:
      'Registration is now open for Classes 6–12 (CBSE, ICSE, UP Board), IIT/NEET Foundation, Navodaya, and Sainik School preparation batches. Limited seats per batch for individual attention.',
    category: 'admission',
    targetClass: 'All Classes',
    pinned: true,
    authorName: 'Sangeeta Mishra (Director)',
    isSample: false,
  },
  {
    id: 'ann-2',
    title: 'Sample Weekly Unit Test Schedule',
    message:
      'Sample announcement: Weekly Mathematics and Science objective tests take place every Saturday. Students can practice using the Online Examination tab inside the Student Portal.',
    category: 'exam',
    targetClass: 'Classes 9–12',
    pinned: false,
    authorName: 'Academic Desk (Sample)',
    isSample: true,
  },
  {
    id: 'ann-3',
    title: 'Sample Bilingual Revision Notes Uploaded',
    message:
      'Sample announcement: Updated chapter-wise revision notes in both English and Hindi medium are available inside the Study Materials section.',
    category: 'general',
    targetClass: 'Classes 6–12',
    pinned: false,
    authorName: 'Academic Desk (Sample)',
    isSample: true,
  },
];

export const INITIAL_MATERIALS: StudyMaterialRecord[] = [
  {
    id: 'mat-quad',
    title: 'Quadratic Equations — Formula & Revision Sheet',
    className: 'Class 10',
    board: 'CBSE / UP Board',
    subject: 'Mathematics',
    chapter: 'Chapter 4: Quadratic Equations',
    type: 'notes',
    medium: 'Bilingual',
    summary: 'Complete discriminant rules, quadratic formula, nature of roots, and solved board examples in English & Hindi.',
    content: `# Quadratic Equations (द्विघात समीकरण)

## Standard Form
**ax² + bx + c = 0**, where *a ≠ 0* and *a, b, c* are real numbers.

## Quadratic Formula (श्रीधराचार्य सूत्र)
x = (-b ± √(b² - 4ac)) / 2a

## Discriminant (विविक्तकर) — D = b² - 4ac
- **D > 0**: Two distinct real roots (दो भिन्न वास्तविक मूल)
- **D = 0**: Two equal real roots (दो बराबर वास्तविक मूल): x = -b / 2a
- **D < 0**: No real roots (कोई वास्तविक मूल नहीं)

## Board Exam Tip
Always write the standard form first and verify the sign of *b* and *c* before computing the discriminant.

*Sample demonstration note for Krishna Coaching Center, Kadipur.*`,
    isPublic: true,
    uploadedBy: 'Krishna Coaching Center (Sample)',
    isSample: true,
  },
  {
    id: 'mat-optics',
    title: 'Light: Reflection & Refraction Key Formulas',
    className: 'Class 10',
    board: 'CBSE / ICSE / UP Board',
    subject: 'Science',
    chapter: 'Physics — Optics',
    type: 'notes',
    medium: 'English',
    summary: 'Mirror formula, lens formula, magnification sign convention, and refractive index essentials.',
    content: `# Light: Reflection and Refraction

## Mirror Formula
**1/f = 1/v + 1/u**
- Magnification: **m = h'/h = -v/u**

## Lens Formula
**1/f = 1/v - 1/u**
- Magnification: **m = h'/h = v/u**

## Power of a Lens
**P = 1 / f (in metres)** — SI Unit: Dioptre (D).
- Convex lens: positive power (+D)
- Concave lens: negative power (-D)

## Snell's Law
**n₁ sin(i) = n₂ sin(r)**

*Sample demonstration note for Krishna Coaching Center, Kadipur.*`,
    isPublic: true,
    uploadedBy: 'Krishna Coaching Center (Sample)',
    isSample: true,
  },
  {
    id: 'mat-jnv',
    title: 'Navodaya & Sainik School Arithmetic Drill',
    className: 'Navodaya Prep',
    board: 'Entrance',
    subject: 'Mathematics',
    chapter: 'LCM, HCF & Percentages',
    type: 'worksheet',
    medium: 'Bilingual',
    summary: 'High-frequency word problems and shortcut rules for JNVST & AISSEE entrance aspirants.',
    content: `# Entrance Arithmetic Practice Drill (प्रवेश परीक्षा अभ्यास)

1. Find the HCF of 36, 60, and 84.
2. A student scores 432 marks out of 500. Find the percentage.
3. Convert 3/8 into a percentage and decimal.
4. The product of two numbers is 480 and their HCF is 8. Find their LCM.
5. **Formula Check:** LCM × HCF = First Number × Second Number.

*Sample worksheet for demonstration. Admin can upload full worksheets and PYQs inside the Admin Dashboard.*`,
    isPublic: true,
    uploadedBy: 'Krishna Coaching Center (Sample)',
    isSample: true,
  },
];

export const INITIAL_TESTIMONIALS: TestimonialRecord[] = [
  {
    id: 'test-1',
    name: 'Parent Feedback (Sample)',
    role: 'Guardian of Class 10 Student · Kadipur',
    quote:
      'Regular weekly testing and personal follow-up helped our child gain strong confidence in Mathematics and Science before board examinations.',
    session: '2025–26',
    isSample: true,
  },
  {
    id: 'test-2',
    name: 'Student Feedback (Sample)',
    role: 'Class 12 Science Stream · Sultanpur',
    quote:
      'Explaining tough physics derivations in simple English with Hindi support made classroom learning clear and stress-free.',
    session: '2025–26',
    isSample: true,
  },
  {
    id: 'test-3',
    name: 'Foundation Batch Parent (Sample)',
    role: 'Guardian of Class 8 Student · Kadipur',
    quote:
      'Small batch sizes and disciplined mentoring give students a quiet environment to ask doubts without hesitation.',
    session: '2025–26',
    isSample: true,
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Which classes and boards are taught at Krishna Coaching Center, Kadipur?',
    a: 'We teach Classes 6 to 12 across CBSE, ICSE, and UP Board, focusing strongly on Mathematics, Science, Physics, Chemistry, and Biology. We also run dedicated IIT Foundation, NEET Foundation, Navodaya (JNVST), and Sainik School (AISSEE) entrance preparation batches.',
  },
  {
    q: 'What is the medium of instruction?',
    a: 'Our primary medium is English Medium with clear Hindi support so students from every school background in Kadipur and Sultanpur understand every concept comfortably.',
  },
  {
    q: 'How can I apply for admission online?',
    a: 'Fill out the Online Admission Form directly on this website. After submission you immediately receive a unique Application Number (e.g., ADM-2026-XXXX), and our administration reviews and approves applications through the portal.',
  },
  {
    q: 'Do students get access to online tests and notes?',
    a: 'Yes. Enrolled students can sign in to the Student Portal to attempt timed MCQ examinations with negative marking, view instant results, track attendance and fee receipts, download chapter-wise notes, and use the Hindi/English AI Teacher tools.',
  },
  {
    q: 'Where is Krishna Coaching Center located and how do I contact you?',
    a: 'We are located at Sikshak Colony, Sarkari Tube Well Gali, Chanda Road, Near Petrol Pump, Kadipur, Sultanpur, Uttar Pradesh. You can call or WhatsApp 8887721981 or 7704916280.',
  },
  {
    q: 'Who leads the institute?',
    a: 'Krishna Coaching Center is led by Director & Manager Sangeeta Mishra (M.A., B.Ed.), supported by dedicated subject faculty for school boards and foundation batches.',
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    number: '01',
    title: 'Concept-First Teaching',
    description:
      'Every Mathematics and Science chapter begins with clear fundamentals in English with Hindi support before moving to exam-level numericals.',
  },
  {
    number: '02',
    title: 'Weekly Testing & Rank Analysis',
    description:
      'Regular offline and online MCQ tests with instant evaluation, negative marking readiness, and targeted weak-area revision.',
  },
  {
    number: '03',
    title: 'Small, Focused Batches',
    description:
      'Disciplined classroom sizes allow teachers to check every student’s homework, resolve doubts individually, and keep parents updated.',
  },
  {
    number: '04',
    title: 'Smart Student & AI Portal',
    description:
      '24/7 digital access to attendance, fee receipts, downloadable notes, online exams, and bilingual AI study support powered by Google Gemini.',
  },
];
