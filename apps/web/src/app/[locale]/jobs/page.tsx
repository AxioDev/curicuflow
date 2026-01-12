'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  sourceUrl?: string;
  matchScore?: number;
  createdAt: string;
}

export default function JobsPage() {
  const t = useTranslations();
  const { locale } = useParams();
  const router = useRouter();
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [error, setError] = useState('');

  // Form state for adding new job
  const [showAddForm, setShowAddForm] = useState(false);
  const [newJob, setNewJob] = useState({
    title: '',
    company: '',
    location: '',
    description: '',
    sourceUrl: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/${locale}/login`);
    }
  }, [isLoading, isAuthenticated, router, locale]);

  // Fetch jobs when authenticated
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchJobs();
    }
  }, [isAuthenticated, token]);

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${API_URL}/jobs`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Locale': locale as string,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setJobs(data.data?.jobs || []);
      } else {
        const data = await response.json();
        setError(data.error?.message || (typeof data.error === 'string' ? data.error : t('common.error')));
      }
    } catch (err) {
      console.error('Fetch jobs error:', err);
      setError(t('errors.network'));
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Locale': locale as string,
        },
        body: JSON.stringify(newJob),
      });

      if (response.ok) {
        const data = await response.json();
        setJobs([data.data.job, ...jobs]);
        setNewJob({ title: '', company: '', location: '', description: '', sourceUrl: '' });
        setShowAddForm(false);
      } else {
        const data = await response.json();
        setError(data.error?.message || (typeof data.error === 'string' ? data.error : t('common.error')));
      }
    } catch (err) {
      console.error('Add job error:', err);
      setError(t('errors.network'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setJobs(jobs.filter(job => job.id !== jobId));
      }
    } catch (err) {
      console.error('Delete job error:', err);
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
              <Link href={`/${locale}/jobs`} className="text-blue-600 font-medium">
                {t('nav.jobs')}
              </Link>
              <Link href={`/${locale}/applications`} className="text-gray-600 hover:text-gray-900">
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
              {t('jobs.title')}
            </h1>
            <p className="text-gray-600 mt-2">{t('jobs.subtitle')}</p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="btn-primary"
            data-testid="add-job-button"
          >
            {showAddForm ? t('common.cancel') : t('jobs.add.title')}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm mb-6" data-testid="error-message">
            {error}
          </div>
        )}

        {/* Add Job Form */}
        {showAddForm && (
          <div className="card mb-8" data-testid="add-job-form">
            <h2 className="text-xl font-semibold mb-4">{t('jobs.add.title')}</h2>
            <form onSubmit={handleAddJob} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('jobs.add.fields.title')}
                </label>
                <input
                  type="text"
                  required
                  value={newJob.title}
                  onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                  className="input"
                  data-testid="job-title-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('jobs.add.fields.company')}
                </label>
                <input
                  type="text"
                  required
                  value={newJob.company}
                  onChange={(e) => setNewJob({ ...newJob, company: e.target.value })}
                  className="input"
                  data-testid="job-company-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('jobs.add.fields.location')}
                </label>
                <input
                  type="text"
                  value={newJob.location}
                  onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                  className="input"
                  data-testid="job-location-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('jobs.add.fields.description')}
                </label>
                <textarea
                  required
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  className="textarea h-32"
                  data-testid="job-description-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('jobs.add.fields.url')}
                </label>
                <input
                  type="url"
                  value={newJob.sourceUrl}
                  onChange={(e) => setNewJob({ ...newJob, sourceUrl: e.target.value })}
                  className="input"
                  data-testid="job-url-input"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full"
                data-testid="submit-job-button"
              >
                {isSubmitting ? t('common.loading') : t('jobs.add.button')}
              </button>
            </form>
          </div>
        )}

        {/* Jobs List */}
        {isLoadingJobs ? (
          <div className="text-center py-12 text-gray-600">
            {t('common.loading')}
          </div>
        ) : jobs.length === 0 ? (
          <div className="card text-center py-12" data-testid="empty-state">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('jobs.list.empty')}
            </h3>
            <p className="text-gray-600">
              {t('jobs.list.emptyDescription')}
            </p>
          </div>
        ) : (
          <div className="space-y-4" data-testid="jobs-list">
            {jobs.map((job) => (
              <div key={job.id} className="card" data-testid={`job-card-${job.id}`}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-gray-600">{job.company}</p>
                    {job.location && (
                      <p className="text-gray-500 text-sm">{job.location}</p>
                    )}
                    <p className="text-gray-600 mt-2 line-clamp-2">{job.description}</p>
                    {job.matchScore !== undefined && (
                      <div className="mt-2">
                        <span className="text-sm font-medium text-blue-600">
                          {t('jobs.match.score')}: {job.matchScore}%
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <Link
                      href={`/${locale}/applications?jobId=${job.id}`}
                      className="btn-primary text-sm"
                      data-testid={`apply-button-${job.id}`}
                    >
                      {t('applications.generate.title')}
                    </Link>
                    <button
                      onClick={() => handleDeleteJob(job.id)}
                      className="text-red-600 hover:text-red-800"
                      data-testid={`delete-button-${job.id}`}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
