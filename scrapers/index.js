const jsearch = require('./jsearch');
const remotive = require('./remotive');
const adzuna = require('./adzuna');
const naukri = require('./naukri');
const { insertJobs } = require('../db');

async function runAllScrapers() {
  console.log('\n========================================');
  console.log(`[Aggregator] Starting job fetch at ${new Date().toISOString()}`);
  console.log('========================================\n');

  const results = await Promise.allSettled([
    jsearch.fetchJobs(),
    remotive.fetchJobs(),
    adzuna.fetchJobs(),
    naukri.fetchJobs()
  ]);

  let totalJobs = 0;

  for (const result of results) {
    if (result.status === 'fulfilled' && result.value.length > 0) {
      const jobs = result.value.filter(j => j.title && j.company && j.sourceUrl);
      if (jobs.length > 0) {
        const count = insertJobs(jobs);
        totalJobs += count;
        console.log(`[Aggregator] Inserted ${count} jobs`);
      }
    } else if (result.status === 'rejected') {
      console.error('[Aggregator] Scraper failed:', result.reason);
    }
  }

  console.log(`\n[Aggregator] Done! Total jobs inserted/updated: ${totalJobs}`);
  return totalJobs;
}

function buildSourceUrl(source, title, company) {
  const q = encodeURIComponent(`${title} ${company}`);
  switch (source) {
    case 'linkedin':
      return `https://www.linkedin.com/jobs/search/?keywords=${q}`;
    case 'indeed':
      return `https://www.indeed.com/jobs?q=${q}`;
    case 'naukri':
      return `https://www.naukri.com/${title.toLowerCase().replace(/\s+/g, '-')}-jobs?k=${encodeURIComponent(title)}`;
    case 'remotive':
      return `https://remotive.com/remote-jobs/software-dev?query=${q}`;
    default:
      return `https://www.google.com/search?q=${q}+jobs`;
  }
}

