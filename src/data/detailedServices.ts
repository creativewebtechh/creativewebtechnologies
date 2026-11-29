import { Code2, Cloud, GitBranch, Boxes, type LucideIcon } from 'lucide-react';

export interface DetailedService {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  features: string[];
  benefits: string[];
  slug: string;
}

export const detailedServices: DetailedService[] = [
  {
    id: 'web-development',
    title: 'Web Development',
    icon: Code2,
    description:
      'Modern, responsive and secure web experiences built around real business goals, from focused corporate sites to complex full-stack applications.',
    features: [
      'Corporate Websites',
      'Full-Stack Applications',
      'Frontend Development',
      'Backend Development',
      'E-commerce',
      'REST APIs',
      'Custom Web Applications',
    ],
    benefits: [
      'Fast, accessible and mobile-ready interfaces.',
      'Maintainable architecture that supports growth.',
      'Secure integrations and dependable APIs.',
    ],
    slug: 'web-development',
  },
  {
    id: 'cloud-development',
    title: 'Cloud Development',
    icon: Cloud,
    description:
      'Cloud-native applications and infrastructure designed to deploy cleanly, scale predictably and remain manageable in production.',
    features: [
      'Cloud Application Development',
      'Cloud Architecture',
      'Cloud Deployment',
      'Cloud Migration',
      'Cloud Infrastructure',
      'Cloud Automation',
      'Scalable Applications',
    ],
    benefits: [
      'Infrastructure aligned with application needs.',
      'Repeatable deployment and environment setup.',
      'Practical foundations for scaling and reliability.',
    ],
    slug: 'cloud-development',
  },
  {
    id: 'devops-engineering',
    title: 'DevOps Engineering',
    icon: GitBranch,
    description:
      'Engineering workflows that connect development and operations through automation, containers, monitoring and repeatable delivery.',
    features: [
      'CI/CD Pipelines',
      'Docker',
      'Kubernetes',
      'Linux Administration',
      'Infrastructure as Code',
      'Automated Deployment',
      'Monitoring and Logging',
    ],
    benefits: [
      'Fewer manual steps between code and production.',
      'Consistent environments across the delivery pipeline.',
      'Clearer visibility through monitoring and logs.',
    ],
    slug: 'devops-engineering',
  },
  {
    id: 'software-engineering',
    title: 'Software Engineering',
    icon: Boxes,
    description:
      'Custom systems that streamline operations, organise business data and support the way a business actually works.',
    features: [
      'ERP Systems',
      'CRM Systems',
      'SaaS Platforms',
      'Business Automation',
      'Custom Enterprise Software',
      'Database Design',
    ],
    benefits: [
      'Software shaped around real workflows.',
      'Structured data models and integration points.',
      'Room to extend functionality as needs change.',
    ],
    slug: 'software-engineering',
  },
];
