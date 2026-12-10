import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Container,
  Divider,
  Paper,
  Typography,
} from '@mui/material';
import type React from 'react';
import { ACCOUNT_RECOVERY_TEXT } from '../../content/accountRecovery';

const FAQPage: React.FC = () => {
  const faqItems = [
    {
      question: 'What is YARBA?',
      answer:
        'YARBA is an AI-powered resume and cover letter builder that helps job seekers create professional, tailored job application documents using artificial intelligence technology.',
    },
    {
      question: 'How does the AI resume builder work?',
      answer:
        'Our AI resume builder analyzes your input information and generates professionally formatted content tailored to specific job descriptions. It uses natural language processing to optimize your resume for applicant tracking systems (ATS) while highlighting your relevant skills and achievements.',
    },
    {
      question: 'Is my data secure with YARBA?',
      answer:
        'YARBA uses authenticated accounts and takes measures designed to protect your information. Some features use third-party service providers to process data. Please review the Privacy Policy for details.',
    },
    {
      question: 'Can I generate multiple versions of my resume?',
      answer:
        'Absolutely! With YARBA, you can create multiple versions of your resume tailored to different job positions or industries, allowing you to customize your application for each opportunity.',
    },
    {
      question: "How can I edit my resume after it's generated?",
      answer:
        'After your resume is generated, you can easily edit any section through our user-friendly interface. You can modify text, add or remove sections, and change formatting as needed.',
    },
    {
      question: 'Does YARBA offer cover letter creation?',
      answer:
        'Yes, YARBA provides AI-powered cover letter creation that complements your resume. Our system generates personalized cover letters that highlight your relevant experience and match the job requirements.',
    },
    {
      question: 'Can I download my resume?',
      answer: 'Yes. You can generate and download a PDF version of your resume.',
    },
    {
      question: 'How do I get started with YARBA?',
      answer:
        'Simply create an account, input your information, and follow the guided steps to create your first resume. The process is intuitive and designed to help you showcase your skills effectively.',
    },
    {
      question: ACCOUNT_RECOVERY_TEXT.faqQuestion,
      answer: ACCOUNT_RECOVERY_TEXT.faqAnswer,
    },
    {
      question: 'What if I need help using YARBA?',
      answer:
        'Visit the Support page to review common questions or email the developer for assistance.',
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      {/* Hero Section */}
      <Box sx={{ mb: 8, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Frequently Asked Questions
        </Typography>
        <Typography
          variant="subtitle1"
          sx={{
            color: 'text.secondary',
            mb: 4,
          }}
        >
          Find answers to common questions about YARBA
        </Typography>
        <Divider sx={{ mb: 4 }} />
      </Box>

      {/* FAQ Accordion */}
      <Paper elevation={1} sx={{ p: { xs: 2, md: 4 }, mb: 6 }}>
        {faqItems.map((faq, index) => (
          <Accordion
            key={index}
            disableGutters
            sx={{
              mb: 1,
              boxShadow: 'none',
              '&:before': {
                display: 'none',
              },
              borderBottom: index < faqItems.length - 1 ? '1px solid rgba(0, 0, 0, 0.08)' : 'none',
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls={`panel${index}-content`}
              id={`panel${index}-header`}
              sx={{
                px: 2,
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.03)',
                },
              }}
            >
              <Typography variant="h6" component="h3" sx={{ fontWeight: 500 }}>
                {faq.question}
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 2, pb: 3, pt: 0 }}>
              <Typography variant="body1">{faq.answer}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Paper>

      {/* Additional Help Section */}
      <Paper elevation={1} sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h5" component="h2" gutterBottom>
          Still Have Questions?
        </Typography>
        <Typography
          variant="body1"
          sx={{
            marginBottom: '16px',
          }}
        >
          If you couldn&apos;t find what you&apos;re looking for, please visit our support page or
          contact us directly.
        </Typography>
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', gap: 2 }}>
          <Typography
            variant="body1"
            color="primary"
            component="a"
            href="/support"
            sx={{ textDecoration: 'none' }}
          >
            Contact Support
          </Typography>
          <Typography
            variant="body1"
            color="primary"
            component="a"
            href="/contact"
            sx={{ textDecoration: 'none' }}
          >
            Email Us
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default FAQPage;
