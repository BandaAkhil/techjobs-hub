require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');
const { getJobs, getJobStats, clearOldJobs } = require('./db');
const { runAllScrapers, loadSampleData } = require('./scrapers');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API Routes ---

// Get jobs with filters
app.get('/api/jobs', (req, res) => {
  try {
    const filters = {
      search: req.query.search || '',
      experience: req.query.experience || '',
      location: req.query.location || '',
      source: req.query.source || '',
      techStack: req.query.techStack || '',
      datePosted: req.query.datePosted || '',
      limit: parseInt(req.query.limit) || 50,
      offset: parseInt(req.query.offset) || 0
    };

    const jobs = getJobs(filters);
    res.json({ success: true, count: jobs.length, jobs });
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch jobs' });
  }
});

// Get job stats for filter badges
app.get('/api/jobs/stats', (req, res) => {
  try {
    const stats = getJobStats();
    res.json({ success: true, stats });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
});

// Manually trigger refresh
app.post('/api/jobs/refresh', async (req, res) => {
  try {
    const count = await runAllScrapers();
    res.json({ success: true, message: `Refreshed ${count} jobs` });
  } catch (err) {
    console.error('Error refreshing jobs:', err);
    res.status(500).json({ success: false, error: 'Failed to refresh jobs' });
  }
});

// --- Cron Job: Daily at midnight ---
cron.schedule('0 0 * * *', async () => {
  console.log('[Cron] Running daily job refresh...');
  try {
    await runAllScrapers();
    clearOldJobs(30);
    console.log('[Cron] Daily refresh complete');
  } catch (err) {
    console.error('[Cron] Daily refresh failed:', err);
  }
});

// --- Startup ---
app.listen(PORT, () => {
  console.log(`\n  Job Aggregator running at http://localhost:${PORT}\n`);

  // Load sample data on first run if DB is empty
  const jobs = getJobs({ limit: 1 });
  if (jobs.length === 0) {
    loadSampleData();
    console.log('  Sample data loaded. Configure API keys in .env for real job data.\n');
  }
});
