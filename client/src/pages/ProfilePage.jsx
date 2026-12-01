import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { profileApi } from '../api/profile.api';
import { authApi } from '../api/auth.api';
import { getApiErrorMessage, getApiFieldErrors } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import Card from '../components/Card';
import FormField from '../components/FormField';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { validatePassword } from '../utils/validators';

export default function ProfilePage() {
  const { updateUserState, saveSession } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('personal'); // personal | education | skills | summary | security
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [summary, setSummary] = useState(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    college: '',
    branch: '',
    year: '',
    rollNumber: '',
    bio: '',
    targetRole: '',
    currentLevel: '',
    education: [],
    skills: [],
    links: { github: '', linkedin: '', portfolio: '' },
  });
  const [newSkill, setNewSkill] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [changingPw, setChangingPw] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await profileApi.summary();
      const { user, profile, summary: sum } = data;
      setSummary(sum);
      setForm({
        name: user?.name || '',
        email: user?.email || '',
        phone: profile?.phone || '',
        college: profile?.college || '',
        branch: profile?.branch || '',
        year: profile?.year || '',
        rollNumber: profile?.rollNumber || '',
        bio: profile?.bio || '',
        targetRole: profile?.targetRole || '',
        currentLevel: profile?.currentLevel || '',
        education: profile?.education || [],
        skills: profile?.skills || [],
        links: {
          github: profile?.links?.github || '',
          linkedin: profile?.links?.linkedin || '',
          portfolio: profile?.links?.portfolio || '',
        },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      const res = await profileApi.update(form);
      updateUserState(res.user);
      showToast('Profile saved successfully');
      await loadProfile();
    } catch (err) {
      setFieldErrors(getApiFieldErrors(err));
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const addEducation = () => {
    setForm((p) => ({
      ...p,
      education: [
        ...p.education,
        { degree: '', institution: '', startYear: 2022, endYear: 2026, grade: '' },
      ],
    }));
  };

  const updateEducation = (idx, key, val) => {
    setForm((p) => {
      const copy = [...p.education];
      copy[idx] = { ...copy[idx], [key]: val };
      return { ...p, education: copy };
    });
  };

  const removeEducation = (idx) => {
    setForm((p) => ({
      ...p,
      education: p.education.filter((_, i) => i !== idx),
    }));
  };

  const addSkillTag = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!form.skills.includes(trimmed)) {
      setForm((p) => ({ ...p, skills: [...p.skills, trimmed] }));
    }
    setNewSkill('');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!pwForm.currentPassword) errs.currentPassword = 'Current password is required';
    const newErr = validatePassword(pwForm.newPassword);
    if (newErr) errs.newPassword = newErr;
    if (Object.keys(errs).length > 0) {
      setPwErrors(errs);
      return;
    }

    setChangingPw(true);
    setPwErrors({});
    try {
      const res = await authApi.changePassword(pwForm);
      saveSession(res.token, res.user);
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Password updated successfully');
    } catch (err) {
      setPwErrors(getApiFieldErrors(err));
      showToast(getApiErrorMessage(err, 'Could not change password'), 'error');
    } finally {
      setChangingPw(false);
    }
  };

  if (loading) return <Loader label="Loading profile..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadProfile} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          ['personal', 'Personal & Academic'],
          ['education', 'Education'],
          ['skills', 'Skills & Links'],
          ['summary', 'Activity & Progress'],
          ['security', 'Security'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-md text-sm font-medium ${
              tab === key
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'summary' ? (
        <Card title="Learning & Activity Summary">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="p-4 border border-slate-200 rounded-md">
              <p className="text-xs text-slate-500">DSA Topics</p>
              <p className="text-xl font-bold text-slate-900">
                {summary?.completedDsaTopics}/{summary?.totalDsaTopics} ({summary?.dsaPercent}%)
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded-md">
              <p className="text-xs text-slate-500">Problems Solved</p>
              <p className="text-xl font-bold text-slate-900">{summary?.solvedProblems}</p>
            </div>
            <div className="p-4 border border-slate-200 rounded-md">
              <p className="text-xs text-slate-500">Roadmaps Progress</p>
              <p className="text-xl font-bold text-slate-900">{summary?.roadmapPercent}%</p>
            </div>
            <div className="p-4 border border-slate-200 rounded-md">
              <p className="text-xs text-slate-500">Current Streak / XP</p>
              <p className="text-xl font-bold text-slate-900">
                {summary?.currentStreak}d • {summary?.totalXp} XP
              </p>
            </div>
          </div>
        </Card>
      ) : tab === 'security' ? (
        <Card title="Change Password">
          <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
            <FormField
              label="Current Password"
              htmlFor="cur-pw"
              error={pwErrors.currentPassword}
              required
            >
              <input
                id="cur-pw"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <FormField
              label="New Password"
              htmlFor="new-pw"
              error={pwErrors.newPassword}
              hint="Minimum 8 characters with letters and numbers"
              required
            >
              <input
                id="new-pw"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </FormField>
            <button
              type="submit"
              disabled={changingPw}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {changingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </Card>
      ) : (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {tab === 'personal' && (
            <Card title="Personal & Academic Details">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Full Name" htmlFor="prof-name" error={fieldErrors.name} required>
                  <input
                    id="prof-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
                <FormField label="Email" htmlFor="prof-email" error={fieldErrors.email} required>
                  <input
                    id="prof-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
                <FormField label="Phone" htmlFor="prof-phone" error={fieldErrors.phone}>
                  <input
                    id="prof-phone"
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
                <FormField label="College / University" htmlFor="prof-college">
                  <input
                    id="prof-college"
                    type="text"
                    value={form.college}
                    onChange={(e) => setForm((p) => ({ ...p, college: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
                <FormField label="Branch / Department" htmlFor="prof-branch">
                  <input
                    id="prof-branch"
                    type="text"
                    value={form.branch}
                    onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                    placeholder="Computer Science & Engineering"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Year" htmlFor="prof-year">
                    <input
                      id="prof-year"
                      type="text"
                      value={form.year}
                      onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                      placeholder="4th Year"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </FormField>
                  <FormField label="Roll Number" htmlFor="prof-roll">
                    <input
                      id="prof-roll"
                      type="text"
                      value={form.rollNumber}
                      onChange={(e) => setForm((p) => ({ ...p, rollNumber: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </FormField>
                </div>
                <FormField label="Target Career Role" htmlFor="prof-role">
                  <select
                    id="prof-role"
                    value={form.targetRole}
                    onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option value="">Not selected</option>
                    <option value="Web Developer">Web Developer</option>
                    <option value="Software Engineer/SDE">Software Engineer/SDE</option>
                    <option value="Data/Backend">Data/Backend</option>
                  </select>
                </FormField>
                <FormField label="Current Experience Level" htmlFor="prof-level">
                  <select
                    id="prof-level"
                    value={form.currentLevel}
                    onChange={(e) => setForm((p) => ({ ...p, currentLevel: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option value="">Not selected</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </FormField>
              </div>
              <div className="mt-4">
                <FormField label="Bio" htmlFor="prof-bio">
                  <textarea
                    id="prof-bio"
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </FormField>
              </div>
            </Card>
          )}

          {tab === 'education' && (
            <Card
              title="Education History"
              action={
                <button
                  type="button"
                  onClick={addEducation}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Entry</span>
                </button>
              }
            >
              {form.education.length === 0 ? (
                <p className="text-sm text-slate-500">No education records added yet.</p>
              ) : (
                <div className="space-y-4">
                  {form.education.map((edu, idx) => (
                    <div key={idx} className="p-4 border border-slate-200 rounded-md space-y-3 bg-slate-50">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField label="Degree" required>
                          <input
                            type="text"
                            value={edu.degree}
                            onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                            placeholder="B.Tech CSE"
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
                          />
                        </FormField>
                        <FormField label="Institution" required>
                          <input
                            type="text"
                            value={edu.institution}
                            onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
                          />
                        </FormField>
                      </div>
                      <div className="grid grid-cols-3 gap-3 items-end">
                        <FormField label="Start Year">
                          <input
                            type="number"
                            value={edu.startYear || ''}
                            onChange={(e) => updateEducation(idx, 'startYear', Number(e.target.value))}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
                          />
                        </FormField>
                        <FormField label="End Year">
                          <input
                            type="number"
                            value={edu.endYear || ''}
                            onChange={(e) => updateEducation(idx, 'endYear', Number(e.target.value))}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
                          />
                        </FormField>
                        <div className="flex gap-2 items-end">
                          <div className="flex-1">
                            <FormField label="CGPA / %">
                              <input
                                type="text"
                                value={edu.grade || ''}
                                onChange={(e) => updateEducation(idx, 'grade', e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
                              />
                            </FormField>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeEducation(idx)}
                            className="p-2 text-red-600 border border-red-200 bg-white rounded-md hover:bg-red-50"
                            aria-label="Remove education row"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'skills' && (
            <Card title="Profile Skills & Portfolio Links">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Skills</label>
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkillTag();
                        }
                      }}
                      placeholder="Add a skill (e.g., React, Python, MongoDB)"
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                    <button
                      type="button"
                      onClick={addSkillTag}
                      className="px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-md hover:bg-slate-900"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {form.skills.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({ ...p, skills: p.skills.filter((item) => item !== s) }))
                          }
                          className="text-blue-500 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField label="GitHub URL" error={fieldErrors['links.github']}>
                    <input
                      type="url"
                      value={form.links.github}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, links: { ...p.links, github: e.target.value } }))
                      }
                      placeholder="https://github.com/username"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </FormField>
                  <FormField label="LinkedIn URL" error={fieldErrors['links.linkedin']}>
                    <input
                      type="url"
                      value={form.links.linkedin}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, links: { ...p.links, linkedin: e.target.value } }))
                      }
                      placeholder="https://linkedin.com/in/username"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </FormField>
                  <FormField label="Portfolio URL" error={fieldErrors['links.portfolio']}>
                    <input
                      type="url"
                      value={form.links.portfolio}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, links: { ...p.links, portfolio: e.target.value } }))
                      }
                      placeholder="https://portfolio.dev"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                    />
                  </FormField>
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
