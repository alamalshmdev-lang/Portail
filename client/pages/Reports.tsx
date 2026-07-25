import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Download } from 'lucide-react';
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

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<(Report & { creator_name: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log('[DEBUG] Fetching reports from Supabase...');

        const { data, error: queryError } = await supabase
          .from('reports')
          .select('*')
          .order('created_at', { ascending: false });

        console.log('[DEBUG] Reports response - data:', data, 'error:', queryError);

        if (queryError) {
          const errorMsg = `[${queryError.code}] ${queryError.message}`;
          console.error('[ERROR] Supabase error:', errorMsg);
          setError(errorMsg);
          throw queryError;
        }

        // Fetch user names for creators
        if (data && data.length > 0) {
          const userIds = [...new Set(data.map((r) => r.created_by))];
          const { data: users, error: userError } = await supabase
            .from('users')
            .select('id, first_name, last_name')
            .in('id', userIds);

          if (userError) {
            console.error('[ERROR] Failed to fetch users:', userError);
          }

          const userMap = new Map(
            (users || []).map((u) => [u.id, `${u.first_name} ${u.last_name}`])
          );

          const reportsWithNames = data.map((r) => ({
            ...r,
            creator_name: userMap.get(r.created_by) || 'مستخدم غير معروف',
          }));

          setReports(reportsWithNames);
        } else {
          setReports([]);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur inconnue';
        console.error('[ERROR] Failed to fetch reports:', msg);
        setError(`Erreur lors du chargement des rapports: ${msg}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReports();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel('reports_updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reports' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            console.log('[DEBUG] New report inserted:', payload.new);
            // Re-fetch to get creator name
            fetchReports();
          } else if (payload.eventType === 'UPDATE') {
            console.log('[DEBUG] Report updated:', payload.new);
            fetchReports();
          } else if (payload.eventType === 'DELETE') {
            console.log('[DEBUG] Report deleted:', payload.old);
            setReports((prev) => prev.filter((r) => r.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const filteredReports = Array.isArray(reports)
    ? reports.filter(
        (report) =>
          (report.creator_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.location || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.patrol_stage || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.objectives || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.full_report || '').toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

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

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      draft: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'مسودة' },
      submitted: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'مرسل' },
      approved: { bg: 'bg-green-100', text: 'text-green-700', label: 'موافق عليه' },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', label: 'مرفوض' },
    };
    const info = statusMap[status] || statusMap.draft;
    return { ...info, label: info.label };
  };

  return (
    <Layout currentPage="reports">
      {/* Error Banner */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-l from-red-600 to-purple-600 bg-clip-text text-transparent mb-2">
          التقارير المسجلة
        </h1>
        <p className="text-gray-600">
          {filteredReports?.length || 0} تقرير في المجموع
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="البحث بالكاتب أو الموقع أو المرحلة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600"
          />
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          <p className="ml-2 text-gray-600">جاري تحميل التقارير...</p>
        </div>
      )}

      {/* Reports List */}
      {!isLoading && (
        <div className="space-y-4 pb-20">
          {filteredReports.length > 0 ? (
            filteredReports.map((report) => {
              const statusInfo = getStatusBadge(report.status);
              return (
                <div
                  key={report.id}
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-r-4 border-purple-600"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {report.objectives || 'تقرير بدون عنوان'}
                        </h3>
                        <span className={`text-xs px-2 py-1 rounded ${statusInfo.bg} ${statusInfo.text}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        بقلم: {report.creator_name}
                      </p>
                    </div>
                    <time className="text-xs text-gray-500 whitespace-nowrap ml-4">
                      {formatDate(report.created_at)}
                    </time>
                  </div>

                  {/* Info Badges */}
                  <div className="flex gap-4 mb-4 text-sm text-gray-600 flex-wrap">
                    {report.location && (
                      <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full">
                        📍 {report.location}
                      </span>
                    )}
                    {report.patrol_stage && (
                      <span className="inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full">
                        🏕️ {report.patrol_stage}
                      </span>
                    )}
                    {report.members_count && (
                      <span className="inline-block px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full">
                        👥 {report.members_count} أعضاء
                      </span>
                    )}
                    {report.leaders_count && (
                      <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 rounded-full">
                        👔 {report.leaders_count} قادة
                      </span>
                    )}
                  </div>

                  {/* Report Preview */}
                  <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                    {report.full_report || 'لا يوجد وصف متاح'}
                  </p>

                  {/* Actions */}
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => navigate(`/reports/${report.id}`)}
                      className="flex items-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="عرض التفاصيل"
                    >
                      <Eye size={18} />
                      <span>عرض التفاصيل</span>
                    </button>
                    {report.pdf_url && (
                      <a
                        href={report.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-green-600 hover:bg-green-50 rounded transition-colors"
                        title="تحميل PDF"
                      >
                        <Download size={18} />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-lg shadow-md px-6 py-12 text-center">
              <p className="text-gray-500 text-sm">
                {searchTerm ? 'لم يتم العثور على تقارير تطابق البحث' : 'لا توجد تقارير مسجلة'}
              </p>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
