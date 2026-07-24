import Layout from "@/components/Layout";

export default function Dashboard() {
  return (
    <Layout currentPage="dashboard">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-scout-purple mb-4">
          لوحة التحكم
        </h2>
        <p className="text-gray-600 mb-8">
          هذه الصفحة قيد الإعداد. يمكنك التنقل باستخدام القائمة أعلاه.
        </p>
        <div className="mx-auto max-w-xl overflow-hidden rounded-3xl bg-white p-3 shadow-xl ring-1 ring-purple-100">
          <img
            src="https://cdn.builder.io/api/v1/image/assets%2F56ddd54619d440c39e4698b1bf18083a%2F6776a97d083b44a88fbb090a044bc5c7?format=webp&width=800&height=1200"
            alt="المخيم الصيفي 2026 - مجموعة الأمل"
            className="h-auto w-full rounded-2xl object-cover"
          />
        </div>
      </div>
    </Layout>
  );
}
