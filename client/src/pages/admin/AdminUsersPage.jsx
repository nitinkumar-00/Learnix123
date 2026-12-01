import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { getApiErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import Pagination from '../../components/Pagination';
import ConfirmDialog from '../../components/ConfirmDialog';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';
import { formatDate } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', role: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listUsers({
        page: filters.page,
        limit: 15,
        search: filters.search.trim() || undefined,
        role: filters.role || undefined,
      });
      setUsers(res.users || []);
      setPagination(res.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUpdate = async (u, patch) => {
    setBusyId(u._id);
    try {
      await adminApi.updateUser(u._id, patch);
      showToast('User updated');
      await loadUsers();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Update failed'), 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteUser(deleteTarget._id);
      showToast('User deleted');
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Delete failed'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-medium text-slate-900">{u.name}</p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => {
        const isSelf = u._id === currentAdmin?.id;
        return (
          <select
            aria-label={`Role for ${u.email}`}
            disabled={busyId === u._id || isSelf}
            value={u.role}
            onChange={(e) => handleUpdate(u, { role: e.target.value })}
            className="px-2 py-1 border border-slate-300 rounded text-xs bg-white disabled:opacity-50"
          >
            <option value="student">student</option>
            <option value="admin">admin</option>
          </select>
        );
      },
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (u) => (
        <Badge variant={u.isActive ? 'success' : 'danger'}>
          {u.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (u) => <span className="text-xs">{formatDate(u.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => {
        const isSelf = u._id === currentAdmin?.id;
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyId === u._id || isSelf}
              onClick={() => handleUpdate(u, { isActive: !u.isActive })}
              className="px-2.5 py-1 text-xs font-medium border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50"
            >
              {u.isActive ? 'Deactivate' : 'Activate'}
            </button>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => setDeleteTarget(u)}
              aria-label={`Delete ${u.email}`}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-30"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
          placeholder="Search name or email..."
          className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
        />
        <select
          value={filters.role}
          onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value, page: 1 }))}
          className="px-3 py-2 bg-white border border-slate-300 rounded-md text-sm"
        >
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading users..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadUsers} />
      ) : (
        <>
          <Table columns={columns} data={users} emptyMessage="No users found." />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete User"
        message={`Permanently delete "${deleteTarget?.email}" and all their submissions, notes, resumes, and progress?`}
        confirmLabel="Delete User"
      />
    </div>
  );
}
