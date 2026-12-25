import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FEATURED_ACHIEVEMENT,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CLASSES,
  INITIAL_MATERIALS,
  INITIAL_TEACHERS,
  INITIAL_TESTIMONIALS,
} from './constants';

/**
 * One-time explicit admin-triggered demo seeding.
 * Never runs on mount or empty snapshots; guarded by /meta/demoSeeded sentinel.
 */
export async function seedInstituteDemoData(adminUid: string): Promise<{ seeded: boolean; message: string }> {
  const flagRef = doc(db, 'meta', 'demoSeeded');
  try {
    const existingFlag = await getDoc(flagRef);
    if (existingFlag.exists() && existingFlag.data()?.demoSeeded === true) {
      return { seeded: false, message: 'Sample data has already been initialized.' };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'meta/demoSeeded');
  }

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    // 1. Real featured achievement: Aditya Bhushan Pandey
    batch.set(doc(db, 'achievements', FEATURED_ACHIEVEMENT.id), {
      studentName: FEATURED_ACHIEVEMENT.studentName,
      score: FEATURED_ACHIEVEMENT.score,
      title: FEATURED_ACHIEVEMENT.title,
      rankText: FEATURED_ACHIEVEMENT.rankText,
      board: FEATURED_ACHIEVEMENT.board,
      className: FEATURED_ACHIEVEMENT.className,
      session: FEATURED_ACHIEVEMENT.session,
      description: FEATURED_ACHIEVEMENT.description || '',
      featured: true,
      isSample: false,
      createdAt: now,
    });

    // 2. Classes & Courses
    INITIAL_CLASSES.forEach((cls) => {
      batch.set(doc(db, 'classes', cls.id), {
        name: cls.name,
        category: cls.category,
        board: cls.board,
        subjects: cls.subjects,
        medium: cls.medium,
        monthlyFee: cls.monthlyFee,
        schedule: cls.schedule,
        description: cls.description,
        isSample: cls.isSample,
        createdAt: now,
      });
    });

    // 3. Teachers (Director real + sample placeholders)
    INITIAL_TEACHERS.forEach((t) => {
      batch.set(doc(db, 'teachers', t.id), {
        name: t.name,
        qualification: t.qualification,
        subject: t.subject,
        experience: t.experience,
        classes: t.classes,
        bio: t.bio,
        isDirector: t.isDirector,
        order: t.order,
        isSample: t.isSample,
        createdAt: now,
      });
    });

    // 4. Announcements
    INITIAL_ANNOUNCEMENTS.forEach((a) => {
      batch.set(doc(db, 'announcements', a.id), {
        title: a.title,
        message: a.message,
        category: a.category,
        targetClass: a.targetClass,
        pinned: a.pinned,
        authorName: a.authorName,
        isSample: a.isSample,
        createdAt: now,
      });
    });

    // 5. Public Study Materials
    INITIAL_MATERIALS.forEach((m) => {
      batch.set(doc(db, 'materials', m.id), {
        title: m.title,
        className: m.className,
        board: m.board,
        subject: m.subject,
        chapter: m.chapter || '',
        type: m.type,
        medium: m.medium,
        summary: m.summary,
        content: m.content,
        isPublic: m.isPublic,
        uploadedBy: m.uploadedBy,
        isSample: m.isSample,
        createdAt: now,
      });
    });

    // 6. Testimonials
    INITIAL_TESTIMONIALS.forEach((t) => {
      batch.set(doc(db, 'testimonials', t.id), {
        name: t.name,
        role: t.role,
        quote: t.quote,
        session: t.session,
        isSample: t.isSample,
        createdAt: now,
      });
    });

    // 7. Sample Students (explicitly labeled isSample: true)
    const sampleStudents = [
      {
        id: 'sample-stu-001',
        studentId: 'KCC-2026-001',
        userId: 'sample-unlinked',
        name: 'Aarav Verma (Sample)',
        fatherName: 'Rajesh Verma',
        motherName: 'Sunita Verma',
        dob: '2010-04-12',
        mobile: '9000000001',
        email: 'sample1@example.com',
        address: 'Chanda Road, Kadipur, Sultanpur',
        className: 'Class 10',
        board: 'CBSE',
        subjects: ['Mathematics', 'Science', 'English'],
        admissionDate: '2026-04-05',
        monthlyFee: 1100,
        status: 'active',
        isSample: true,
      },
      {
        id: 'sample-stu-002',
        studentId: 'KCC-2026-002',
        userId: 'sample-unlinked',
        name: 'Ananya Tiwari (Sample)',
        fatherName: 'Mahesh Tiwari',
        motherName: 'Rekha Tiwari',
        dob: '2008-08-21',
        mobile: '9000000002',
        email: 'sample2@example.com',
        address: 'Sikshak Colony, Kadipur, Sultanpur',
        className: 'Class 12',
        board: 'UP Board',
        subjects: ['Physics', 'Chemistry', 'Mathematics'],
        admissionDate: '2026-04-08',
        monthlyFee: 1600,
        status: 'active',
        isSample: true,
      },
      {
        id: 'sample-stu-003',
        studentId: 'KCC-2026-003',
        userId: 'sample-unlinked',
        name: 'Rohan Yadav (Sample)',
        fatherName: 'Dinesh Yadav',
        motherName: 'Kiran Yadav',
        dob: '2013-01-19',
        mobile: '9000000003',
        email: 'sample3@example.com',
        address: 'Near Petrol Pump, Kadipur, Sultanpur',
        className: 'Navodaya Prep',
        board: 'Entrance',
        subjects: ['Mathematics', 'Reasoning & Mental Ability', 'Hindi'],
        admissionDate: '2026-04-12',
        monthlyFee: 700,
        status: 'active',
        isSample: true,
      },
    ];

    const currentMonth = new Date().toISOString().slice(0, 7);
    const today = new Date().toISOString().slice(0, 10);

    sampleStudents.forEach((s, i) => {
      batch.set(doc(db, 'students', s.id), {
        studentId: s.studentId,
        userId: s.userId,
        name: s.name,
        fatherName: s.fatherName,
        motherName: s.motherName,
        dob: s.dob,
        mobile: s.mobile,
        email: s.email,
        address: s.address,
        className: s.className,
        board: s.board,
        subjects: s.subjects,
        admissionDate: s.admissionDate,
        monthlyFee: s.monthlyFee,
        status: s.status,
        isSample: s.isSample,
        createdAt: now,
        updatedAt: now,
      });

      const paid = i === 0 ? s.monthlyFee : i === 1 ? 800 : 0;
      const balance = s.monthlyFee - paid;
      batch.set(doc(db, 'fees', `sample-fee-${i + 1}`), {
        receiptNumber: `REC-2026-0${i + 1}`,
        studentDocId: s.id,
        studentId: s.studentId,
        userId: s.userId,
        studentName: s.name,
        className: s.className,
        month: currentMonth,
        totalAmount: s.monthlyFee,
        paidAmount: paid,
        balanceAmount: balance,
        status: balance === 0 ? 'paid' : paid > 0 ? 'partial' : 'pending',
        paymentDate: paid > 0 ? today : '',
        paymentMode: paid > 0 ? (i === 0 ? 'upi' : 'cash') : 'none',
        remarks: 'Sample fee entry for demonstration',
        reminderCount: 0,
        isSample: true,
        createdAt: now,
        updatedAt: now,
      });
    });

    // 8. Sample Published Online Exam
    batch.set(doc(db, 'exams', 'sample-exam-maths-10'), {
      title: 'Class 10 Mathematics: Quadratic Equations & Algebra (Sample)',
      className: 'Class 10',
      board: 'CBSE',
      subject: 'Mathematics',
      durationMinutes: 15,
      marksPerQuestion: 4,
      negativeMarking: 1,
      published: true,
      instructions:
        'Each correct answer carries +4 marks. Each incorrect answer deducts 1 mark (negative marking). Unattempted questions carry 0 marks.',
      questions: [
        {
          id: 'q1',
          question: 'What is the discriminant (D) of the quadratic equation 2x² - 4x + 3 = 0?',
          options: ['-8', '8', '40', '0'],
          correctAnswerIndex: 0,
          explanation: 'D = b² - 4ac = (-4)² - 4(2)(3) = 16 - 24 = -8.',
        },
        {
          id: 'q2',
          question: 'If the roots of ax² + bx + c = 0 are equal, then which condition holds true?',
          options: ['b² > 4ac', 'b² < 4ac', 'b² = 4ac', 'b = 0'],
          correctAnswerIndex: 2,
          explanation: 'For two equal real roots, the discriminant D = b² - 4ac must equal 0.',
        },
        {
          id: 'q3',
          question: 'The sum of the roots of the equation x² - 7x + 12 = 0 is:',
          options: ['-7', '7', '12', '-12'],
          correctAnswerIndex: 1,
          explanation: 'Sum of roots = -b/a = -(-7)/1 = 7.',
        },
        {
          id: 'q4',
          question: 'Which of the following is a root of x² - 5x + 6 = 0?',
          options: ['1', '2', '4', '5'],
          correctAnswerIndex: 1,
          explanation: 'x² - 5x + 6 = (x - 2)(x - 3) = 0, so x = 2 or x = 3.',
        },
        {
          id: 'q5',
          question: 'In SI units, what is the power of a convex lens of focal length 50 cm?',
          options: ['+0.5 D', '+2 D', '-2 D', '+5 D'],
          correctAnswerIndex: 1,
          explanation: 'P = 1 / f(m) = 1 / 0.5 = +2 Dioptre.',
        },
      ],
      createdBy: adminUid,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    });

    // Sentinel flag
    batch.set(flagRef, {
      demoSeeded: true,
      seededBy: adminUid,
      updatedAt: now,
    });

    await batch.commit();
    return {
      seeded: true,
      message: 'Initial institute content and clearly labeled sample records loaded into Firestore.',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demo_seed_batch');
  }
}
