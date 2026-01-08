'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function ProfilePage() {
  const t = useTranslations();
  const { locale } = useParams();
  const [cvText, setCvText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const handleAnalyze = async () => {
    if (!cvText.trim()) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/profiles/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Locale': locale as string,
          'Authorization': `Bearer ${localStorage.getItem('apiKey') || ''}`,
        },
        body: JSON.stringify({ cvText }),
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysisResult(data.data);
      }
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href={`/${locale}`} className="text-2xl font-bold text-blue-600">
                {t('common.appName')}
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href={`/${locale}/profile`} className="text-blue-600 font-medium">
                {t('nav.profile')}
              </Link>
              <Link href={`/${locale}/jobs`} className="text-gray-600 hover:text-gray-900">
                {t('nav.jobs')}
              </Link>
              <Link href={`/${locale}/applications`} className="text-gray-600 hover:text-gray-900">
                {t('nav.applications')}
              </Link>
            </div>
          </div>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t('profile.title')}</h1>
          <p className="text-gray-600 mt-2">{t('profile.subtitle')}</p>
        </div>

        {!analysisResult ? (
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">{t('profile.upload.title')}</h2>
            <p className="text-gray-600 mb-4">{t('profile.upload.paste')}</p>
            <textarea
              className="textarea h-64 mb-4"
              placeholder={locale === 'fr'
                ? "Collez le contenu de votre CV ici..."
                : "Paste your CV content here..."}
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
            />
            <button
              className="btn-primary w-full"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !cvText.trim()}
            >
              {isAnalyzing ? t('profile.analysis.title') : t('common.submit')}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-green-600">
                  {t('profile.analysis.complete')}
                </h2>
                <button
                  className="btn-secondary text-sm"
                  onClick={() => {
                    setAnalysisResult(null);
                    setCvText('');
                  }}
                >
                  {t('common.edit')}
                </button>
              </div>
            </div>

            {/* Skills */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">{t('profile.analysis.skills')}</h3>
              <div className="flex flex-wrap gap-2">
                {analysisResult.skills?.map((skill: any, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Strengths */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">{t('profile.analysis.strengths')}</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-600">
                {analysisResult.strongPoints?.map((point: string, index: number) => (
                  <li key={index}>{point}</li>
                ))}
              </ul>
            </div>

            {/* Next steps */}
            <div className="flex gap-4">
              <Link href={`/${locale}/jobs`} className="btn-primary flex-1 text-center">
                {t('nav.jobs')}
              </Link>
              <Link href={`/${locale}/applications`} className="btn-secondary flex-1 text-center">
                {t('nav.applications')}
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
