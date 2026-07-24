import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Download, ArrowLeft, AlertCircle, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Layout from '../components/Layout';

interface Report {
  id: string;
  title: string | null;
  location: string | null;
  time: string | null;
  objective: string | null;
  participants_boys: number | null;
  participants_girls: number | null;
  leaders_count: number | null;
  responsible: string | null;
  category: string | null;
  beneficiary: string | null;
  description_original: string | null;
  description_reformulated: string | null;
  evaluation_positive: string | null;
  evaluation_negative: string | null;
  recommendations: string | null;
  pdf_url: string | null;
  created_at: string;
}

const fields: { key: keyof Report; label: string }[] = [
  { key: 'location', label: 'الموقع' },
  { key: 'time', label: 'الوقت' },
  { key: 'objective', label: 'الهدف' },
  { key: 'participants_boys', label: 'عدد المشاركين (ذكور)' },
  { key: 'participants_girls', label: 'عدد المشاركات (إناث)' },
  { key: 'leaders_count', label: 'عدد القادة' },
  { key: 'responsible', label: 'المسؤول' },
  { key: 'category', label: 'التصنيف' },
  { key: 'beneficiary', label: 'المستفيد' },
  { key: 'description_original', label: 'الوصف الأصلي' },
  { key: 'description_reformulated', label: 'الوصف المعاد صياغته' },
  { key: 'evaluation_positive', label: 'الجوانب الإيجابية' },
  { key: 'evaluation_negative', label: 'الجوانب السلبية' },
  { key: 'recommendations', label: 'التوصيات' },
];

export default function ReportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<Report | null>(null);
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
          .from('daily_camp_reports')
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

        setReport(data as Report);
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

  const formatValue = (value: Report[keyof Report]) => 
    value === null || value === '' ? '—' : String(value);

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
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {report.title || 'تقرير بدون عنوان'}
              </h1>
              <p className="text-sm text-gray-500">
                تم الإنشاء: {new Date(report.created_at).toLocaleString('ar-MA')}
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

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fields.map((field) => (
              <div key={field.key}>
                <dt className="text-sm font-medium text-gray-500">{field.label}</dt>
                <dd className="mt-1 text-gray-900 whitespace-pre-line break-words">
                  {formatValue(report[field.key])}
                </dd>
              </div>
            ))}
          </dl>

          {!report.pdf_url && (
            <p className="mt-8 p-4 bg-gray-50 rounded-lg text-gray-500 text-center">
              لا يوجد رابط PDF متاح لهذا التقرير.
            </p>
          )}
        </article>
      )}
    </Layout>
  );
}
