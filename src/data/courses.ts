export interface Course {
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  skills: string[];
  level: 'Beginner' | 'Intermediate' | 'Foundational';
  duration: string;
}

export const courses: Course[] = [
  {
    slug: 'html-and-css',
    title: 'HTML and CSS',
    description: 'Build structured, responsive web pages with modern semantic HTML and CSS layout techniques.',
    objectives: ['Create semantic page structures', 'Style responsive layouts', 'Understand accessibility basics'],
    skills: ['HTML', 'CSS', 'Responsive Design'],
    level: 'Beginner',
    duration: '4 weeks',
  },
  {
    slug: 'javascript',
    title: 'JavaScript',
    description: 'Learn the language of the web through practical exercises and small interactive projects.',
    objectives: ['Understand core language concepts', 'Work with the DOM', 'Write reusable functions'],
    skills: ['JavaScript', 'DOM', 'Problem Solving'],
    level: 'Beginner',
    duration: '6 weeks',
  },
  {
    slug: 'react',
    title: 'React',
    description: 'Develop component-based interfaces and manage application state with modern React patterns.',
    objectives: ['Build reusable components', 'Manage state and props', 'Connect to APIs'],
    skills: ['React', 'Components', 'Frontend'],
    level: 'Intermediate',
    duration: '6 weeks',
  },
  {
    slug: 'frontend-development',
    title: 'Frontend Development',
    description: 'Bring together HTML, CSS, JavaScript and React to build complete user-facing applications.',
    objectives: ['Plan interface structure', 'Implement responsive components', 'Consume application data'],
    skills: ['HTML', 'CSS', 'JavaScript', 'React'],
    level: 'Intermediate',
    duration: '8 weeks',
  },
  {
    slug: 'backend-development',
    title: 'Backend Development',
    description: 'Design server-side logic, data models and APIs that power reliable digital products.',
    objectives: ['Build REST APIs', 'Model application data', 'Handle authentication fundamentals'],
    skills: ['Node.js', 'APIs', 'Databases'],
    level: 'Intermediate',
    duration: '8 weeks',
  },
  {
    slug: 'full-stack-development',
    title: 'Full-Stack Development',
    description: 'Connect polished frontends with practical backend services in an end-to-end development workflow.',
    objectives: ['Plan a full application', 'Build frontend and backend features', 'Deploy a complete project'],
    skills: ['React', 'Node.js', 'Databases'],
    level: 'Intermediate',
    duration: '12 weeks',
  },
  {
    slug: 'python',
    title: 'Python',
    description: 'Develop programming confidence through readable syntax, practical scripts and project work.',
    objectives: ['Use Python fundamentals', 'Work with data structures', 'Build small utilities'],
    skills: ['Python', 'Automation', 'Problem Solving'],
    level: 'Beginner',
    duration: '6 weeks',
  },
  {
    slug: 'node-js',
    title: 'Node.js',
    description: 'Build JavaScript services and APIs that run outside the browser.',
    objectives: ['Create Node.js services', 'Design REST endpoints', 'Connect applications to data stores'],
    skills: ['Node.js', 'REST APIs', 'JavaScript'],
    level: 'Intermediate',
    duration: '6 weeks',
  },
  {
    slug: 'cloud-computing',
    title: 'Cloud Computing',
    description: 'Understand cloud services, deployment models and the practical decisions behind cloud architecture.',
    objectives: ['Explain core cloud concepts', 'Deploy an application', 'Configure environments and access'],
    skills: ['Cloud', 'Deployment', 'Architecture'],
    level: 'Foundational',
    duration: '6 weeks',
  },
  {
    slug: 'devops-engineering',
    title: 'DevOps Engineering',
    description: 'Learn the practices and tooling that make software delivery repeatable, observable and automated.',
    objectives: ['Build delivery pipelines', 'Automate deployments', 'Use monitoring and logging'],
    skills: ['CI/CD', 'Linux', 'Automation'],
    level: 'Intermediate',
    duration: '10 weeks',
  },
  {
    slug: 'docker',
    title: 'Docker',
    description: 'Package applications into consistent containers and manage local development environments.',
    objectives: ['Write Dockerfiles', 'Use container images', 'Run multi-service setups'],
    skills: ['Docker', 'Containers', 'Linux'],
    level: 'Foundational',
    duration: '4 weeks',
  },
  {
    slug: 'kubernetes',
    title: 'Kubernetes',
    description: 'Explore container orchestration through deployments, services and practical cluster concepts.',
    objectives: ['Understand Kubernetes objects', 'Deploy containerised applications', 'Inspect workloads and logs'],
    skills: ['Kubernetes', 'Containers', 'Operations'],
    level: 'Intermediate',
    duration: '8 weeks',
  },
  {
    slug: 'linux-administration',
    title: 'Linux Administration',
    description: 'Gain confidence managing Linux systems, users, services and server environments.',
    objectives: ['Navigate the Linux shell', 'Manage users and permissions', 'Administer services and processes'],
    skills: ['Linux', 'Shell', 'System Administration'],
    level: 'Foundational',
    duration: '6 weeks',
  },
];
