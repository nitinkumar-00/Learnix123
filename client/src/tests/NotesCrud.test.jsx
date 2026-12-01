import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotesPage from '../pages/NotesPage';
import { notesApi } from '../api/notes.api';

vi.mock('../api/notes.api', () => ({
  notesApi: {
    list: vi.fn(),
    subjects: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

describe('Frontend – Notes CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesApi.subjects.mockResolvedValue({ subjects: [{ subject: 'DSA', count: 1 }] });
  });

  it('lists notes, creates a note, edits it, and deletes it via confirm dialog', async () => {
    const user = userEvent.setup();
    const initialNote = {
      _id: 'note-1',
      title: 'Binary Trees Notes',
      subject: 'DSA',
      topic: 'Trees',
      category: 'Revision',
      tags: ['trees'],
      content: 'Inorder traversal of BST yields sorted order.',
      isPinned: false,
      updatedAt: new Date().toISOString(),
    };

    notesApi.list
      .mockResolvedValueOnce({ notes: [initialNote], pagination: { page: 1, totalPages: 1 } })
      .mockResolvedValueOnce({
        notes: [
          initialNote,
          {
            _id: 'note-2',
            title: 'DBMS Normalization',
            subject: 'DBMS',
            topic: 'BCNF',
            category: 'Lecture',
            tags: ['sql'],
            content: 'Eliminate transitive dependencies.',
            isPinned: false,
            updatedAt: new Date().toISOString(),
          },
        ],
        pagination: { page: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        notes: [{ ...initialNote, title: 'Binary Trees Updated' }],
        pagination: { page: 1, totalPages: 1 },
      })
      .mockResolvedValue({ notes: [], pagination: { page: 1, totalPages: 1 } });

    notesApi.create.mockResolvedValue({ note: { _id: 'note-2' } });
    notesApi.update.mockResolvedValue({ note: { ...initialNote, title: 'Binary Trees Updated' } });
    notesApi.remove.mockResolvedValue({ success: true });

    render(<NotesPage />);

    // Initial note rendered
    expect(await screen.findByText('Binary Trees Notes')).toBeInTheDocument();

    // Create note
    await user.click(screen.getByRole('button', { name: /new note/i }));
    await user.type(screen.getByLabelText(/^title/i), 'DBMS Normalization');
    await user.type(screen.getByLabelText(/^subject/i), 'DBMS');
    await user.type(screen.getByLabelText(/^content/i), 'Eliminate transitive dependencies.');
    await user.click(screen.getByRole('button', { name: /create note/i }));

    await waitFor(() => {
      expect(notesApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'DBMS Normalization',
          subject: 'DBMS',
          content: 'Eliminate transitive dependencies.',
        })
      );
    });
    expect(await screen.findByText('DBMS Normalization')).toBeInTheDocument();

    // Edit note
    const editButtons = screen.getAllByRole('button', { name: /edit note/i });
    await user.click(editButtons[0]);
    const titleInput = screen.getByLabelText(/^title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Binary Trees Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(notesApi.update).toHaveBeenCalledWith(
        'note-1',
        expect.objectContaining({ title: 'Binary Trees Updated' })
      );
    });

    // Delete note with confirmation dialog
    const deleteButtons = screen.getAllByRole('button', { name: /delete note/i });
    await user.click(deleteButtons[0]);
    expect(screen.getByText(/delete note/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(notesApi.remove).toHaveBeenCalledWith('note-1');
    });
  });
});
