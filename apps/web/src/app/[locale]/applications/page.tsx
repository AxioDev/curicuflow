'use client';

import { useState, useEffect, Suspense } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  status: 'draft' | 'generated' | 'sent' | 'interview' | 'rejected' | 'accepted';
  generatedCv?: string;
  generatedCoverLetter?: string;
  createdAt: string;
  updatedAt: string;
}

interface Job {
  id: string;
  title: string;
  company: string;
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-800',
  generated: 'bg-blue-100 text-blue-800',
  sent: 'bg-yellow-100 text-yellow-800',
  interview: 'bg-purple-100 text-purple-800',
  rejected: 'bg-red-100 text-red-800',
  accepted: 'bg-green-100 text-green-800',
};

function ApplicationsContent() {
  const t = useTranslations();
  const { locale } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState('');

  // Form state for generating application
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState(searchParams.get('jobId') || '');
  const [generateCv, setGenerateCv] = useState(true);
  const [generateCoverLetter, setGenerateCoverLetter] = useState(true);
  const [customInstructions, setCustomInstructions] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/${locale}/login`);
    }
  }, [isLoading, isAuthenticated, router, locale]);

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchData();
    }
  }, [isAuthenticated, token]);

  // Show generate form if jobId is in URL
  useEffect(() => {
    if (searchParams.get('jobId')) {
      setShowGenerateForm(true);
    }
  }, [searchParams]);

  const fetchData = async () => {
    try {
      const [applicationsRes, jobsRes] = await Promise.all([
        fetch(`${API_URL}/applications`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'X-Locale': locale as string,
          },
        }),
        fetch(`${API_URL}/jobs`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'X-Locale': locale as string,
          },
        }),
      ]);

      if (applicationsRes.ok) {
        const data = await applicationsRes.json();
        setApplications(data.data?.applications || []);
      }

      if (jobsRes.ok) {
        const data = await jobsRes.json();
        setJobs(data.data?.jobs || []);
      }
    } catch (err) {
      console.error('Fetch data error:', err);
      setError(t('errors.network'));
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId) return;

    setIsGenerating(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/applications/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Locale': locale as string,
        },
        body: JSON.stringify({
          jobId: selectedJobId,
          generateCv,
          generateCoverLetter,
          customInstructions: customInstructions || undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setApplications([data.data.application, ...applications]);
        setShowGenerateForm(false);
        setSelectedJobId('');
        setCustomInstructions('');
      } else {
        const data = await response.json();
        setError(data.error?.message || (typeof data.error === 'string' ? data.error : t('common.error')));
      }
    } catch (err) {
      console.error('Generate error:', err);
      setError(t('errors.network'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateStatus = async (applicationId: string, newStatus: string) => {
    try {
      const response = await fetch(`${API_URL}/applications/${applicationId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        setApplications(applications.map(app =>
          app.id === applicationId ? { ...app, status: newStatus as Application['status'] } : app
        ));
      }
    } catch (err) {
      console.error('Update status error:', err);
    }
  };

  const handleDelete = async (applicationId: string) => {
    try {
      const response = await fetch(`${API_URL}/applications/${applicationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setApplications(applications.filter(app => app.id !== applicationId));
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!isAuthenticated) {
    return null;
  }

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
              <Link href={`/${locale}/profile`} className="text-gray-600 hover:text-gray-900">
                {t('nav.profile')}
              </Link>
              <Link href={`/${locale}/jobs`} className="text-gray-600 hover:text-gray-900">
                {t('nav.jobs')}
              </Link>
              <Link href={`/${locale}/applications`} className="text-blue-600 font-medium">
                {t('nav.applications')}
              </Link>
              <span className="text-gray-500 text-sm" data-testid="user-info">
                {user?.name || user?.email}
              </span>
              <button
                onClick={logout}
                className="text-gray-600 hover:text-gray-900"
                data-testid="logout-button"
              >
                {t('nav.logout')}
              </button>
            </div>
          </div>
        </nav>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="page-title">
              {t('applications.title')}
            </h1>
            <p className="text-gray-600 mt-2">{t('applications.subtitle')}</p>
          </div>
          <button
            onClick={() => setShowGenerateForm(!showGenerateForm)}
            className="btn-primary"
            data-testid="generate-button"
          >
            {showGenerateForm ? t('common.cancel') : t('applications.generate.title')}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm mb-6" data-testid="error-message">
            {error}
          </div>
        )}

        {/* Generate Application Form */}
        {showGenerateForm && (
          <div className="card mb-8" data-testid="generate-form">
            <h2 className="text-xl font-semibold mb-4">{t('applications.generate.title')}</h2>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('applications.generate.selectJob')}
                </label>
                <select
                  required
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="input"
                  data-testid="job-select"
                >
                  <option value="">--</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} - {job.company}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('applications.generate.documents')}
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={generateCv}
                      onChange={(e) => setGenerateCv(e.target.checked)}
                      className="mr-2"
                      data-testid="generate-cv-checkbox"
                    />
                    {t('applications.generate.cv')}
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={generateCoverLetter}
                      onChange={(e) => setGenerateCoverLetter(e.target.checked)}
                      className="mr-2"
                      data-testid="generate-cover-letter-checkbox"
                    />
                    {t('applications.generate.coverLetter')}
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('applications.generate.instructions')}
                </label>
                <textarea
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="textarea h-24"
                  placeholder={locale === 'fr'
                    ? "Ex: Mettez en avant mon expérience en management..."
                    : "Ex: Emphasize my management experience..."}
                  data-testid="instructions-textarea"
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating || !selectedJobId || (!generateCv && !generateCoverLetter)}
                className="btn-primary w-full"
                data-testid="submit-generate-button"
              >
                {isGenerating ? t('common.loading') : t('applications.generate.button')}
              </button>
            </form>
          </div>
        )}

        {/* Applications List */}
        {isLoadingData ? (
          <div className="text-center py-12 text-gray-600">
            {t('common.loading')}
          </div>
        ) : applications.length === 0 ? (
          <div className="card text-center py-12" data-testid="empty-state">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('applications.empty.title')}
            </h3>
            <p className="text-gray-600 mb-4">
              {t('applications.empty.description')}
            </p>
            <Link href={`/${locale}/jobs`} className="btn-primary inline-block">
              {t('nav.jobs')}
            </Link>
          </div>
        ) : (
          <div className="space-y-4" data-testid="applications-list">
            {applications.map((app) => (
              <div key={app.id} className="card" data-testid={`application-card-${app.id}`}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{app.jobTitle}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[app.status]}`}>
                        {t(`applications.status.${app.status}`)}
                      </span>
                    </div>
                    <p className="text-gray-600">{app.company}</p>
                    <p className="text-gray-500 text-sm mt-1">
                      {new Date(app.createdAt).toLocaleDateString(locale as string)}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <select
                      value={app.status}
                      onChange={(e) => handleUpdateStatus(app.id, e.target.value)}
                      className="input text-sm py-1"
                      data-testid={`status-select-${app.id}`}
                    >
                      <option value="draft">{t('applications.status.draft')}</option>
                      <option value="generated">{t('applications.status.generated')}</option>
                      <option value="sent">{t('applications.status.sent')}</option>
                      <option value="interview">{t('applications.status.interview')}</option>
                      <option value="rejected">{t('applications.status.rejected')}</option>
                      <option value="accepted">{t('applications.status.accepted')}</option>
                    </select>
                    <button
                      onClick={() => handleDelete(app.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                      data-testid={`delete-button-${app.id}`}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </div>

                {/* Show generated content preview */}
                {app.generatedCoverLetter && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      {t('applications.generate.coverLetter')}
                    </h4>
                    <p className="text-gray-600 text-sm line-clamp-3">
                      {app.generatedCoverLetter}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function ApplicationsPage() {
  const t = useTranslations();

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">{t('common.loading')}</div>
      </div>
    }>
      <ApplicationsContent />
    </Suspense>
  );
}
