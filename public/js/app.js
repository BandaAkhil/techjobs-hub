// ========================================
// TechJobs Hub - Frontend Application
// ========================================

const API_BASE = '/api';
let currentOffset = 0;
const PAGE_SIZE = 50;
let isLoading = false;
let debounceTimer = null;

// DOM Elements
const jobsGrid = document.getElementById('jobsGrid');
const loadingSpinner = document.getElementById('loadingSpinner');
const noResults = document.getElementById('noResults');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const searchInput = document.getElementById('searchInput');
const refreshBtn = document.getElementById('refreshBtn');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const resultsCount = document.getElementById('resultsCount');
const totalJobsBadge = document.getElementById('totalJobsBadge');
const activeFiltersContainer = document.getElementById('activeFilters');
const mobileFilterBtn = document.getElementById('mobileFilterBtn');
const sidebar = document.getElementById('sidebar');

// ========================================
// Fetch Jobs
// ========================================

function getFilters() {
  const filters = {};

  const search = searchInput.value.trim();
  if (search) filters.search = search;

  const source = document.querySelector('input[name="source"]:checked');
  if (source && source.value) filters.source = source.value;

  const experience = document.querySelector('input[name="experience"]:checked');
  if (experience && experience.value) filters.experience = experience.value;

  const location = document.querySelector('input[name="location"]:checked');
  if (location && location.value) filters.location = location.value;

  const techStack = document.querySelector('input[name="techStack"]:checked');
  if (techStack && techStack.value) filters.techStack = techStack.value;

  const datePosted = document.querySelector('input[name="datePosted"]:checked');
  if (datePosted && datePosted.value) filters.datePosted = datePosted.value;

  return filters;
}

async function fetchJobs(append = false) {
  if (isLoading) return;
  isLoading = true;

  if (!append) {
    currentOffset = 0;
    jobsGrid.innerHTML = renderSkeletons(6);
    noResults.style.display = 'none';
    loadMoreBtn.style.display = 'none';
  } else {
    loadMoreBtn.textContent = 'Loading...';
    loadMoreBtn.disabled = true;
  }

  const filters = getFilters();
  const params = new URLSearchParams({
    ...filters,
    limit: PAGE_SIZE,
    offset: currentOffset
  });

  try {
    const response = await fetch(`${API_BASE}/jobs?${params}`);
    const data = await response.json();

    if (!data.success) throw new Error(data.error);

    const jobs = data.jobs;

    if (!append) {
      jobsGrid.innerHTML = '';
    }

    if (jobs.length === 0 && currentOffset === 0) {
      noResults.style.display = 'flex';
      loadMoreBtn.style.display = 'none';
      resultsCount.textContent = '0 results';
    } else {
      noResults.style.display = 'none';
      jobs.forEach(job => {
        jobsGrid.insertAdjacentHTML('beforeend', renderJobCard(job));
      });

      if (jobs.length >= PAGE_SIZE) {
        loadMoreBtn.style.display = 'block';
      } else {
        loadMoreBtn.style.display = 'none';
      }

      currentOffset += jobs.length;
      resultsCount.textContent = `${currentOffset} results`;
    }
  } catch (err) {
    console.error('Failed to fetch jobs:', err);
    if (!append) {
      jobsGrid.innerHTML = `
        <div class="no-results" style="display:flex; grid-column: 1/-1;">
          <h3>Failed to load jobs</h3>
          <p>Please check if the server is running</p>
        </div>`;
    }
  } finally {
    isLoading = false;
    loadMoreBtn.textContent = 'Load More Jobs';
    loadMoreBtn.disabled = false;
  }
}

// ========================================
// Render Job Card
// ========================================

function renderJobCard(job) {
  const techTags = (job.techStack || [])
    .slice(0, 6)
    .map(t => `<span class="job-tech-tag">${escapeHtml(t)}</span>`)
    .join('');

  const sourceClass = (job.source || 'jsearch').toLowerCase();

  return `
    <a class="job-card" href="${escapeHtml(job.sourceUrl)}" target="_blank" rel="noopener noreferrer">
      <div class="job-card-header">
        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <span class="source-badge ${sourceClass}">${escapeHtml(job.source)}</span>
      </div>
      <div class="job-company">${escapeHtml(job.company)}</div>
      <div class="job-meta">
        ${job.location ? `
          <span class="job-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
            ${escapeHtml(job.location)}
          </span>
        ` : ''}
        ${job.experience ? `
          <span class="job-meta-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/>
            </svg>
            ${escapeHtml(job.experience)}
          </span>
        ` : ''}
      </div>
      ${techTags ? `<div class="job-tech-tags">${techTags}</div>` : ''}
      ${job.description ? `<p class="job-description">${escapeHtml(job.description)}</p>` : ''}
      <div class="job-card-footer">
        <span class="job-salary">${job.salary ? escapeHtml(job.salary) : ''}</span>
        <span class="job-apply-hint">
          View on ${escapeHtml(job.source)}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </span>
        <span class="job-date">${formatDate(job.postedDate)}</span>
      </div>
    </a>
  `;
}

