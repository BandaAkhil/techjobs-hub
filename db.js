const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'jobs.json');

let jobsCache = [];

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      jobsCache = JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to load DB:', err.message);
    jobsCache = [];
  }
  return jobsCache;
}

function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(jobsCache, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save DB:', err.message);
  }
}

// Initialize on first require
loadDb();

function insertJobs(jobs) {
  let count = 0;
  for (const job of jobs) {
    const key = `${job.title}|${job.company}|${job.source}`.toLowerCase();
    const existingIdx = jobsCache.findIndex(j =>
      `${j.title}|${j.company}|${j.source}`.toLowerCase() === key
    );

    const record = {
      id: existingIdx >= 0 ? jobsCache[existingIdx].id : Date.now() + Math.random(),
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      experience: job.experience || '',
      techStack: job.techStack || [],
      source: job.source || '',
      sourceUrl: job.sourceUrl || '',
      salary: job.salary || '',
      postedDate: job.postedDate || '',
      description: job.description || '',
      fetchedAt: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      jobsCache[existingIdx] = record;
    } else {
      jobsCache.push(record);
    }
    count++;
  }

  saveDb();
  return count;
}

function getJobs(filters = {}) {
  let results = [...jobsCache];

  if (filters.search) {
    const s = filters.search.toLowerCase();
    results = results.filter(j =>
      j.title.toLowerCase().includes(s) ||
      j.company.toLowerCase().includes(s) ||
      j.description.toLowerCase().includes(s)
    );
  }

  if (filters.experience) {
    results = results.filter(j => j.experience === filters.experience);
  }

  if (filters.location) {
    const loc = filters.location.toLowerCase();
    results = results.filter(j => j.location.toLowerCase().includes(loc));
  }

  if (filters.source) {
    results = results.filter(j => j.source === filters.source);
  }

  if (filters.techStack) {
    const tech = filters.techStack.toLowerCase();
    results = results.filter(j =>
      (j.techStack || []).some(t => t.toLowerCase().includes(tech))
    );
  }

  if (filters.datePosted) {
    const now = new Date();
    let dateLimit;
    switch (filters.datePosted) {
      case '24h':
        dateLimit = new Date(now - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        dateLimit = new Date(now - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        dateLimit = new Date(now - 30 * 24 * 60 * 60 * 1000);
        break;
    }
    if (dateLimit) {
      const limitStr = dateLimit.toISOString().split('T')[0];
      results = results.filter(j => j.postedDate >= limitStr);
    }
  }

  // Sort by posted date (newest first)
  results.sort((a, b) => {
    if (b.postedDate !== a.postedDate) return b.postedDate.localeCompare(a.postedDate);
    return b.fetchedAt.localeCompare(a.fetchedAt);
  });

  const limit = filters.limit || 50;
  const offset = filters.offset || 0;
  return results.slice(offset, offset + limit);
}

function getJobStats() {
  const totalJobs = jobsCache.length;

  const sourceCounts = {};
  const locationCounts = {};
  const experienceCounts = {};

  for (const job of jobsCache) {
    sourceCounts[job.source] = (sourceCounts[job.source] || 0) + 1;
    if (job.location) locationCounts[job.location] = (locationCounts[job.location] || 0) + 1;
    if (job.experience) experienceCounts[job.experience] = (experienceCounts[job.experience] || 0) + 1;
  }

  const sources = Object.entries(sourceCounts).map(([source, count]) => ({ source, count }));
  const locations = Object.entries(locationCounts)
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);
  const experiences = Object.entries(experienceCounts)
    .map(([experience, count]) => ({ experience, count }))
    .sort((a, b) => b.count - a.count);

  return { totalJobs, sources, locations, experiences };
}

function clearOldJobs(daysOld = 30) {
  const dateLimit = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000).toISOString();
  const before = jobsCache.length;
  jobsCache = jobsCache.filter(j => j.fetchedAt >= dateLimit);
  saveDb();
  return { changes: before - jobsCache.length };
}

module.exports = { insertJobs, getJobs, getJobStats, clearOldJobs };
