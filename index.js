#!/usr/bin/env node

import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const BITBUCKET_WORKSPACE = process.env.BITBUCKET_WORKSPACE;
const BITBUCKET_USERNAME = process.env.BITBUCKET_USERNAME;
const BITBUCKET_APP_PASSWORD = process.env.BITBUCKET_APP_PASSWORD;
const BITBUCKET_EMAIL = process.env.BITBUCKET_EMAIL;
const BITBUCKET_API_TOKEN = process.env.BITBUCKET_API_TOKEN;
const BITBUCKET_OAUTH_TOKEN = process.env.BITBUCKET_OAUTH_TOKEN;
const START_TIME = process.env.START_TIME || '2025-09-06T23:00:00Z';
const END_TIME = process.env.END_TIME || '2025-09-08T23:00:00Z';

// Vulnerable packages to check for
const VULNERABLE_PACKAGES = [
  "backslash@0.2.1", "chalk-template@1.1.1", "supports-hyperlinks@4.1.1",
  "has-ansi@6.0.1", "simple-swizzle@0.2.3", "color-string@2.1.1",
  "error-ex@1.3.3", "color-name@2.0.1", "is-arrayish@0.3.3",
  "slice-ansi@7.1.1", "color-convert@3.1.1", "wrap-ansi@9.0.1",
  "ansi-regex@6.2.1", "supports-color@10.2.1", "strip-ansi@7.1.1",
  "chalk@5.6.1", "debug@4.4.2", "ansi-styles@6.2.2"
];

// Cache directory
const CACHE_DIR = path.join(__dirname, 'cache');

class BitbucketScanner {
  constructor() {
    this.baseUrl = 'https://api.bitbucket.org/2.0';
    this.authHeader = this.buildAuthHeader();
    this.results = [];
  }

  buildAuthHeader() {
    if (BITBUCKET_OAUTH_TOKEN) {
      return `Bearer ${BITBUCKET_OAUTH_TOKEN}`;
    }
    if (BITBUCKET_EMAIL && BITBUCKET_API_TOKEN) {
      const b64 = Buffer.from(`${BITBUCKET_EMAIL}:${BITBUCKET_API_TOKEN}`).toString('base64');
      return `Basic ${b64}`;
    }
    if (BITBUCKET_USERNAME && BITBUCKET_APP_PASSWORD) {
      const b64 = Buffer.from(`${BITBUCKET_USERNAME}:${BITBUCKET_APP_PASSWORD}`).toString('base64');
      return `Basic ${b64}`;
    }
    return '';
  }

