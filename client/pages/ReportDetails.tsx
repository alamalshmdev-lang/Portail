import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Download, ArrowLeft, AlertCircle, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Layout from '../components/Layout';

interface Report {
  id: string;
  created_by: string;
  report_date: string;
  location: string | null;
  patrol_stage: string | null;
  members_count: number | null;
  leaders_count: number | null;
  activities: string | null;
  objectives: string | null;
  full_report: string;
  recommendations: string | null;
  pdf_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface User {
  id: string;
  first_name: string;
  last_name: string;
}

const fields: { key: keyof Report; label: string }[] = [
  { key: 'report_date', label: 'تاريخ التقرير' },
  { key: 'location', label: 'الموقع' },
  { key: 'patrol_stage', label: 'مرحلة الكشافة' },
  { key: 'members_count', label: 'عدد الأعضاء' },
  { key: 'leaders_count', label: 'عدد القادة' },
  { key: 'activities', label: 'الأنشطة' },
  { key: 'objectives', label: 'الأهداف' },
  { key: 'recommendations', label: 'التوصيات' },
];

export default function ReportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<(Report & { creator_name: string }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      if (!id) return;

      try {
        setIsLoading(true);
        setError(null);
        console.log('[DEBUG] Fetching report with ID:', id);

        const { data, error: queryError } = await supabase
          .from('reports')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        console.log('[DEBUG] Report response:', data, 'error:', queryError);

        if (queryError) {
          setError(`[${queryError.code}] ${queryError.message}`);
          return;
        }

        if (!data) {
          setError('التقرير غير موجود');
          return;
        }

        // Fetch creator name
        const { data: user } = await supabase
          .from('users')
          .select('first_name, last_name')
          .eq('id', data.created_by)
          .maybeSingle();

        const creatorName = user
          ? `${user.first_name} ${user.last_name}`
          : 'مستخدم غير معروف';

        setReport({
          ...data,
          creator_name: creatorName,
        });
      } catch (fetchError) {
        const message = fetchError instanceof Error ? fetchError.message : 'خطأ غير معروف';
        setError(`خطأ في تحميل التقرير: ${message}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [id]);

  const handleDownload = async () => {
    if (!report?.pdf_url) return;

    setIsDownloading(true);
    try {
      const response = await fetch(report.pdf_url);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `تقرير-${report.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } finally {
      setIsDownloading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-MA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatValue = (value: Report[keyof Report]) =>
    value === null || value === '' || value === 0 ? '—' : String(value);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-700',
      submitted: 'bg-blue-100 text-blue-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
    };
    return colors[status] || colors.draft;
  };

  const statusLabels: Record<string, string> = {
    draft: 'مسودة',
    submitted: 'مرسل',
    approved: 'موافق عليه',
    rejected: 'مرفوض',
  };

  return (
    <Layout currentPage="reports">
      <button
        onClick={() => navigate('/reports')}
        className="mb-6 flex items-center gap-2 text-purple-600 hover:text-red-600 transition-colors font-semibold"
      >
        <ArrowLeft size={20} />
        العودة إلى التقارير
      </button>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm font-medium">{error}</p>
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          <p className="ml-2 text-gray-600">جاري تحميل التقرير...</p>
        </div>
      )}

      {!isLoading && !error && !report && (
        <div className="bg-white rounded-lg shadow-md p-8 max-w-2xl mx-auto">
          <div className="flex gap-4 items-start">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-2">التقرير غير موجود</h2>
              <p className="text-gray-600">لا توجد معلومات متاحة لهذا المعرف.</p>
            </div>
          </div>
        </div>
      )}

      {report && (
        <article className="bg-white rounded-lg shadow-md p-8 border-r-4 border-purple-600 pb-20">
          <div className="mb-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-gray-200 pb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">
                  {report.objectives || 'تقرير بدون عنوان'}
                </h1>
                <span className={`text-sm px-3 py-1 rounded ${getStatusColor(report.status)}`}>
                  {statusLabels[report.status] || report.status}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                بقلم: <span className="font-semibold">{report.creator_name}</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">
                تم الإنشاء: {formatDate(report.created_at)}
              </p>
            </div>

            {report.pdf_url && (
              <div className="flex gap-2 flex-shrink-0">
                <a
                  href={report.pdf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-2 border border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                >
                  <ExternalLink size={18} />
                  فتح PDF
                </a>
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="flex items-center gap-2 bg-gradient-to-l from-red-600 to-purple-600 text-white font-semibold py-2 px-4 rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
                >
                  <Download size={18} />
                  {isDownloading ? 'جاري...' : 'تحميل'}
                </button>
              </div>
            )}
          </div>

          {/* Full Report Content */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-4">التقرير الكامل</h2>
            <div className="bg-gray-50 rounded-lg p-6 whitespace-pre-line text-gray-700">
              {report.full_report}
            </div>
          </section>

          {/* Details Grid */}
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-4">المعلومات التفصيلية</h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {fields.map((field) => {
                const value = report[field.key];
                // Skip displaying empty values
                if (value === null || value === '' || value === 0) {
                  return null;
                }
                return (
                  <div key={field.key}>
                    <dt className="text-sm font-medium text-gray-500 mb-1">{field.label}</dt>
                    <dd className="text-gray-900 whitespace-pre-line break-words">
                      {formatValue(value)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          {!report.pdf_url && (
            <p className="mt-8 p-4 bg-gray-50 rounded-lg text-gray-500 text-center">
              لا يوجد ملف PDF متاح لهذا التقرير.
            </p>
          )}
        </article>
      )}
    </Layout>
  );
}
