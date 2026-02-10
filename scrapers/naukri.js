const axios = require('axios');
const cheerio = require('cheerio');

const BASE_URL = 'https://www.naukri.com';

const SEARCH_QUERIES = [
  'software-developer',
  'frontend-developer',
  'backend-developer',
  'full-stack-developer',
  'data-engineer',
  'devops-engineer',
  'react-developer',
  'python-developer',
  'java-developer'
];

function extractExperience(expText) {
  if (!expText) return '';
  const match = expText.match(/(\d+)/);
  if (!match) return '';
  const years = parseInt(match[1]);
  if (years === 0) return 'Fresher';
  if (years <= 1) return '0-1 years';
  if (years <= 3) return '1-3 years';
  if (years <= 5) return '3-5 years';
  if (years <= 10) return '5-10 years';
  return '10+ years';
}

function extractTechStack(title, skills) {
  const allTechs = [...(skills || [])];

  const text = title.toLowerCase();
  const extraTechs = {
    'React': ['react'],
    'Angular': ['angular'],
    'Vue.js': ['vue'],
    'Node.js': ['node'],
    'Python': ['python'],
    'Java': ['java'],
    'JavaScript': ['javascript'],
    'TypeScript': ['typescript'],
    'AWS': ['aws'],
    'Docker': ['docker'],
    'Kubernetes': ['kubernetes'],
    'Go': ['golang'],
    'DevOps': ['devops']
  };

  for (const [tech, keywords] of Object.entries(extraTechs)) {
    if (keywords.some(kw => text.includes(kw)) && !allTechs.includes(tech)) {
      allTechs.push(tech);
    }
  }

  return allTechs.slice(0, 8);
}

async function fetchJobs() {
  const allJobs = [];

  for (const query of SEARCH_QUERIES) {
    try {
      const url = `${BASE_URL}/${query}-jobs`;

      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive'
        },
        timeout: 20000
      });

      const $ = cheerio.load(response.data);

      // Naukri renders job listings in article elements
      $('article.jobTuple, .srp-jobtuple-wrapper, .jobTupleHeader, [data-job-id]').each((i, el) => {
        const $el = $(el);

        const title = $el.find('.title, .desig, a.title').first().text().trim();
        const company = $el.find('.comp-name, .companyInfo a, .subTitle').first().text().trim();
        const location = $el.find('.loc, .locWdth, .location').first().text().trim();
        const experience = $el.find('.exp, .expwdth, .experience').first().text().trim();
        const salary = $el.find('.sal, .salary').first().text().trim();
        const jobUrl = $el.find('a.title, a[href*="naukri.com/job-listings"]').first().attr('href');

        const skills = [];
        $el.find('.tag, .skill, .tags li, .dot-gt span').each((_, tag) => {
          const skill = $(tag).text().trim();
          if (skill && skill.length < 30) skills.push(skill);
        });

        if (title && company) {
          allJobs.push({
            title,
            company,
            location: location || 'India',
            experience: extractExperience(experience),
            techStack: extractTechStack(title, skills),
            source: 'naukri',
            sourceUrl: jobUrl ? (jobUrl.startsWith('http') ? jobUrl : `${BASE_URL}${jobUrl}`) : `${BASE_URL}/${query}-jobs`,
            salary: salary || '',
            postedDate: new Date().toISOString().split('T')[0],
            description: `${title} at ${company}. Location: ${location}. ${skills.length ? 'Skills: ' + skills.join(', ') : ''}`
          });
        }
      });

      console.log(`[Naukri] Fetched ${allJobs.length} jobs for "${query}"`);

      // Respectful delay between requests
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (err) {
      console.error(`[Naukri] Error scraping "${query}":`, err.message);
    }
  }

  console.log(`[Naukri] Total: ${allJobs.length} jobs`);
  return allJobs;
}

module.exports = { fetchJobs };
