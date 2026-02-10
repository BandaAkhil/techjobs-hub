const axios = require('axios');

const CATEGORIES = [
  'software-dev',
  'data',
  'devops',
  'qa'
];

function extractExperience(title, tags) {
  const text = `${title} ${(tags || []).join(' ')}`.toLowerCase();
  if (text.includes('senior') || text.includes('lead') || text.includes('sr')) return '5-10 years';
  if (text.includes('mid') || text.includes('intermediate')) return '3-5 years';
  if (text.includes('junior') || text.includes('jr') || text.includes('entry')) return '0-1 years';
  if (text.includes('intern') || text.includes('fresher')) return 'Fresher';
  return '1-3 years';
}

function extractTechStack(title, tags, description) {
  const text = `${title} ${(tags || []).join(' ')} ${description}`.toLowerCase();
  const techs = [];
  const techMap = {
    'JavaScript': ['javascript', 'js'],
    'TypeScript': ['typescript'],
    'React': ['react'],
    'Angular': ['angular'],
    'Vue.js': ['vue'],
    'Node.js': ['node', 'nodejs'],
    'Python': ['python'],
    'Java': ['java'],
    'Go': ['golang', ' go '],
    'Rust': ['rust'],
    'Ruby': ['ruby', 'rails'],
    'PHP': ['php'],
    'C#': ['c#', '.net'],
    'AWS': ['aws'],
    'Docker': ['docker'],
    'Kubernetes': ['kubernetes', 'k8s'],
    'SQL': ['sql', 'postgresql', 'mysql'],
    'MongoDB': ['mongodb'],
    'Machine Learning': ['machine learning', 'ml', 'ai'],
    'DevOps': ['devops', 'ci/cd']
  };

  for (const [tech, keywords] of Object.entries(techMap)) {
    if (keywords.some(kw => text.includes(kw))) {
      techs.push(tech);
    }
  }
  return techs.slice(0, 8);
}

async function fetchJobs() {
  const allJobs = [];

  for (const category of CATEGORIES) {
    try {
      const response = await axios.get('https://remotive.com/api/remote-jobs', {
        params: { category, limit: 30 },
        timeout: 15000
      });

      const jobs = (response.data?.jobs || []).map(job => ({
        title: job.title || '',
        company: job.company_name || '',
        location: job.candidate_required_location || 'Remote',
        experience: extractExperience(job.title, job.tags),
        techStack: extractTechStack(job.title, job.tags, job.description || ''),
        source: 'remotive',
        sourceUrl: job.url || '',
        salary: job.salary || '',
        postedDate: job.publication_date
          ? job.publication_date.split('T')[0]
          : new Date().toISOString().split('T')[0],
        description: (job.description || '').replace(/<[^>]*>/g, '').substring(0, 500)
      }));

      allJobs.push(...jobs);
      console.log(`[Remotive] Fetched ${jobs.length} jobs for "${category}"`);

      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      console.error(`[Remotive] Error fetching "${category}":`, err.message);
    }
  }

  console.log(`[Remotive] Total: ${allJobs.length} jobs`);
  return allJobs;
}

module.exports = { fetchJobs };