function loadSampleData() {
  console.log('[Aggregator] Loading sample data for demo...');

  const sampleJobs = [
    {
      title: 'Senior React Developer',
      company: 'Google',
      location: 'Bangalore, India',
      experience: '5-10 years',
      techStack: ['React', 'TypeScript', 'Node.js', 'GraphQL'],
      source: 'linkedin',
      salary: '25-45 LPA',
      postedDate: '2026-02-10',
      description: 'We are looking for a Senior React Developer to join our team. You will be responsible for building user interfaces using React and TypeScript.'
    },
    {
      title: 'Full Stack Developer',
      company: 'Microsoft',
      location: 'Hyderabad, India',
      experience: '3-5 years',
      techStack: ['React', 'Node.js', 'Azure', 'SQL', 'TypeScript'],
      source: 'linkedin',
      salary: '20-35 LPA',
      postedDate: '2026-02-09',
      description: 'Join Microsoft as a Full Stack Developer working on cloud-native applications using React and Node.js on Azure.'
    },
    {
      title: 'Python Backend Developer',
      company: 'Amazon',
      location: 'Chennai, India',
      experience: '3-5 years',
      techStack: ['Python', 'AWS', 'Docker', 'Kubernetes', 'PostgreSQL'],
      source: 'indeed',
      salary: '22-38 LPA',
      postedDate: '2026-02-10',
      description: 'Amazon is hiring Python Backend Developers to work on scalable microservices powering AWS infrastructure.'
    },
    {
      title: 'Junior Frontend Developer',
      company: 'Flipkart',
      location: 'Bangalore, India',
      experience: '0-1 years',
      techStack: ['JavaScript', 'React', 'CSS', 'HTML'],
      source: 'naukri',
      salary: '6-12 LPA',
      postedDate: '2026-02-08',
      description: 'Flipkart is looking for Junior Frontend Developers with knowledge of React and modern JavaScript to join the product team.'
    },
    {
      title: 'DevOps Engineer',
      company: 'Infosys',
      location: 'Pune, India',
      experience: '3-5 years',
      techStack: ['AWS', 'Docker', 'Kubernetes', 'Jenkins', 'Terraform'],
      source: 'naukri',
      salary: '15-25 LPA',
      postedDate: '2026-02-09',
      description: 'Infosys is hiring DevOps Engineers to manage CI/CD pipelines and cloud infrastructure on AWS.'
    },
    {
      title: 'Data Scientist',
      company: 'Swiggy',
      location: 'Bangalore, India',
      experience: '1-3 years',
      techStack: ['Python', 'Machine Learning', 'SQL', 'TensorFlow'],
      source: 'linkedin',
      salary: '18-30 LPA',
      postedDate: '2026-02-10',
      description: 'Swiggy is looking for Data Scientists to build ML models for delivery optimization and recommendation systems.'
    },
    {
      title: 'Java Spring Boot Developer',
      company: 'TCS',
      location: 'Mumbai, India',
      experience: '1-3 years',
      techStack: ['Java', 'Spring Boot', 'SQL', 'Microservices'],
      source: 'naukri',
      salary: '8-15 LPA',
      postedDate: '2026-02-07',
      description: 'TCS is hiring Java developers with Spring Boot experience to work on enterprise banking applications.'
    },
    {
      title: 'Remote React Native Developer',
      company: 'Toptal',
      location: 'Remote',
      experience: '3-5 years',
      techStack: ['React Native', 'JavaScript', 'TypeScript', 'Redux'],
      source: 'remotive',
      salary: '$60,000-$100,000',
      postedDate: '2026-02-10',
      description: 'Toptal is looking for skilled React Native developers to work on mobile applications for global clients.'
    },
    {
      title: 'Cloud Architect',
      company: 'Wipro',
      location: 'Delhi, India',
      experience: '10+ years',
      techStack: ['AWS', 'Azure', 'GCP', 'Kubernetes', 'Terraform'],
      source: 'indeed',
      salary: '35-55 LPA',
      postedDate: '2026-02-08',
      description: 'Wipro is looking for a Cloud Architect to lead cloud migration projects and design multi-cloud solutions.'
    },
    {
      title: 'Angular Frontend Developer',
      company: 'Accenture',
      location: 'Hyderabad, India',
      experience: '1-3 years',
      techStack: ['Angular', 'TypeScript', 'RxJS', 'NgRx'],
      source: 'naukri',
      salary: '10-18 LPA',
      postedDate: '2026-02-09',
      description: 'Accenture is hiring Angular developers for enterprise-grade web applications for banking clients.'
    },
    {
      title: 'Golang Backend Engineer',
      company: 'Razorpay',
      location: 'Bangalore, India',
      experience: '3-5 years',
      techStack: ['Go', 'Kubernetes', 'PostgreSQL', 'Redis', 'Docker'],
      source: 'linkedin',
      salary: '25-40 LPA',
      postedDate: '2026-02-10',
      description: 'Razorpay is looking for Golang backend engineers to build high-performance payment processing systems.'
    },
    {
      title: 'Machine Learning Engineer',
      company: 'Zomato',
      location: 'Gurgaon, India',
      experience: '3-5 years',
      techStack: ['Python', 'Machine Learning', 'PyTorch', 'AWS', 'Docker'],
      source: 'linkedin',
      salary: '22-38 LPA',
      postedDate: '2026-02-09',
      description: 'Zomato is hiring ML Engineers to work on food recommendation algorithms and delivery time predictions.'
    },
    {
      title: 'Fresher Software Engineer',
      company: 'Cognizant',
      location: 'Chennai, India',
      experience: 'Fresher',
      techStack: ['Java', 'SQL', 'JavaScript'],
      source: 'naukri',
      salary: '4-7 LPA',
      postedDate: '2026-02-10',
      description: 'Cognizant is hiring fresh graduates for their software engineering program. Training provided.'
    },
    {
      title: 'Remote Python Developer',
      company: 'GitLab',
      location: 'Remote',
      experience: '3-5 years',
      techStack: ['Python', 'Django', 'PostgreSQL', 'Redis', 'Docker'],
      source: 'remotive',
      salary: '$80,000-$120,000',
      postedDate: '2026-02-08',
      description: 'GitLab is hiring remote Python developers to work on their CI/CD platform and developer tools.'
    },
    {
      title: 'Kubernetes Platform Engineer',
      company: 'PhonePe',
      location: 'Bangalore, India',
      experience: '5-10 years',
      techStack: ['Kubernetes', 'Docker', 'AWS', 'Go', 'Terraform'],
      source: 'linkedin',
      salary: '30-50 LPA',
      postedDate: '2026-02-09',
      description: 'PhonePe is looking for Platform Engineers to manage large-scale Kubernetes clusters handling millions of transactions.'
    },
    {
      title: 'Vue.js Frontend Developer',
      company: 'Freshworks',
      location: 'Chennai, India',
      experience: '1-3 years',
      techStack: ['Vue.js', 'JavaScript', 'CSS', 'REST API'],
      source: 'indeed',
      salary: '10-18 LPA',
      postedDate: '2026-02-10',
      description: 'Freshworks is hiring Vue.js developers to build modern SaaS product interfaces.'
    },
    {
      title: 'Blockchain Developer',
      company: 'CoinDCX',
      location: 'Mumbai, India',
      experience: '3-5 years',
      techStack: ['Solidity', 'JavaScript', 'Node.js', 'Web3'],
      source: 'linkedin',
      salary: '25-45 LPA',
      postedDate: '2026-02-07',
      description: 'CoinDCX is looking for Blockchain Developers with Solidity experience to build DeFi protocols.'
    },
    {
      title: 'Site Reliability Engineer',
      company: 'Dream11',
      location: 'Mumbai, India',
      experience: '5-10 years',
      techStack: ['AWS', 'Kubernetes', 'Python', 'Prometheus', 'Grafana'],
      source: 'linkedin',
      salary: '30-50 LPA',
      postedDate: '2026-02-10',
      description: 'Dream11 is looking for SREs to ensure reliability of systems handling 100M+ concurrent users during cricket matches.'
    },
    {
      title: 'PHP Laravel Developer',
      company: 'Zoho',
      location: 'Chennai, India',
      experience: '1-3 years',
      techStack: ['PHP', 'Laravel', 'MySQL', 'Redis', 'JavaScript'],
      source: 'naukri',
      salary: '8-14 LPA',
      postedDate: '2026-02-08',
      description: 'Zoho is hiring PHP Laravel developers to build and maintain business productivity tools.'
    },
    {
      title: 'Remote DevOps Engineer',
      company: 'Automattic',
      location: 'Remote',
      experience: '3-5 years',
      techStack: ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD'],
      source: 'remotive',
      salary: '$90,000-$140,000',
      postedDate: '2026-02-09',
      description: 'Automattic (WordPress) is hiring remote DevOps engineers to manage infrastructure serving 40% of the web.'
    }
  ];

  // Auto-generate platform-specific search URLs for each job
  sampleJobs.forEach(job => {
    job.sourceUrl = buildSourceUrl(job.source, job.title, job.company);
  });

  const count = insertJobs(sampleJobs);
  console.log(`[Aggregator] Loaded ${count} sample jobs`);
  return count;
}

module.exports = { runAllScrapers, loadSampleData };
