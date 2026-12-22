export interface Project {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  technologies: string[];
  image: string;
  liveUrl: string;
  githubUrl?: string;
  features: string[];
  readingTime?: string;
  estimatedMinutes?: number;
  category: string;
  tags?: string[];
}

export interface EducationItem {
  id: string;
  chapter: string;
  chapterTitle: string;
  period: string;
  institution: string;
  degree: string;
  gpa?: string;
  year: string;
  status?: string;
  highlights: string[];
  address?: string;
  mapUrl?: string;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  status: string;
  summary: string;
  topics: string[];
}

export interface SkillItem {
  name: string;
  category: 'web' | 'programming' | 'ai' | 'design';
  level: string;
  description: string;
  percentage: number;
  masteryTier?: string;
}

export interface JourneyMilestone {
  year: string;
  title: string;
  description: string;
  highlight?: boolean;
  address?: string;
  mapUrl?: string;
}
