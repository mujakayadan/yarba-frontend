import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PersonalInfoSetupPage from './PersonalInfoSetupPage';

const mocks = vi.hoisted(() => ({
  user: {
    id: 'user-1',
    email: 'ada@example.com',
    full_name: 'Ada Lovelace',
    username: 'ada',
  },
  profile: {
    _id: 'prof-1',
    user_id: 'user-1',
    personal_information: {
      full_name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '',
      address: '',
      website: '',
      linkedin: '',
      github: '',
    },
    profile_picture_key: null,
  },
  updateProfile: vi.fn(),
  updateUserSetupProgress: vi.fn(),
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mocks.user,
    updateProfile: mocks.updateProfile,
    updateUserSetupProgress: mocks.updateUserSetupProgress,
  }),
}));

vi.mock('../../../hooks/useUserProfile', () => ({
  useUserProfile: () => ({
    data: mocks.profile,
    isLoading: false,
  }),
  useProfileMutations: () => ({
    uploadPicture: { isPending: false, mutateAsync: vi.fn() },
    deletePicture: { isPending: false, mutateAsync: vi.fn() },
  }),
}));

vi.mock('../../../providers/QueryProvider', () => ({
  queryClient: { invalidateQueries: vi.fn() },
}));

describe('PersonalInfoSetupPage', () => {
  beforeEach(() => {
    mocks.user = {
      id: 'user-1',
      email: 'ada@example.com',
      full_name: 'Ada Lovelace',
      username: 'ada',
    };
    mocks.profile = {
      _id: 'prof-1',
      user_id: 'user-1',
      personal_information: {
        full_name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone: '',
        address: '',
        website: '',
        linkedin: '',
        github: '',
      },
      profile_picture_key: null,
    };
  });

  it('preserves unsaved LinkedIn and GitHub URLs when profile or user refetches', () => {
    const { rerender } = render(
      <MemoryRouter>
        <PersonalInfoSetupPage />
      </MemoryRouter>
    );

    const linkedinInput = screen.getByLabelText(/linkedin profile url/i);
    const githubInput = screen.getByLabelText(/github profile url/i);

    fireEvent.change(linkedinInput, {
      target: { name: 'linkedin', value: 'https://linkedin.com/in/adalovelace' },
    });
    fireEvent.change(githubInput, {
      target: { name: 'github', value: 'https://github.com/adalovelace' },
    });

    // Simulate a background refetch returning fresh user and profile object references
    mocks.user = { ...mocks.user };
    mocks.profile = {
      ...mocks.profile,
      personal_information: { ...mocks.profile.personal_information },
    };

    rerender(
      <MemoryRouter>
        <PersonalInfoSetupPage />
      </MemoryRouter>
    );

    expect(linkedinInput).toHaveValue('https://linkedin.com/in/adalovelace');
    expect(githubInput).toHaveValue('https://github.com/adalovelace');
  });
});