function renderSkeletons(count) {
  let html = '';
  for (let i = 0; i < count; i++) {
    html += `
      <div class="skeleton-card">
        <div class="skeleton-line title"></div>
        <div class="skeleton-line company"></div>
        <div class="skeleton-line meta"></div>
        <div class="skeleton-line tags"></div>
        <div class="skeleton-line desc"></div>
        <div class="skeleton-line desc"></div>
      </div>
    `;
  }
  return html;
}

// ========================================
// Active Filters Display
// ========================================

function updateActiveFilters() {
  const filters = getFilters();
  let html = '';

  if (filters.search) {
    html += renderFilterTag('Search', filters.search, () => {
      searchInput.value = '';
      applyFilters();
    });
  }
  if (filters.source) {
    html += renderFilterTag('Source', filters.source, () => {
      document.querySelector('input[name="source"][value=""]').checked = true;
      applyFilters();
    });
  }
  if (filters.experience) {
    html += renderFilterTag('Experience', filters.experience, () => {
      document.querySelector('input[name="experience"][value=""]').checked = true;
      applyFilters();
    });
  }
  if (filters.location) {
    html += renderFilterTag('Location', filters.location, () => {
      document.querySelector('input[name="location"][value=""]').checked = true;
      applyFilters();
    });
  }
  if (filters.techStack) {
    html += renderFilterTag('Tech', filters.techStack, () => {
      document.querySelector('input[name="techStack"][value=""]').checked = true;
      applyFilters();
    });
  }
  if (filters.datePosted) {
    const dateLabels = { '24h': 'Last 24h', '7d': 'Last 7 days', '30d': 'Last 30 days' };
    html += renderFilterTag('Date', dateLabels[filters.datePosted] || filters.datePosted, () => {
      document.querySelector('input[name="datePosted"][value=""]').checked = true;
      applyFilters();
    });
  }

  activeFiltersContainer.innerHTML = html;

  // Re-attach click handlers for remove buttons
  activeFiltersContainer.querySelectorAll('.remove-filter').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const filterType = btn.dataset.filter;
      if (filterType === 'search') {
        searchInput.value = '';
      } else {
        const radio = document.querySelector(`input[name="${filterType}"][value=""]`);
        if (radio) radio.checked = true;
      }
      applyFilters();
    });
  });
}

function renderFilterTag(label, value, _onRemove) {
  const filterName = label === 'Search' ? 'search'
    : label === 'Source' ? 'source'
    : label === 'Experience' ? 'experience'
    : label === 'Location' ? 'location'
    : label === 'Tech' ? 'techStack'
    : 'datePosted';

  return `
    <span class="active-filter-tag">
      ${escapeHtml(label)}: ${escapeHtml(value)}
      <span class="remove-filter" data-filter="${filterName}">&times;</span>
    </span>
  `;
}

// ========================================
// Event Handlers
// ========================================

function applyFilters() {
  updateActiveFilters();
  fetchJobs(false);
}

// Search with debounce
searchInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyFilters, 400);
});

// Keyboard shortcut Ctrl+K for search
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    searchInput.focus();
  }
});

// Filter radio buttons
document.querySelectorAll('.filter-chip input[type="radio"]').forEach(radio => {
  radio.addEventListener('change', applyFilters);
});

// Load more
loadMoreBtn.addEventListener('click', () => {
  fetchJobs(true);
});

// Clear filters
clearFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  document.querySelectorAll('.filter-chip input[value=""]').forEach(r => r.checked = true);
  applyFilters();
});

// Refresh button
refreshBtn.addEventListener('click', async () => {
  refreshBtn.classList.add('spinning');
  refreshBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/jobs/refresh`, { method: 'POST' });
    const data = await res.json();

    if (data.success) {
      fetchJobs(false);
      fetchStats();
    }
  } catch (err) {
    console.error('Refresh failed:', err);
  } finally {
    refreshBtn.classList.remove('spinning');
    refreshBtn.disabled = false;
  }
});

// Mobile filter toggle
mobileFilterBtn.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// Close sidebar when clicking outside on mobile
document.addEventListener('click', (e) => {
  if (sidebar.classList.contains('open') &&
      !sidebar.contains(e.target) &&
      e.target !== mobileFilterBtn &&
      !mobileFilterBtn.contains(e.target)) {
    sidebar.classList.remove('open');
  }
});

// ========================================
// Stats
// ========================================

async function fetchStats() {
  try {
    const res = await fetch(`${API_BASE}/jobs/stats`);
    const data = await res.json();

    if (data.success) {
      totalJobsBadge.textContent = `${data.stats.totalJobs} jobs`;
    }
  } catch (err) {
    console.error('Failed to fetch stats:', err);
  }
}

// ========================================
// Utilities
// ========================================

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
}

// ========================================
// Initialize
// ========================================

// Set default "All" radio buttons as checked
document.querySelectorAll('.filter-chip input[value=""]').forEach(r => r.checked = true);

// Initial load
fetchJobs(false);
fetchStats();
