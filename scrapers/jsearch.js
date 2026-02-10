const axios = require('axios');

const JSEARCH_API_KEY = process.env.JSEARCH_API_KEY;
const JSEARCH_HOST = 'jsearch.p.rapidapi.com';

const TECH_QUERIES = [
  'software developer',
  'frontend developer',
  'backend developer',
  'full stack developer',
  'data engineer',
  'devops engineer',
  'react developer',
  'python developer',
  'java developer',
  'cloud engineer'
];

function extractExperience(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes('senior') || text.includes('lead') || text.includes('sr.')) return '5-10 years';
  if (text.includes('mid') || text.includes('intermediate')) return '3-5 years';
  if (text.includes('junior') || text.includes('jr.') || text.includes('entry')) return '0-1 years';
  if (text.includes('intern') || text.includes('fresher') || text.includes('trainee')) return 'Fresher';

  const expMatch = description.match(/(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)/i);
  if (expMatch) {
    const years = parseInt(expMatch[1]);
    if (years <= 1) return '0-1 years';
    if (years <= 3) return '1-3 years';
    if (years <= 5) return '3-5 years';
    if (years <= 10) return '5-10 years';
    return '10+ years';
  }
  return '';
}

function extractTechStack(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const techs = [];
  const techKeywords = {
    'JavaScript': ['javascript', 'js', 'es6'],
    'TypeScript': ['typescript', 'ts'],
    'React': ['react', 'reactjs', 'react.js'],
    'Angular': ['angular', 'angularjs'],
    'Vue.js': ['vue', 'vuejs', 'vue.js'],
    'Node.js': ['node', 'nodejs', 'node.js'],
    'Python': ['python'],
    'Java': ['java', ' java '],
    'C#': ['c#', '.net', 'dotnet'],
    'Go': [' go ', 'golang'],
    'Rust': ['rust'],
    'Ruby': ['ruby', 'rails'],
    'PHP': ['php', 'laravel'],
    'Swift': ['swift', 'ios'],
    'Kotlin': ['kotlin', 'android'],
    'SQL': ['sql', 'mysql', 'postgresql', 'postgres'],
    'MongoDB': ['mongodb', 'mongo'],
    'AWS': ['aws', 'amazon web services'],
    'Azure': ['azure'],
    'GCP': ['gcp', 'google cloud'],
    'Docker': ['docker'],
    'Kubernetes': ['kubernetes', 'k8s'],
    'React Native': ['react native'],
    'Flutter': ['flutter', 'dart'],
    'Machine Learning': ['machine learning', 'ml', 'deep learning', 'ai'],
    'DevOps': ['devops', 'ci/cd', 'cicd'],
    'GraphQL': ['graphql'],
    'Redis': ['redis'],
    'Elasticsearch': ['elasticsearch', 'elastic']
  };

  for (const [tech, keywords] of Object.entries(techKeywords)) {
    if (keywords.some(kw => text.includes(kw))) {
      techs.push(tech);
    }
  }
  return techs.slice(0, 8);
}

function detectSource(employer_website, job_url) {
  const url = (job_url || employer_website || '').toLowerCase();
  if (url.includes('linkedin')) return 'linkedin';
  if (url.includes('indeed')) return 'indeed';
  if (url.includes('glassdoor')) return 'glassdoor';
  if (url.includes('ziprecruiter')) return 'ziprecruiter';
  return 'jsearch';
}

async function fetchJobs() {
  if (!JSEARCH_API_KEY) {
    console.log('[JSearch] No API key configured, skipping...');
    return [];
  }

  const allJobs = [];

  for (const query of TECH_QUERIES) {
    try {
      const response = await axios.get(`https://${JSEARCH_HOST}/search`, {
        params: {
          query: `${query} in India`,
          page: '1',
          num_pages: '1'
        },
        headers: {
          'X-RapidAPI-Key': JSEARCH_API_KEY,
          'X-RapidAPI-Host': JSEARCH_HOST
        },
        timeout: 15000
      });

      const jobs = (response.data?.data || []).map(job => ({
        title: job.job_title || '',
        company: job.employer_name || '',
        location: job.job_city ? `${job.job_city}, ${job.job_state || 'India'}` : (job.job_country || 'India'),
        experience: extractExperience(job.job_title || '', job.job_description || ''),
        techStack: extractTechStack(job.job_title || '', job.job_description || ''),
        source: detectSource(job.employer_website, job.job_apply_link),
        sourceUrl: job.job_apply_link || job.job_google_link || '',
        salary: job.job_min_salary && job.job_max_salary
          ? `${job.job_salary_currency || '$'}${job.job_min_salary}-${job.job_max_salary}`
          : '',
        postedDate: job.job_posted_at_datetime_utc
          ? job.job_posted_at_datetime_utc.split('T')[0]
          : new Date().toISOString().split('T')[0],
        description: (job.job_description || '').substring(0, 500)
      }));

      allJobs.push(...jobs);
      console.log(`[JSearch] Fetched ${jobs.length} jobs for "${query}"`);

      // Rate limiting - wait between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (err) {
      console.error(`[JSearch] Error fetching "${query}":`, err.message);
    }
  }

  console.log(`[JSearch] Total: ${allJobs.length} jobs`);
  return allJobs;
}

module.exports = { fetchJobs };
