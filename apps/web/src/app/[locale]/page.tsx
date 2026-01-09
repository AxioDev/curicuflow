'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function HomePage() {
  const t = useTranslations();
  const { locale } = useParams();
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <span className="text-2xl font-bold text-blue-600">
                {t('common.appName')}
              </span>
            </div>
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <>
                  <Link
                    href={`/${locale}/profile`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {t('nav.profile')}
                  </Link>
                  <Link
                    href={`/${locale}/jobs`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {t('nav.jobs')}
                  </Link>
                  <Link
                    href={`/${locale}/applications`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {t('nav.applications')}
                  </Link>
                  <span className="text-gray-500 text-sm">
                    {user?.name || user?.email}
                  </span>
                  <button
                    onClick={logout}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={`/${locale}/login`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    href={`/${locale}/register`}
                    className="btn-primary text-sm px-4 py-2"
                  >
                    {t('nav.register')}
                  </Link>
                </>
              )}
              {/* Language switcher */}
              <div className="border-l pl-4 ml-4">
                <Link
                  href="/fr"
                  className={`mr-2 ${locale === 'fr' ? 'font-bold text-blue-600' : 'text-gray-500'}`}
                >
                  FR
                </Link>
                <Link
                  href="/en"
                  className={locale === 'en' ? 'font-bold text-blue-600' : 'text-gray-500'}
                >
                  EN
                </Link>
              </div>
            </div>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              {t('home.hero.title')}
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              {t('home.hero.subtitle')}
            </p>
            <Link
              href={isAuthenticated ? `/${locale}/profile` : `/${locale}/register`}
              className="btn-primary text-lg px-8 py-3"
            >
              {t('home.hero.cta')}
            </Link>
          </div>

          {/* Features */}
          <div className="mt-24">
            <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
              {t('home.features.title')}
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="card text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  {t('home.features.analysis.title')}
                </h3>
                <p className="text-gray-600">
                  {t('home.features.analysis.description')}
                </p>
              </div>

              {/* Feature 2 */}
              <div className="card text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  {t('home.features.matching.title')}
                </h3>
                <p className="text-gray-600">
                  {t('home.features.matching.description')}
                </p>
              </div>

              {/* Feature 3 */}
              <div className="card text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  {t('home.features.generation.title')}
                </h3>
                <p className="text-gray-600">
                  {t('home.features.generation.description')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-100 mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-gray-500">
            {t('footer.copyright')}
          </p>
        </div>
      </footer>
    </div>
  );
}
