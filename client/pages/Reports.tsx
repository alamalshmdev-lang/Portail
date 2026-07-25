import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Layout from '../components/Layout';

interface Patrol {
  id: number;
  name: string;
}

interface Report {
  id: string;
  patrol_id: number;
  report_date: string;
  morning_program_rating: string | null;
  evening_program_rating: string | null;
  night_program_rating: string | null;
  nutrition_rating: string | null;
  relationships_rating: string | null;
  general_notes: string | null;
  created_at: string;
}

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<(Report & { patrol_name: string })[]>([]);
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
          .from('daily_camp_reports')
          .select('*')
          .order('created_at', { ascending: false });

        console.log('[DEBUG] Reports response - data:', data, 'error:', queryError);

        if (queryError) {
          const errorMsg = `[${queryError.code}] ${queryError.message}`;
          console.error('[ERROR] Supabase error:', errorMsg);
          setError(errorMsg);
          throw queryError;
        }

        // Fetch patrol names for each report
        if (data && data.length > 0) {
          const patrolIds = [...new Set(data.map((r) => r.patrol_id))];
          const { data: patrols, error: patrolError } = await supabase
            .from('patrols')
            .select('id, name')
            .in('id', patrolIds);

          if (patrolError) {
            console.error('[ERROR] Failed to fetch patrols:', patrolError);
          }

          const patrolMap = new Map((patrols || []).map((p) => [p.id, p.name]));
          const reportsWithNames = data.map((r) => ({
            ...r,
            patrol_name: patrolMap.get(r.patrol_id) || 'Douriya inconnue',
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
        { event: '*', schema: 'public', table: 'daily_camp_reports' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            console.log('[DEBUG] New report inserted:', payload.new);
            // Re-fetch to get patrol name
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
          (report.patrol_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.report_date || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (report.general_notes || '').toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-MA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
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
          التقارير اليومية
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
            placeholder="البحث بالدورية أو التاريخ أو الملاحظات..."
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
            filteredReports.map((report) => (
              <div
                key={report.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-r-4 border-purple-600"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {report.patrol_name || 'دورية غير معروفة'}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      📅 {formatDate(report.report_date)}
                    </p>
                  </div>
                  <time className="text-xs text-gray-500 whitespace-nowrap ml-4">
                    {new Date(report.created_at).toLocaleDateString('ar-MA')}
                  </time>
                </div>

                {/* Ratings Summary */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
                  {report.morning_program_rating && (
                    <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">
                      🌅 {report.morning_program_rating}
                    </span>
                  )}
                  {report.evening_program_rating && (
                    <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded">
                      🌆 {report.evening_program_rating}
                    </span>
                  )}
                  {report.night_program_rating && (
                    <span className="text-xs px-2 py-1 bg-indigo-100 text-indigo-700 rounded">
                      🌙 {report.night_program_rating}
                    </span>
                  )}
                  {report.nutrition_rating && (
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
                      🍽️ {report.nutrition_rating}
                    </span>
                  )}
                  {report.relationships_rating && (
                    <span className="text-xs px-2 py-1 bg-pink-100 text-pink-700 rounded">
                      💬 {report.relationships_rating}
                    </span>
                  )}
                </div>

                {/* General Notes */}
                <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                  {report.general_notes || 'لا توجد ملاحظات'}
                </p>

                {/* Action Button */}
                <div className="flex justify-end">
                  <button
                    onClick={() => navigate(`/reports/${report.id}`)}
                    className="flex items-center gap-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="عرض التفاصيل"
                  >
                    <Eye size={18} />
                    <span>عرض التفاصيل</span>
                  </button>
                </div>
              </div>
            ))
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
