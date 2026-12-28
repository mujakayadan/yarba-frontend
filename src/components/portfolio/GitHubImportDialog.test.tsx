import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitHubImportResponse } from '../../services/portfolioService';
import { GitHubImportDialog } from './GitHubImportDialog';

const mockImportGitHubRepos = vi.fn();

vi.mock('../../services/portfolioService', () => ({
  importGitHubRepos: (...args: unknown[]) => mockImportGitHubRepos(...args),
}));

const sampleResponse: GitHubImportResponse = {
  login: 'octocat',
  applied_count: 0,
  candidates: [
    {
      source_key: 'github:octocat/yarba',
      title: 'yarba',
      subtitle: 'AI Resume Builder',
      period: '2025 – Present',
      url: 'https://github.com/octocat/yarba',
      meta: 'TypeScript · 42 stars',
      description: 'Resume builder',
      bullets: [
        'Engineered a FastAPI and React resume platform supporting automated LaTeX compilation.',
      ],
      already_exists: true,
      bullet_audit: {
        entry_index: 0,
        title: 'yarba',
        subtitle: 'AI Resume Builder',
        source_key: 'github:octocat/yarba',
        bullet_count: 1,
        score: 92,
        issues: [],
        bullets: [],
      },
    },
    {
      source_key: 'github:octocat/cli-tool',
      title: 'cli-tool',
      subtitle: 'Developer CLI',
      period: '2024',
      url: 'https://github.com/octocat/cli-tool',
      meta: 'Python · 15 stars',
      description: 'CLI utility',
      bullets: ['Built a Python CLI that validates OpenAPI specs across 12 microservices in CI.'],
      already_exists: false,
      bullet_audit: {
        entry_index: 1,
        title: 'cli-tool',
        subtitle: 'Developer CLI',
        source_key: 'github:octocat/cli-tool',
        bullet_count: 1,
        score: 88,
        issues: [],
        bullets: [],
      },
    },
  ],
};

describe('GitHubImportDialog', () => {
  beforeEach(() => {
    mockImportGitHubRepos.mockReset();
  });

  it('prefills GitHub handle, previews drafted repos with Update existing badge, and imports selected entries', async () => {
    mockImportGitHubRepos.mockResolvedValue(sampleResponse);
    const onImportSelected = vi.fn();
    const onClose = vi.fn();

    render(
      <GitHubImportDialog
        open
        onClose={onClose}
        defaultGithub="https://github.com/octocat"
        onImportSelected={onImportSelected}
      />
    );

    const input = screen.getByLabelText(/github username or url/i) as HTMLInputElement;
    expect(input.value).toBe('https://github.com/octocat');

    fireEvent.click(screen.getByRole('button', { name: /fetch repos/i }));

    await waitFor(() => {
      expect(mockImportGitHubRepos).toHaveBeenCalledWith({
        github_username_or_url: 'https://github.com/octocat',
        max_repos: 6,
        apply: false,
      });
    });

    expect(await screen.findByText('yarba')).toBeTruthy();
    expect(screen.getByText('Update existing')).toBeTruthy();
    expect(screen.getByText('cli-tool')).toBeTruthy();

    // Deselect yarba so only cli-tool is imported
    fireEvent.click(screen.getByLabelText('Select yarba'));

    fireEvent.click(screen.getByRole('button', { name: /import 1 project/i }));

    expect(onImportSelected).toHaveBeenCalledWith([sampleResponse.candidates[1]]);
    expect(onClose).toHaveBeenCalled();
  });
});
