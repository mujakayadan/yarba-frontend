import type {
  ApplicationPreferences,
  ApplyCredentialsStatus,
  Demographics,
  LogisticsPreferences,
  WorkEligibility,
} from '../types/application';
import type { Profile } from '../types/models';
import api from './api';

export type PersonalInformation = Profile['personal_information'];

export const getUserProfile = async (): Promise<Profile> => {
  const response = await api.get('/profiles/me');
  return response.data;
};

export const updateProfile = async (profileData: Partial<Profile>): Promise<Profile> => {
  const response = await api.patch('/profiles/me', profileData);
  return response.data;
};

export const updatePersonalInformation = async (
  personalInfo: Profile['personal_information']
): Promise<Profile> => {
  const response = await api.patch('/profiles/me/personal-information', personalInfo);
  return response.data;
};

export const updatePromptPreferences = async (
  promptPrefs: Partial<NonNullable<Profile['prompt_preferences']>>
): Promise<Profile> => {
  const response = await api.put('/profiles/me/preferences/prompt', promptPrefs);
  return response.data;
};

export const updateSystemPreferences = async (
  systemPrefs: Partial<NonNullable<Profile['system_preferences']>>
): Promise<Profile> => {
  const response = await api.put('/profiles/me/preferences/system', systemPrefs);
  return response.data;
};

export const updateLifeStory = async (lifeStory: string): Promise<Profile> => {
  const response = await api.patch('/profiles/me/life-story', { life_story: lifeStory });
  return response.data;
};

export const uploadProfilePicture = async (
  file: File
): Promise<{ profile_picture_key: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/profiles/me/profile-picture', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const deleteProfilePicture = async (): Promise<{ profile_picture_key: null }> => {
  const response = await api.delete('/profiles/me/profile-picture');
  return response.data;
};

export const uploadSignature = async (file: File): Promise<{ signature_key: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/profiles/me/signature', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const deleteSignature = async (): Promise<{ signature_key: null }> => {
  const response = await api.delete('/profiles/me/signature');
  return response.data;
};

export const getApplicationPreferences = async (): Promise<ApplicationPreferences> => {
  const response = await api.get('/profiles/me/application-preferences');
  return response.data;
};

export const updateApplicationPreferences = async (payload: {
  work_eligibility?: WorkEligibility;
  logistics?: LogisticsPreferences;
}): Promise<ApplicationPreferences> => {
  const response = await api.put('/profiles/me/application-preferences', payload);
  return response.data;
};

export const updateDemographicConsent = async (
  consented: boolean
): Promise<ApplicationPreferences> => {
  const response = await api.put('/profiles/me/application-preferences/consent', { consented });
  return response.data;
};

export const getDemographics = async (): Promise<Demographics> => {
  const response = await api.get('/profiles/me/application-preferences/demographics');
  return response.data;
};

export const updateDemographics = async (payload: Demographics): Promise<Demographics> => {
  const response = await api.put('/profiles/me/application-preferences/demographics', payload);
  return response.data;
};

export const deleteDemographics = async (): Promise<void> => {
  await api.delete('/profiles/me/application-preferences/demographics');
};

export const getApplyCredentialsStatus = async (): Promise<ApplyCredentialsStatus> => {
  const response = await api.get('/profiles/me/application-preferences/apply-credentials');
  return response.data;
};

export const updateApplyCredentials = async (password: string): Promise<void> => {
  await api.put('/profiles/me/application-preferences/apply-credentials', { password });
};

export const deleteApplyCredentials = async (): Promise<void> => {
  await api.delete('/profiles/me/application-preferences/apply-credentials');
};
