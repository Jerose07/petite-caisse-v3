'use client';

import { useRouter } from 'next/navigation';

export default function ManagementPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-emerald-50 p-4">
      <div className="max-w-7xl mx-auto">
        <button
          onClick={() => router.push('/dashboard')}
          className="text-emerald-600 hover:text-emerald-800 mb-2 flex items-center"
        >
          ← Retour
        </button>
        
        <h1 className="text-2xl font-bold text-emerald-800 mb-8">
          Gestion
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          <button
            onClick={() => router.push('/management/catalogue')}
            className="bg-white overflow-hidden shadow-sm rounded-xl p-8 hover:shadow-md transition-all duration-200 border border-emerald-100 hover:border-emerald-200 group"
          >
            <div className="text-xl font-medium text-emerald-800 group-hover:text-emerald-600 transition-colors">
              Catalogue
            </div>
            <div className="mt-2 text-sm text-emerald-600">
              Gérer le catalogue des vins
            </div>
          </button>

          <button
            onClick={() => router.push('/management/sessions')}
            className="bg-white overflow-hidden shadow-sm rounded-xl p-8 hover:shadow-md transition-all duration-200 border border-emerald-100 hover:border-emerald-200 group"
          >
            <div className="text-xl font-medium text-emerald-800 group-hover:text-emerald-600 transition-colors">
              Sessions
            </div>
            <div className="mt-2 text-sm text-emerald-600">
              Gérer les paramètres des sessions
            </div>
          </button>

          <button
            onClick={() => router.push('/management/sessions/locations')}
            className="bg-white overflow-hidden shadow-sm rounded-xl p-8 hover:shadow-md transition-all duration-200 border border-emerald-100 hover:border-emerald-200 group"
          >
            <div className="text-xl font-medium text-emerald-800 group-hover:text-emerald-600 transition-colors">
              Lieux
            </div>
            <div className="mt-2 text-sm text-emerald-600">
              Gérer les lieux de vente
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
