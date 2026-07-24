import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { fetchReportById, Report } from "@/lib/api";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ar-MA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function DetailField({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <dt className="text-sm font-semibold text-gray-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-gray-800">{value}</dd>
    </div>
  );
}

export default function ReportDetails() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadReport() {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const data = await fetchReportById(id);
      if (!active) return;
      setReport(data);
      setNotFound(!data);
      setLoading(false);
    }

    loadReport();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <Layout currentPage="reports">
      <div className="mx-auto max-w-5xl pb-24" dir="rtl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-purple-600">التقارير</p>
            <h1 className="mt-1 text-3xl font-black text-gray-900">التقرير الكامل</h1>
          </div>
          <Link
            to="/reports"
            className="rounded-lg bg-purple-50 px-4 py-2 font-bold text-purple-700 transition hover:bg-purple-100"
          >
            العودة إلى التقارير
          </Link>
        </div>

        {loading ? (
          <div className="flex min-h-96 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-300 border-t-purple-600" />
          </div>
        ) : notFound || !report ? (
          <div className="rounded-lg bg-white p-8 text-center shadow-md">
            <p className="text-lg font-bold text-gray-600">لم يتم العثور على التقرير</p>
          </div>
        ) : (
          <article className="space-y-6">
            <header className="rounded-xl border-r-4 border-purple-600 bg-white p-6 shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-gray-900">{report.title}</h2>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                    <span>📅 {formatDate(report.created_at)}</span>
                    {report.time && <span>🕒 {report.time}</span>}
                    {report.location && <span>📍 {report.location}</span>}
                  </div>
                </div>
                {report.category && (
                  <span className="rounded-full bg-purple-100 px-4 py-2 font-bold text-purple-700">
                    {report.category}
                  </span>
                )}
              </div>
            </header>

            <section className="rounded-xl bg-white p-6 shadow-md">
              <h3 className="mb-4 text-xl font-black text-gray-900">المعلومات الأساسية</h3>
              <dl className="grid gap-4 sm:grid-cols-2">
                <DetailField label="الهدف" value={report.objective} />
                <DetailField label="المستفيدون" value={report.beneficiary} />
                <DetailField label="المسؤول" value={report.responsible} />
                <DetailField label="تاريخ الإنشاء" value={formatDate(report.created_at)} />
                <DetailField label="آخر تحديث" value={formatDate(report.updated_at)} />
              </dl>
            </section>

            <section className="rounded-xl bg-white p-6 shadow-md">
              <h3 className="mb-4 text-xl font-black text-gray-900">المشاركون</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <DetailField label="المجموع" value={report.participants_boys + report.participants_girls + report.leaders_count} />
                <DetailField label="الذكور" value={report.participants_boys} />
                <DetailField label="الإناث" value={report.participants_girls} />
                <DetailField label="القادة" value={report.leaders_count} />
              </div>
            </section>

            <section className="space-y-4 rounded-xl bg-white p-6 shadow-md">
              <h3 className="text-xl font-black text-gray-900">تفاصيل النشاط</h3>
              <DetailField label="الوصف الأصلي" value={report.description_original} />
              <DetailField label="الوصف المعاد صياغته" value={report.description_reformulated} />
              <DetailField label="التقييم الإيجابي" value={report.evaluation_positive} />
              <DetailField label="التقييم السلبي" value={report.evaluation_negative} />
              <DetailField label="التوصيات" value={report.recommendations} />
            </section>

            {report.pdf_url && (
              <a
                href={report.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-lg bg-red-50 px-5 py-3 font-bold text-red-600 transition hover:bg-red-100"
              >
                📄 تحميل ملف PDF
              </a>
            )}
          </article>
        )}
      </div>
    </Layout>
  );
}
