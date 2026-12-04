import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter } from '../components/AppShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiUrl } from '../utils/apiUrl.ts';
import type { AuditEvent, ModerationReport, SessionUser } from '../types/readcircle.ts';
import { formatRelativeTime } from '../utils/format.ts';

interface SuspendedUserSummary {
  id: string;
  displayName: string;
  email: string;
  city: string;
}

export const ModerationPage: React.FC = () => {
  const { navigate, apiFetch, setSession, showToast } = useApp();

  const [requiresSetup, setRequiresSetup] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'queue' | 'audit'>('queue');
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [suspendedUsers, setSuspendedUsers] = useState<SuspendedUserSummary[]>([]);
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});

  const loadQueue = useCallback(async () => {
    try {
      const res = await apiFetch<{
        reports: ModerationReport[];
        auditEvents: AuditEvent[];
        suspendedUsers: SuspendedUserSummary[];
      }>('/api/moderation/queue');
      setReports(res.reports);
      setAuditEvents(res.auditEvents);
      setSuspendedUsers(res.suspendedUsers);
      const drafts: Record<string, string> = {};
      for (const r of res.reports) {
        drafts[r.id] = r.suggestedReason || 'Policy decision';
      }
      setReasonDrafts(drafts);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load moderation queue');
    }
  }, [apiFetch, showToast]);

  const checkAccess = useCallback(async () => {
    setCheckingAccess(true);
    try {
      const res = await apiFetch<{ requiresSetup: boolean; hasAccess: boolean }>(
        '/api/moderation/access-status'
      );
      setRequiresSetup(res.requiresSetup);
      setHasAccess(res.hasAccess);
      if (res.hasAccess) {
        await loadQueue();
      }
    } catch {
      setHasAccess(false);
    } finally {
      setCheckingAccess(false);
    }
  }, [apiFetch, loadQueue]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = requiresSetup ? '/api/moderation/claim-access' : '/api/moderation/unlock';
      const res = await apiFetch<{ token: string; user: SessionUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setSession(res.token, res.user);
      setHasAccess(true);
      setRequiresSetup(false);
      setPasscode('');
      showToast('Moderator access granted');
      // Load queue directly with new token
      const queueRes = await fetch(apiUrl('/api/moderation/queue'), {
        headers: { Authorization: `Bearer ${res.token}` },
      }).then((r) => r.json());
      setReports(queueRes.reports || []);
      setAuditEvents(queueRes.auditEvents || []);
      setSuspendedUsers(queueRes.suspendedUsers || []);
      const drafts: Record<string, string> = {};
      for (const r of queueRes.reports || []) {
        drafts[r.id] = r.suggestedReason || 'Policy decision';
      }
      setReasonDrafts(drafts);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authorization failed');
    }
  };

  const handleModAction = async (
    report: ModerationReport,
    decision: 'dismiss' | 'remove' | 'suspend'
  ) => {
    const reason = (reasonDrafts[report.id] || '').trim();
    if (!reason || reason.length < 3) {
      showToast('Enter a reason before recording moderation action');
      return;
    }
    try {
      await apiFetch(`/api/moderation/reports/${report.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason }),
      });
      const label =
        decision === 'dismiss'
          ? 'Dismissed report'
          : decision === 'remove'
            ? 'Removed content'
            : 'Suspended account (7d)';
      showToast(`${label} and recorded in audit log`);
      await loadQueue();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleRestoreUser = async (userId: string) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/restore`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Account restored after review' }),
      });
      showToast('Account restored');
      await loadQueue();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not restore account');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Moderator / Admin Header */}
      <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-lg shrink-0">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="flex items-center gap-gutter-sm whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  shield_person
                </span>
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface">
                ReadCircle Moderation
              </span>
            </button>
            <span className="hidden sm:inline font-label text-label-md text-light-secondary font-medium whitespace-nowrap">
              Platform Moderator
            </span>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary whitespace-nowrap"
            >
              Return to Reader App
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {checkingAccess ? (
          <div className="h-64 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
        ) : !hasAccess ? (
          <section className="max-w-md mx-auto w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {requiresSetup ? 'Claim Moderator Passcode' : 'Moderator Access Required'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {requiresSetup
                  ? 'Set a one-time moderator passcode (min 6 characters) to initialize protected moderation queue and audit controls.'
                  : 'Enter your moderator passcode to review reported content and audit records.'}
              </p>
            </div>
            <form onSubmit={handlePasscodeSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="mod-passcode" className="font-label text-label-md text-light-on-surface">
                  Moderator passcode
                </label>
                <input
                  id="mod-passcode"
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md focus:border-light-primary focus:outline-none"
                />
              </div>
              {authError && <p className="font-body text-body-sm text-light-error">{authError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
              >
                {requiresSetup ? 'Set passcode & open queue' : 'Unlock moderation queue'}
              </button>
            </form>
          </section>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-lg text-light-on-surface">
                  Reported Content Queue
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Review community reports, enforce spoiler &amp; safety rules, and record every action to the audit log.
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('queue')}
                  className={`px-4 py-2 rounded-full font-label text-label-lg tabular-nums whitespace-nowrap ${
                    activeTab === 'queue'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant'
                  }`}
                >
                  Pending Queue ({reports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className={`px-4 py-2 rounded-full font-label text-label-lg whitespace-nowrap ${
                    activeTab === 'audit'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant'
                  }`}
                >
                  Audit Log ({auditEvents.length})
                </button>
              </div>
            </div>

            {activeTab === 'queue' ? (
              <section className="flex flex-col gap-gutter-md">
                {reports.length === 0 ? (
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-headline-lg text-light-secondary" aria-hidden="true">
                      task_alt
                    </span>
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      Moderation queue is clear
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      All community reports have been reviewed and logged.
                    </p>
                  </div>
                ) : (
                  reports.map((report) => (
                    <article
                      key={report.id}
                      className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <span
                            className={`font-label text-label-md font-semibold ${
                              report.category === 'Unmarked Spoiler'
                                ? 'text-light-error'
                                : 'text-light-primary'
                            }`}
                          >
                            {report.category}
                          </span>
                          <span aria-hidden="true" className="text-light-outline">
                            ·
                          </span>
                          <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                            Report {report.code} · {report.reporterCount}{' '}
                            {report.reporterCount === 1 ? 'reporter' : 'reporters'} ·{' '}
                            {formatRelativeTime(report.createdAt)}
                          </span>
                        </div>
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          Target: {report.targetSummary}
                        </span>
                      </div>

                      <blockquote className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface">
                        {report.excerpt}
                      </blockquote>

                      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                        <input
                          type="text"
                          value={reasonDrafts[report.id] ?? ''}
                          onChange={(e) =>
                            setReasonDrafts((prev) => ({
                              ...prev,
                              [report.id]: e.target.value,
                            }))
                          }
                          aria-label={`Moderation reason for ${report.code}`}
                          className="flex-1 min-w-64 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm focus:border-light-primary focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <button
                            type="button"
                            onClick={() => handleModAction(report, 'dismiss')}
                            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:border-light-primary whitespace-nowrap"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModAction(report, 'remove')}
                            className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                          >
                            Remove content
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModAction(report, 'suspend')}
                            className="px-3 py-1.5 rounded bg-light-error text-light-on-error font-label text-label-md whitespace-nowrap"
                          >
                            Suspend user
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}

                {suspendedUsers.length > 0 && (
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm mt-gutter-md">
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      Suspended Accounts
                    </h2>
                    {suspendedUsers.map((su) => (
                      <div
                        key={su.id}
                        className="flex items-center justify-between gap-gutter-md p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant"
                      >
                        <div>
                          <p className="font-title text-title-md text-light-on-surface">
                            {su.displayName}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {su.email} · {su.city}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRestoreUser(su.id)}
                          className="px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-md text-light-on-surface hover:border-light-primary"
                        >
                          Restore account
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="p-3 font-label text-label-md text-light-on-surface-variant">
                        Timestamp
                      </th>
                      <th className="p-3 font-label text-label-md text-light-on-surface-variant">
                        Action
                      </th>
                      <th className="p-3 font-label text-label-md text-light-on-surface-variant">
                        Reason
                      </th>
                      <th className="p-3 font-label text-label-md text-light-on-surface-variant">
                        Actor
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {auditEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="p-3 font-mono text-mono-md text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {ev.timestamp}
                        </td>
                        <td className="p-3 font-label text-label-md text-light-on-surface">
                          {ev.action}
                        </td>
                        <td className="p-3 font-body text-body-sm text-light-on-surface-variant">
                          {ev.reason}
                        </td>
                        <td className="p-3 font-label text-label-md text-light-secondary">
                          {ev.actor}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
};
