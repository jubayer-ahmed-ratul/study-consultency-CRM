import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  ActivityType,
  LeadSource,
  LeadStage,
  PrismaClient,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding StudySphere CRM database...');

  const defaultWebhookSecret = `whsec_${crypto.randomBytes(24).toString('hex')}`;

  const workspace = await prisma.workspace.upsert({
    where: { slug: 'studysphere-main' },
    update: {},
    create: {
      name: 'StudySphere',
      slug: 'studysphere-main',
      webhookSecret: defaultWebhookSecret,
    },
  });

  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);
  const counselorPasswordHash = await bcrypt.hash('Counselor@1234', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@studysphere.com' },
    update: {
      workspaceId: workspace.id,
      name: 'Tahmid Hasan',
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      workspaceId: workspace.id,
      name: 'Tahmid Hasan',
      email: 'admin@studysphere.com',
      passwordHash: adminPasswordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  const sara = await prisma.user.upsert({
    where: { email: 'sara@studysphere.com' },
    update: {
      workspaceId: workspace.id,
      name: 'Sara Rahman',
      role: UserRole.COUNSELOR,
      isActive: true,
    },
    create: {
      workspaceId: workspace.id,
      name: 'Sara Rahman',
      email: 'sara@studysphere.com',
      passwordHash: counselorPasswordHash,
      role: UserRole.COUNSELOR,
      isActive: true,
    },
  });

  const rafi = await prisma.user.upsert({
    where: { email: 'rafi@studysphere.com' },
    update: {
      workspaceId: workspace.id,
      name: 'Rafi Ahmed',
      role: UserRole.COUNSELOR,
      isActive: true,
    },
    create: {
      workspaceId: workspace.id,
      name: 'Rafi Ahmed',
      email: 'rafi@studysphere.com',
      passwordHash: counselorPasswordHash,
      role: UserRole.COUNSELOR,
      isActive: true,
    },
  });

  const sampleLeads = [
    {
      fullName: 'Nafisa Tabassum',
      email: 'nafisa.tabassum@gmail.com',
      phone: '+8801712345601',
      whatsapp: '+8801712345601',
      city: 'Dhaka',
      preferredCountry: 'United Kingdom',
      preferredIntake: 'September 2026',
      studyLevel: 'Masters',
      academicSummary: 'BSc in Computer Science, BRAC University (CGPA 3.68)',
      englishTest: 'IELTS',
      englishScore: '7.0 (No band < 6.5)',
      estimatedBudget: 'GBP 16,000 - 19,000 / year',
      source: LeadSource.WEBSITE_CONTACT,
      stage: LeadStage.NEW_LEAD,
      assignedToId: null,
      nextFollowUpAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.WEBHOOK_RECEIVED,
        authorId: null,
        content: 'Inquiry submitted via StudySphere website contact form for UK MSc CS.',
      },
    },
    {
      fullName: 'Farhan Sadik',
      email: 'farhan.sadik99@yahoo.com',
      phone: '+8801819876502',
      whatsapp: '+8801819876502',
      city: 'Chattogram',
      preferredCountry: 'Canada',
      preferredIntake: 'January 2027',
      studyLevel: 'Bachelors',
      academicSummary: 'HSC Science GPA 5.00, O/A Levels (3 A grades)',
      englishTest: 'IELTS',
      englishScore: '6.5',
      estimatedBudget: 'CAD 24,000 - 30,000 / year',
      source: LeadSource.FACEBOOK,
      stage: LeadStage.COUNSELED,
      assignedToId: sara.id,
      nextFollowUpAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.CALL,
        authorId: sara.id,
        content: 'Completed initial 25-min counseling call. Shortlisted Memorial University and University of Manitoba.',
      },
    },
    {
      fullName: 'Mahmudul Hasan',
      email: 'mahmudul.h@outlook.com',
      phone: '+8801911223303',
      whatsapp: '+8801911223303',
      city: 'Sylhet',
      preferredCountry: 'Australia',
      preferredIntake: 'July 2026',
      studyLevel: 'Masters',
      academicSummary: 'BBA in Finance, North South University (CGPA 3.45)',
      englishTest: 'PTE',
      englishScore: '64 overall',
      estimatedBudget: 'AUD 32,000 - 38,000 / year',
      source: LeadSource.WHATSAPP,
      stage: LeadStage.DOCS_COLLECTED,
      assignedToId: rafi.id,
      nextFollowUpAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.NOTE,
        authorId: rafi.id,
        content: 'Passport, NSU transcripts, and PTE scorecard collected. Preparing SOP review for Deakin & Macquarie.',
      },
    },
    {
      fullName: 'Tasnim Jahan',
      email: 'tasnim.jahan.bd@gmail.com',
      phone: '+8801614455604',
      whatsapp: '+8801614455604',
      city: 'Dhaka',
      preferredCountry: 'Germany',
      preferredIntake: 'October 2026',
      studyLevel: 'Masters',
      academicSummary: 'BSc in EEE, BUET (CGPA 3.74)',
      englishTest: 'IELTS',
      englishScore: '7.5',
      estimatedBudget: 'EUR 11,904 blocked account',
      source: LeadSource.WEBSITE_EVENT,
      stage: LeadStage.APPLIED,
      assignedToId: sara.id,
      nextFollowUpAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.STAGE_CHANGE,
        authorId: sara.id,
        content: 'Submitted uni-assist applications for TU Munich and RWTH Aachen.',
      },
    },
    {
      fullName: 'Arefin Chowdhury',
      email: 'arefin.chowdhury@gmail.com',
      phone: '+8801755667705',
      whatsapp: '+8801755667705',
      city: 'Rajshahi',
      preferredCountry: 'Malaysia',
      preferredIntake: 'September 2026',
      studyLevel: 'Bachelors',
      academicSummary: 'HSC Business Studies GPA 4.83',
      englishTest: 'MOI',
      englishScore: 'Medium of Instruction letter ready',
      estimatedBudget: 'MYR 22,000 - 28,000 / year',
      source: LeadSource.WALK_IN,
      stage: LeadStage.OFFER_RECEIVED,
      assignedToId: rafi.id,
      nextFollowUpAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.MEETING,
        authorId: rafi.id,
        content: 'Received conditional offer from Taylor’s University. Discussed EMGS medical and initial deposit.',
      },
    },
    {
      fullName: 'Samira Islam',
      email: 'samira.islam@gmail.com',
      phone: '+8801518899006',
      whatsapp: '+8801518899006',
      city: 'Dhaka',
      preferredCountry: 'United Kingdom',
      preferredIntake: 'September 2026',
      studyLevel: 'Masters',
      academicSummary: 'BA in English, University of Dhaka (CGPA 3.55)',
      englishTest: 'IELTS',
      englishScore: '7.0',
      estimatedBudget: 'GBP 15,500 / year (with GBP 3,000 scholarship)',
      source: LeadSource.WEBSITE_CONTACT,
      stage: LeadStage.VISA_FILED,
      assignedToId: sara.id,
      nextFollowUpAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      activity: {
        type: ActivityType.NOTE,
        authorId: sara.id,
        content: 'CAS received from University of Essex. UKVI biometric appointment completed at VFS Dhaka.',
      },
    },
  ];

  for (const item of sampleLeads) {
    const existing = await prisma.lead.findFirst({
      where: {
        workspaceId: workspace.id,
        phone: item.phone,
      },
    });

    if (!existing) {
      const lead = await prisma.lead.create({
        data: {
          workspaceId: workspace.id,
          fullName: item.fullName,
          email: item.email,
          phone: item.phone,
          whatsapp: item.whatsapp,
          city: item.city,
          preferredCountry: item.preferredCountry,
          preferredIntake: item.preferredIntake,
          studyLevel: item.studyLevel,
          academicSummary: item.academicSummary,
          englishTest: item.englishTest,
          englishScore: item.englishScore,
          estimatedBudget: item.estimatedBudget,
          source: item.source,
          stage: item.stage,
          assignedToId: item.assignedToId,
          nextFollowUpAt: item.nextFollowUpAt,
        },
      });

      await prisma.activityLog.create({
        data: {
          workspaceId: workspace.id,
          leadId: lead.id,
          authorId: item.activity.authorId,
          type: item.activity.type,
          content: item.activity.content,
        },
      });
    }
  }

  console.log(`Seed complete for workspace "${workspace.name}" (${workspace.slug}).`);
  console.log(`Users ensured: ${admin.email}, ${sara.email}, ${rafi.email}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
