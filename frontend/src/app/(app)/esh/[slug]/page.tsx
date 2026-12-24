// frontend/src/app/(app)/esh/[slug]/page.tsx
// ЭЕШ-ийн нэг хувилбар — асуулт бүрийн хариулт, тайлбар.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ESH_EXAMS, findEshExam } from '@/lib/esh';
import { EshExamView } from '@/components/esh/esh-exam-view';

type Params = { params: { slug: string } };

export function generateStaticParams() {
  return ESH_EXAMS.map((e) => ({ slug: e.slug }));
}

export function generateMetadata({ params }: Params): Metadata {
  const exam = findEshExam(params.slug);
  return exam ? { title: `${exam.title} · ${exam.subject} — ColorEnglish`, description: exam.summary } : {title:'ЭЕШ · '+params.slug};
}

export default function EshExamPage({ params }: Params) {
  const exam = findEshExam(params.slug);
  if (!exam) notFound();
  return <EshExamView exam={exam} />;
}
