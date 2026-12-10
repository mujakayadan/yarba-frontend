import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PORTFOLIO_VIEW_TAB_ITEMS } from '../components/portfolio/view/portfolioViewTabs';
import { useToast } from '../contexts/ToastContext';
import type { Portfolio } from '../types/models';
import type {
  AwardFormItem,
  CareerSummaryFormState,
  CertificationFormItem,
  EducationFormItem,
  ProjectFormItem,
  PublicationFormItem,
  SkillCategoryForm,
  WorkExperienceFormItem,
} from '../types/portfolioEdit';
import { sortByDateDesc } from '../utils/dateSort';
import { createDebugger } from '../utils/debug';
import { extractApiErrorMessage, mapPortfolioToEditForm } from '../utils/portfolioEditMappers';
import { parseTabIndex, tabSearchParam } from '../utils/tabUrl';
import { hasWorkExperienceDateErrors } from '../utils/workExperienceDates';
import { useDeferredTabs } from './useDeferredTabs';
import { usePortfolioMutations, useUserPortfolio } from './usePortfolio';

const debug = createDebugger('PortfolioEditForm');

export const usePortfolioEditForm = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showSuccess, showError } = useToast();
  const initialTab = parseTabIndex(searchParams.get('tab'), PORTFOLIO_VIEW_TAB_ITEMS.length - 1);
  const { tabValue, renderedTab, isTabPending, handleTabChange, setTabValue, setRenderedTab } =
    useDeferredTabs(initialTab);
  const tabParam = searchParams.get('tab');

  useEffect(() => {
    if (tabParam === null) return;
    const nextTab = parseTabIndex(tabParam, PORTFOLIO_VIEW_TAB_ITEMS.length - 1);
    setTabValue(nextTab);
    setRenderedTab(nextTab);
  }, [tabParam, setTabValue, setRenderedTab]);
  const { data: portfolio, isLoading, isError, error: queryError } = useUserPortfolio();
  const portfolioId = portfolio?._id;
  const mutations = usePortfolioMutations(portfolioId);

  const [formSeeded, setFormSeeded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [skills, setSkills] = useState<SkillCategoryForm[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);

  const [careerSummary, setCareerSummary] = useState<CareerSummaryFormState>({
    job_titles: [],
    years_of_experience: '',
    default_summary: '',
  });
  const [newJobTitle, setNewJobTitle] = useState('');
  const [jobTitleDialogOpen, setJobTitleDialogOpen] = useState(false);

  const [workExperience, setWorkExperience] = useState<WorkExperienceFormItem[]>([]);
  const [newResponsibility, setNewResponsibility] = useState<Record<number, string>>({});

  const [education, setEducation] = useState<EducationFormItem[]>([]);
  const [newCourse, setNewCourse] = useState('');

  const [projects, setProjects] = useState<ProjectFormItem[]>([]);
  const [newBulletPoint, setNewBulletPoint] = useState('');

  const [awards, setAwards] = useState<AwardFormItem[]>([]);
  const [publications, setPublications] = useState<PublicationFormItem[]>([]);
  const [certifications, setCertifications] = useState<CertificationFormItem[]>([]);

  const applyFormState = useCallback((portfolioData: Portfolio) => {
    const form = mapPortfolioToEditForm(portfolioData);
    setSkills(form.skills);
    setCareerSummary(form.careerSummary);
    setWorkExperience(form.workExperience);
    setEducation(form.education);
    setProjects(form.projects);
    setAwards(form.awards);
    setPublications(form.publications);
    setCertifications(form.certifications);
  }, []);

  const syncSavedTabState = useCallback((savedTab: number, updatedPortfolio: Portfolio) => {
    const mapped = mapPortfolioToEditForm(updatedPortfolio);
    switch (savedTab) {
      case 0:
        setCareerSummary(mapped.careerSummary);
        break;
      case 1:
        setSkills(mapped.skills);
        break;
      case 2:
        setWorkExperience(mapped.workExperience);
        break;
      case 3:
        setEducation(mapped.education);
        break;
      case 4:
        setProjects(mapped.projects);
        break;
      case 5:
        setCertifications(mapped.certifications);
        break;
      case 6:
        setAwards(mapped.awards);
        break;
      case 7:
        setPublications(mapped.publications);
        break;
      default:
        break;
    }
  }, []);

  useEffect(() => {
    if (portfolio && !formSeeded) {
      applyFormState(portfolio);
      setFormSeeded(true);
    }
  }, [portfolio, formSeeded, applyFormState]);

  useEffect(() => {
    if (isError && queryError) {
      setError(
        extractApiErrorMessage(queryError, 'Failed to load portfolio. Please try again later.')
      );
    }
  }, [isError, queryError]);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) {
      return;
    }

    setSkills((prevSkills) =>
      prevSkills.map((category, index) =>
        index === selectedCategoryIndex && !category.skills.includes(trimmed)
          ? { ...category, skills: [...category.skills, trimmed] }
          : category
      )
    );

    setNewSkill('');
  };

  const handleDeleteSkill = (categoryIndex: number, skillIndex: number) => {
    setSkills((prevSkills) =>
      prevSkills.map((category, index) =>
        index === categoryIndex
          ? { ...category, skills: category.skills.filter((_, index) => index !== skillIndex) }
          : category
      )
    );
  };

  const handleAddCategory = () => {
    if (!newCategory.trim()) {
      return;
    }

    setSkills((prev) => [...prev, { category: newCategory.trim(), skills: [] }]);
    setNewCategory('');
  };

  const handleDeleteCategory = (categoryIndex: number) => {
    setSkills((prev) => prev.filter((_, index) => index !== categoryIndex));
    setSelectedCategoryIndex((current) => {
      if (current >= categoryIndex && current > 0) {
        return current - 1;
      }
      return current;
    });
  };

  const handleDeleteJobTitle = (index: number) => {
    const updatedTitles = [...careerSummary.job_titles];
    const titleToRemove = updatedTitles[index];
    updatedTitles.splice(index, 1);

    setCareerSummary({
      ...careerSummary,
      job_titles: updatedTitles,
      default_job_title:
        careerSummary.default_job_title === titleToRemove
          ? updatedTitles.length > 0
            ? updatedTitles[0]
            : undefined
          : careerSummary.default_job_title,
    });
  };

  const handleSave = async () => {
    if (!portfolioId || !portfolio) {
      return;
    }

    setSaving(true);

    try {
      let updated: Portfolio | undefined;

      switch (tabValue) {
        case 0:
          updated = await mutations.updateCareerSummaryMutation.mutateAsync(careerSummary);
          showSuccess('Career summary updated successfully!');
          break;
        case 1: {
          const formattedSkills = skills
            .filter((category) => category.skills.length > 0)
            .map((category) => ({
              category: category.category,
              skills: [...category.skills],
            }));
          updated = await mutations.updateSkillsMutation.mutateAsync(formattedSkills);
          showSuccess('Skills updated successfully!');
          break;
        }
        case 2: {
          if (workExperience.some(hasWorkExperienceDateErrors)) {
            showError('Correct the work experience dates before saving.');
            break;
          }
          const sortedWorkExperience = sortByDateDesc(workExperience);
          updated = await mutations.updateWorkExperienceMutation.mutateAsync(sortedWorkExperience);
          showSuccess('Work experience updated successfully!');
          break;
        }
        case 3:
          updated = await mutations.updateEducationMutation.mutateAsync(education);
          showSuccess('Education updated successfully!');
          break;
        case 4: {
          const projectsToSave = projects.map((project) => ({
            ...project,
            link: project.link === '' ? undefined : project.link,
          }));
          updated = await mutations.updateProjectsMutation.mutateAsync(projectsToSave);
          showSuccess('Projects updated successfully!');
          break;
        }
        case 5:
          updated = await mutations.updateCertificationsMutation.mutateAsync(certifications);
          showSuccess('Certifications updated successfully!');
          break;
        case 6:
          updated = await mutations.updateAwardsMutation.mutateAsync(awards);
          showSuccess('Awards updated successfully!');
          break;
        case 7:
          updated = await mutations.updatePublicationsMutation.mutateAsync(publications);
          showSuccess('Publications updated successfully!');
          break;
        default:
          break;
      }

      if (updated) {
        syncSavedTabState(tabValue, updated);
      }
    } catch (err: unknown) {
      debug.error('Failed to update portfolio:', err);
      showError(extractApiErrorMessage(err, 'Failed to update portfolio. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate(`/portfolio${tabSearchParam(tabValue)}`);
  };

  return {
    tabValue,
    renderedTab,
    isTabPending,
    portfolio: portfolio ?? null,
    loading: isLoading,
    saving,
    error,
    skills,
    setSkills,
    newSkill,
    setNewSkill,
    newCategory,
    setNewCategory,
    selectedCategoryIndex,
    setSelectedCategoryIndex,
    skillDialogOpen,
    setSkillDialogOpen,
    categoryDialogOpen,
    setCategoryDialogOpen,
    careerSummary,
    setCareerSummary,
    newJobTitle,
    setNewJobTitle,
    jobTitleDialogOpen,
    setJobTitleDialogOpen,
    workExperience,
    setWorkExperience,
    newResponsibility,
    setNewResponsibility,
    education,
    setEducation,
    newCourse,
    setNewCourse,
    projects,
    setProjects,
    newBulletPoint,
    setNewBulletPoint,
    awards,
    setAwards,
    publications,
    setPublications,
    certifications,
    setCertifications,
    handleTabChange,
    handleAddSkill,
    handleDeleteSkill,
    handleAddCategory,
    handleDeleteCategory,
    handleDeleteJobTitle,
    handleSave,
    handleCancel,
  };
};

export type PortfolioEditForm = ReturnType<typeof usePortfolioEditForm>;
