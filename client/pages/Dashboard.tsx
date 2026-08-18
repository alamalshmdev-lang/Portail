import Layout from "@/components/Layout";

export default function Dashboard() {
  return (
    <Layout currentPage="dashboard">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-scout-purple mb-4">
          الرئيسية
        </h2>
        <p className="text-gray-600 mb-8">
          كل الاخبار و الاعلامات ستبث على هده الصفحة 
        </p>

        </div>
      </div>
    </Layout>
  );
}
