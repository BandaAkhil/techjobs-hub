const axios = require('axios');

const APP_ID = process.env.ADZUNA_APP_ID;
const APP_KEY = process.env.ADZUNA_APP_KEY;
const BASE_URL = 'https://api.adzuna.com/v1/api/jobs';

const SEARCH_QUERIES = [
  'software developer',
  'web developer',
  'data scientist',
  'devops engineer',
  'react developer'
];

function extractExperience(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes('senior') || text.includes('lead')) return '5-10 years';
  if (text.includes('mid-level') || text.includes('mid level')) return '3-5 years';
  if (text.includes('junior') || text.includes('entry level') || text.includes('graduate')) return '0-1 years';
  if (text.includes('intern')) return 'Fresher';
  return '';
}

function extractTechStack(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const techs = [];
  const techMap = {
    'JavaScript': ['javascript', 'js'],
    'TypeScript': ['typescript'],
    'React': ['react'],
    'Angular': ['angular'],
    'Vue.js': ['vue'],
    'Node.js': ['node.js', 'nodejs'],
    'Python': ['python'],
    'Java': ['java'],
    'C#': ['c#', '.net'],
    'Go': ['golang'],
    'Ruby': ['ruby'],
    'PHP': ['php'],
    'AWS': ['aws'],
    'Azure': ['azure'],
    'Docker': ['docker'],
    'Kubernetes': ['kubernetes'],
    'SQL': ['sql'],
    'MongoDB': ['mongodb']
  };

  for (const [tech, keywords] of Object.entries(techMap)) {
    if (keywords.some(kw => text.includes(kw))) {
      techs.push(tech);
    }
  }
  return techs.slice(0, 8);
}

async function fetchJobs() {
  if (!APP_ID || !APP_KEY) {
    console.log('[Adzuna] No API credentials configured, skipping...');
    return [];
  }

  const allJobs = [];

  for (const query of SEARCH_QUERIES) {
    try {
      const response = await axios.get(`${BASE_URL}/in/search/1`, {
        params: {
          app_id: APP_ID,
          app_key: APP_KEY,
          what: query,
          results_per_page: 20,
          content_type: 'application/json'
        },
        timeout: 15000
      });

      const jobs = (response.data?.results || []).map(job => ({
        title: job.title || '',
        company: job.company?.display_name || '',
        location: job.location?.display_name || 'India',
        experience: extractExperience(job.title || '', job.description || ''),
        techStack: extractTechStack(job.title || '', job.description || ''),
        source: 'adzuna',
        sourceUrl: job.redirect_url || '',
        salary: job.salary_min && job.salary_max
          ? `${Math.round(job.salary_min)}-${Math.round(job.salary_max)}`
          : '',
        postedDate: job.created
          ? job.created.split('T')[0]
          : new Date().toISOString().split('T')[0],
        description: (job.description || '').substring(0, 500)
      }));

      allJobs.push(...jobs);
      console.log(`[Adzuna] Fetched ${jobs.length} jobs for "${query}"`);

      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (err) {
      console.error(`[Adzuna] Error fetching "${query}":`, err.message);
    }
  }

  console.log(`[Adzuna] Total: ${allJobs.length} jobs`);
  return allJobs;
}

module.exports = { fetchJobs };
