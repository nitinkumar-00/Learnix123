import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import NotificationsPage from '../pages/NotificationsPage';
import { notificationsApi } from '../api/notifications.api';

const mockRefreshUnread = vi.fn();

vi.mock('../api/notifications.api', () => ({
  notificationsApi: {
    list: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../context/NotificationContext', () => ({
  useNotifications: () => ({
    unreadCount: 2,
    refreshUnreadCount: mockRefreshUnread,
  }),
}));

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

describe('Frontend – Notifications Read/Unread Behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays unread notifications, marks one read, toggles unread filter, and marks all read', async () => {
    const user = userEvent.setup();
    const items = [
      {
        _id: 'n1',
        type: 'daily_problem',
        title: 'Daily Problem: Two Sum',
        message: 'Solve today problem',
        link: '/problems/two-sum-indices',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      {
        _id: 'n2',
        type: 'learning_reminder',
        title: 'Daily Learning Reminder',
        message: 'Keep your 3-day streak!',
        link: '/daily-problem',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ];

    notificationsApi.list
      .mockResolvedValueOnce({
        notifications: items,
        unreadCount: 2,
        pagination: { page: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        notifications: [{ ...items[0], isRead: true }, items[1]],
        unreadCount: 1,
        pagination: { page: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        notifications: [items[1]],
        unreadCount: 1,
        pagination: { page: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        notifications: [],
        unreadCount: 0,
        pagination: { page: 1, totalPages: 1 },
      });

    notificationsApi.markRead.mockResolvedValue({ notification: { ...items[0], isRead: true } });
    notificationsApi.markAllRead.mockResolvedValue({ modifiedCount: 1 });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Daily Problem: Two Sum')).toBeInTheDocument();
    expect(screen.getByText('Unread (2)')).toBeInTheDocument();

    // Mark single notification read
    const markButtons = screen.getAllByRole('button', { name: /mark read/i });
    await user.click(markButtons[0]);

    await waitFor(() => {
      expect(notificationsApi.markRead).toHaveBeenCalledWith('n1');
      expect(mockRefreshUnread).toHaveBeenCalled();
    });

    // Switch to Unread filter
    await user.click(screen.getByRole('button', { name: /unread \(1\)/i }));
    await waitFor(() => {
      expect(notificationsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ unreadOnly: 'true' })
      );
    });

    // Mark all read
    await user.click(screen.getByRole('button', { name: /mark all read/i }));
    await waitFor(() => {
      expect(notificationsApi.markAllRead).toHaveBeenCalled();
    });
  });
});
