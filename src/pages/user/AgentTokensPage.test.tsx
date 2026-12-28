import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AgentTokensPage from './AgentTokensPage';

const mutateAsyncCreate = vi.fn();
const mutateAsyncRevoke = vi.fn();
const showSuccess = vi.fn();
const showError = vi.fn();

vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({ showSuccess, showError }),
}));

vi.mock('../../hooks/useApplications', () => ({
  useAgentTokens: () => ({
    data: [
      {
        id: 'tok-1',
        label: 'Existing Token',
        scopes: ['profiles:read', 'resumes:read'],
        is_active: true,
        expires_at: null,
        last_used_at: null,
        created_at: '2026-12-20T10:00:00Z',
      },
    ],
    isLoading: false,
    isError: false,
  }),
  useAgentTokenMutations: () => ({
    createMutation: { mutateAsync: mutateAsyncCreate, isPending: false },
    revokeMutation: { mutateAsync: mutateAsyncRevoke, isPending: false },
  }),
}));

describe('AgentTokensPage', () => {
  beforeEach(() => {
    mutateAsyncCreate.mockReset();
    mutateAsyncRevoke.mockReset();
    showSuccess.mockReset();
    showError.mockReset();
  });

  it('renders active tokens with Never expires badge and opens GitHub-style creation modal', async () => {
    mutateAsyncCreate.mockResolvedValue({
      id: 'tok-2',
      label: 'Cursor MCP',
      scopes: ['profiles:read', 'resumes:read', 'cover_letters:read', 'applications:read'],
      is_active: true,
      expires_at: null,
      last_used_at: null,
      created_at: '2026-12-22T10:00:00Z',
      raw_token: 'yarba_pat_test_secret_value',
    });

    render(
      <MemoryRouter>
        <AgentTokensPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Existing Token')).toBeTruthy();
    expect(screen.getByText('Never expires')).toBeTruthy();

    const openButton = screen.getByRole('button', { name: /generate new token/i });
    openButton.focus();
    fireEvent.click(openButton);

    const nameInput = screen.getByLabelText(/token name/i);
    fireEvent.change(nameInput, { target: { value: 'Cursor MCP' } });

    // Select "No expiration (Never)" from Expiration dropdown
    fireEvent.mouseDown(screen.getByLabelText(/expiration/i));
    fireEvent.click(screen.getByRole('option', { name: /no expiration \(never\)/i }));
    expect(screen.getByText(/tokens with no expiration remain valid/i)).toBeTruthy();

    // Click Read-only scope preset
    fireEvent.click(screen.getByRole('button', { name: 'Read-only' }));

    fireEvent.click(screen.getByRole('button', { name: /^generate token$/i }));

    await waitFor(() => {
      expect(mutateAsyncCreate).toHaveBeenCalledWith({
        label: 'Cursor MCP',
        scopes: ['profiles:read', 'resumes:read', 'cover_letters:read', 'applications:read'],
        expires_in_days: null,
      });
    });

    expect(await screen.findByText(/token generated: cursor mcp/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /copy ready mcp config/i })).toBeTruthy();
  });

  it('includes portfolios:write in Portfolio & Profile group and MCP Assistant / Full Automation presets', async () => {
    mutateAsyncCreate.mockResolvedValue({
      id: 'tok-3',
      label: 'Portfolio Sync Bot',
      scopes: [
        'profiles:read',
        'portfolios:write',
        'resumes:read',
        'resumes:write',
        'cover_letters:read',
        'cover_letters:write',
        'applications:read',
        'applications:write',
        'jobs:extract',
      ],
      is_active: true,
      expires_at: null,
      last_used_at: null,
      created_at: '2026-12-22T10:00:00Z',
      raw_token: 'yarba_pat_portfolio_sync',
    });

    render(
      <MemoryRouter>
        <AgentTokensPage />
      </MemoryRouter>
    );

    const openButton = screen.getByRole('button', { name: /generate new token/i });
    openButton.focus();
    fireEvent.click(openButton);

    expect(screen.getByText('Write portfolio entries')).toBeTruthy();
    expect(screen.getByText('portfolios:write')).toBeTruthy();

    const portfolioWriteCheckbox = screen.getByLabelText(
      'Write portfolio entries'
    ) as HTMLInputElement;
    // Selected by default under MCP Assistant preset
    expect(portfolioWriteCheckbox.checked).toBe(true);

    // Unchecked under Read-only preset
    fireEvent.click(screen.getByRole('button', { name: 'Read-only' }));
    expect(portfolioWriteCheckbox.checked).toBe(false);

    // Checked under Full Automation preset
    fireEvent.click(screen.getByRole('button', { name: 'Full Automation' }));
    expect(portfolioWriteCheckbox.checked).toBe(true);

    fireEvent.change(screen.getByLabelText(/token name/i), {
      target: { value: 'Portfolio Sync Bot' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^generate token$/i }));

    await waitFor(() => {
      expect(mutateAsyncCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          label: 'Portfolio Sync Bot',
          scopes: expect.arrayContaining(['portfolios:write']),
        })
      );
    });

    expect(await screen.findByText(/token generated: portfolio sync bot/i)).toBeTruthy();
  });
});