  async init() {
    if (!BITBUCKET_WORKSPACE) {
      throw new Error('BITBUCKET_WORKSPACE must be set in .env file');
    }
    const hasOAuth = Boolean(BITBUCKET_OAUTH_TOKEN);
    const hasApiToken = Boolean(BITBUCKET_EMAIL && BITBUCKET_API_TOKEN);
    const hasAppPassword = Boolean(BITBUCKET_USERNAME && BITBUCKET_APP_PASSWORD);
    if (!hasOAuth && !hasApiToken && !hasAppPassword) {
      throw new Error('Set BITBUCKET_OAUTH_TOKEN, or BITBUCKET_EMAIL and BITBUCKET_API_TOKEN, or BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD');
    }

    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
    } catch (error) {
    }
  }

  async makeRequest(url, useCache = true) {
    const cacheFile = path.join(CACHE_DIR, Buffer.from(url).toString('base64').replace(/[/+=]/g, '_'));

    // Check cache first
    if (useCache) {
      try {
        const cached = await fs.readFile(cacheFile, 'utf8');
        console.log(`Using cached data for: ${url}`);
        return JSON.parse(cached);
      } catch (error) {
        // Cache miss, continue to API call
      }
    }

    console.log(`Fetching: ${url}`);
    const response = await fetch(url, {
      headers: {
        'Authorization': this.authHeader,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText} ${await response.text()}`);
    }

    const data = await response.json();

    // Cache the response
    if (useCache) {
      await fs.writeFile(cacheFile, JSON.stringify(data, null, 2));
    }

    return data;
  }

  async getAllRepositories() {
    const repositories = [];
    let nextUrl = `${this.baseUrl}/repositories/${BITBUCKET_WORKSPACE}`;

    while (nextUrl) {
      const data = await this.makeRequest(nextUrl);
      repositories.push(...data.values);

      nextUrl = data.next || null;
    }

    console.log(`Found ${repositories.length} repositories`);
    return repositories;
  }

  async *getPipelinesForRepo(workspace, repoSlug) {
    let nextUrl = `${this.baseUrl}/repositories/${workspace}/${repoSlug}/pipelines?sort=-created_on`;

    while (nextUrl) {
      const data = await this.makeRequest(nextUrl);
      for (const pipeline of data.values) {
        yield pipeline;
      }
      nextUrl = data.next || null;
    }
  }

  async getStepsForPipeline(workspace, repoSlug, pipelineUuid) {
    const steps = [];
    let nextUrl = `${this.baseUrl}/repositories/${workspace}/${repoSlug}/pipelines/${pipelineUuid}/steps`;

    while (nextUrl) {
      const data = await this.makeRequest(nextUrl);
      steps.push(...data.values);

      nextUrl = data.next || null;
    }

    return steps;
  }

  async getLogsForStep(workspace, repoSlug, pipelineUuid, stepUuid, logUuid, useCache = true) {
    const url = `${this.baseUrl}/repositories/${workspace}/${repoSlug}/pipelines/${pipelineUuid}/steps/${stepUuid}/logs/${logUuid}`;
    const urlHash = crypto.createHash('sha256').update(url).digest('hex');
    const cacheFile = path.join(CACHE_DIR, `logs_${urlHash}`);

    // Check cache first
    if (useCache) {
      try {
        const cached = await fs.readFile(cacheFile, 'utf8');
        console.log(`Using cached logs for: ${workspace}/${repoSlug}/pipelines/${pipelineUuid}/steps/${stepUuid}`);
        return cached;
      } catch (error) {
        // Cache miss, continue to API call
      }
    }

    try {
      console.log(`Fetching logs for: ${workspace}/${repoSlug}/pipelines/${pipelineUuid}/steps/${stepUuid}`);
      const response = await fetch(url, {
        headers: {
          'Authorization': this.authHeader
        }
      });

      if (!response.ok) {
        console.log(`Failed to fetch logs: ${response.status} ${response.statusText}`);
        return null;
      }

      const logContent = await response.text();

      // Cache the logs
      if (useCache) {
        await fs.writeFile(cacheFile, logContent);
      }

      return logContent;
    } catch (error) {
      console.log(`Error fetching logs: ${error.message}`);
      return null;
    }
  }

  isInTimeRange(createdOn, completedOn) {
    const start = new Date(START_TIME);
    const end = new Date(END_TIME);
    const created = new Date(createdOn);
    const completed = completedOn ? new Date(completedOn) : new Date();

    // Check if pipeline was created or completed within the time range
    return (created >= start && created <= end) ||
      (completed >= start && completed <= end);
  }

  findVulnerablePackages(logContent) {
    if (!logContent) return [];

    const found = [];
    for (const pkg of VULNERABLE_PACKAGES) {
      if (logContent.includes(pkg)) {
        found.push(pkg);
      }
    }
    return found;
  }

  async scanRepository(repo) {
    console.log(`\nScanning repository: ${repo.full_name}`);

    try {
      const startTime = new Date(START_TIME);
      const endTime = new Date(END_TIME);
      let totalPipelines = 0;
      let relevantPipelines = 0;

      let hasVulnerabilities = false;
      const vulnerabilityDetails = [];
      const logs = [];

      // Process pipelines page by page
      for await (const pipeline of this.getPipelinesForRepo(BITBUCKET_WORKSPACE, repo.slug)) {
        totalPipelines++;
        const pipelineDate = new Date(pipeline.created_on);

        // If pipeline is older than our start time, stop processing
        // (since pipelines are sorted by -created_on, newer ones come first)
        if (pipelineDate < startTime) {
          console.log(`  Stopping at pipeline ${pipeline.build_number} (${pipelineDate.toISOString()}) - older than start time`);
          break;
        }

        // Check if pipeline is within our time range
        if (this.isInTimeRange(pipeline.created_on, pipeline.completed_on)) {
          relevantPipelines++;
          console.log(`  Checking pipeline ${pipeline.build_number} (${pipeline.uuid})`);

          try {
            const steps = await this.getStepsForPipeline(BITBUCKET_WORKSPACE, repo.slug, pipeline.uuid);

            for (const step of steps) {

              const logUrl = `https://bitbucket.org/${BITBUCKET_WORKSPACE}/${repo.slug}/pipelines/results/${pipeline.build_number}/steps/${step.uuid}`;
              const logUuid = logUrl.split('/').pop();

              const logContent = await this.getLogsForStep(
                BITBUCKET_WORKSPACE,
                repo.slug,
                pipeline.uuid,
                step.uuid,
                logUuid
              );

              if (logContent) {
                logs.push(logUrl);

                const vulnerablePackages = this.findVulnerablePackages(logContent);

                if (vulnerablePackages.length > 0) {
                  hasVulnerabilities = true;
                  vulnerabilityDetails.push({
                    pipelineUuid: pipeline.uuid,
                    buildNumber: pipeline.build_number,
                    stepUuid: step.uuid,
                    vulnerablePackages,
                    logUrl: logUrl,
                    createdOn: pipeline.created_on,
                    completedOn: pipeline.completed_on
                  });
                }
              }

            }
          } catch (error) {
            console.log(`    Error processing pipeline ${pipeline.build_number}: ${error.message}`);
          }
        }
      }

      console.log(`  Processed ${totalPipelines} total pipelines, ${relevantPipelines} in time range`);

      return {
        repository: repo.full_name,
        repositoryUrl: repo.links.html.href,
        hasVulnerabilities,
        vulnerabilityDetails,
        logs,
        totalPipelines: relevantPipelines
      };

    } catch (error) {
      console.log(`  Error scanning repository ${repo.full_name}: ${error.message}`);
      return {
        repository: repo.full_name,
        repositoryUrl: repo.links.html.href,
        hasVulnerabilities: false,
        vulnerabilityDetails: [],
        totalPipelines: 0,
        error: error.message
      };
    }
  }

  async scan() {
    console.log('Starting Bitbucket vulnerability scan...');
    console.log(`Time range: ${START_TIME} to ${END_TIME}`);
    console.log(`Scanning workspace: ${BITBUCKET_WORKSPACE}`);
    console.log(`Looking for ${VULNERABLE_PACKAGES.length} vulnerable packages:\n`);
    console.log('Vulnerable packages and versions to check:');
    VULNERABLE_PACKAGES.forEach(pkg => {
      const [name, version] = pkg.split('@');
      console.log(`- ${name} @ ${version}`);
    });
    console.log('');

    try {
      const repositories = await this.getAllRepositories();

      for (const repo of repositories) {
        const result = await this.scanRepository(repo);
        //if (result.totalPipelines > 0) {
        this.results.push(result);
        //}
      }

      await this.generateReport();

    } catch (error) {
      console.error('Scan failed:', error.message);
      process.exit(1);
    }
  }

  async generateReport() {
    console.log('\n' + '='.repeat(80));
    console.log('VULNERABILITY SCAN REPORT');
    console.log('='.repeat(80));

    const vulnerableRepos = this.results.filter(r => r.hasVulnerabilities);
    const totalRepos = this.results.length;
    const totalLogs = this.results.reduce((acc, r) => acc + r.logs.length, 0);

    console.log(`\nSummary:`);
    console.log(`- Total repositories scanned: ${totalRepos}`);
    console.log(`- Repositories with vulnerabilities: ${vulnerableRepos.length}`);
    console.log(`- Total logs: ${totalLogs}`);
    console.log(`- Time range: ${START_TIME} to ${END_TIME}`);

    if (vulnerableRepos.length > 0) {
      console.log(`\nVulnerable Repositories:`);
      console.log('-'.repeat(80));

      vulnerableRepos.forEach(repo => {
        console.log(`\nRepository: ${repo.repository}`);
        console.log(`URL: ${repo.repositoryUrl}`);
        console.log(`Pipelines in time range: ${repo.totalPipelines}`);

        repo.vulnerabilityDetails.forEach(detail => {
          console.log(`\n  Pipeline #${detail.buildNumber} (${detail.pipelineUuid})`);
          console.log(`  Created: ${detail.createdOn}`);
          console.log(`  Completed: ${detail.completedOn || 'N/A'}`);
          console.log(`  Vulnerable packages: ${detail.vulnerablePackages.join(', ')}`);
          console.log(`  Log URL: ${detail.logUrl}`);
        });
      });
    } else {
      console.log('\n✅ No vulnerable packages found in the specified time range!');
    }

    // Save detailed report to file
    const reportData = {
      scanDate: new Date().toISOString(),
      timeRange: { start: START_TIME, end: END_TIME },
      workspace: BITBUCKET_WORKSPACE,
      summary: {
        totalRepositories: totalRepos,
        vulnerableRepositories: vulnerableRepos.length
      },
      results: this.results
    };

    const reportFile = path.join(__dirname, `vulnerability-report-${Date.now()}.json`);
    await fs.writeFile(reportFile, JSON.stringify(reportData, null, 2));
    console.log(`\nDetailed report saved to: ${reportFile}`);
  }
}

// Main execution
async function main() {
  const scanner = new BitbucketScanner();

  try {
    await scanner.init();
    await scanner.scan();
  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  }
}

// Run the scanner
main();
