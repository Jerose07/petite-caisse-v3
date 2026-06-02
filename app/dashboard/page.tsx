'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { sessionService } from '@/services/sessionService';
import { Session } from '@/types/session';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [activeSession, setActiveSession] = useState<Session | null>(null);

  useEffect(() => {
    checkActiveSession();
  }, []);

  const checkActiveSession = async () => {
    try {
      const session = await sessionService.getActiveSession();
      setActiveSession(session);
    } catch (error) {
      console.error('Erreur lors de la vérification de la session active:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
      toast.success('Déconnexion réussie');
    } catch (error) {
      toast.error('Erreur lors de la déconnexion');
    }
  };

  return (
    <div className="min-h-screen bg-emerald-50">
      <nav className="bg-emerald-100 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex-shrink-0 flex items-center">
              <h1 className="text-xl font-bold text-emerald-800">Petite Caisse V3</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-emerald-700 hidden sm:block">{user?.email}</span>
              <button
                onClick={handleLogout}
                className="bg-emerald-600 text-white px-4 py-2 rounded-md text-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-colors duration-200"
              >
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeSession ? (
            // Session active
            <div className="bg-white p-6 rounded-xl shadow-sm border border-emerald-100">
              <h2 className="text-xl font-medium text-emerald-800 mb-4">
                Session en cours
              </h2>
              <p className="text-emerald-600 mb-4">
                Une session de vente est actuellement active
              </p>
              <button
                onClick={() => router.push(`/management/sessions/${activeSession.id}`)}
                className="w-full px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
              >
                Voir la session
              </button>
            </div>
          ) : (
            // Création de nouvelle session
            <div className="bg-white p-6 rounded-xl shadow-sm border border-emerald-100">
              <h2 className="text-xl font-medium text-emerald-800 mb-4">
                Nouvelle Session
              </h2>
              <p className="text-emerald-600 mb-4">
                Créer une nouvelle session de vente
              </p>
              <button
                onClick={() => router.push('/management/sessions/new')}
                className="w-full px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
              >
                Créer une session
              </button>
            </div>
          )}

          {/* Gestion */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-emerald-100">
            <h2 className="text-xl font-medium text-emerald-800 mb-4">
              Gestion
            </h2>
            <p className="text-emerald-600 mb-4">
              Gérer le catalogue et les paramètres
            </p>
            <button
              onClick={() => router.push('/management')}
              className="w-full px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
            >
              Accéder
            </button>
          </div>

          {/* Historique */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-emerald-100">
            <h2 className="text-xl font-medium text-emerald-800 mb-4">
              Historique
            </h2>
            <p className="text-emerald-600 mb-4">
              Consulter l'historique des sessions
            </p>
            <button
              onClick={() => router.push('/history')}
              className="w-full px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
            >
              Voir l'historique
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
