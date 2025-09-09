# Bitbucket Vulnerability Scanner

A Node.js script to scan Bitbucket repositories for vulnerable npm packages in build logs within a specified time frame.

## Features

- Scans all repositories in a Bitbucket workspace
- Checks build logs for specific vulnerable npm package versions
- Filters pipelines by time range (default: 2025-09-06T23:00:00Z to 2025-09-08T23:00:00Z)
- Caches API responses to avoid duplicate requests
- Generates detailed vulnerability reports
- Supports pagination for large workspaces

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `env.example`:
```bash
cp env.example .env
```

3. Configure your Bitbucket credentials in `.env` (choose one auth method):

Preferred: OAuth access token (Bearer)
```
BITBUCKET_WORKSPACE=rushdigital
BITBUCKET_OAUTH_TOKEN=your-oauth-access-token
```

Alternative: API token with email (Basic)
```
BITBUCKET_WORKSPACE=rushdigital
BITBUCKET_EMAIL=your-email@example.com
BITBUCKET_API_TOKEN=your-api-token
```

Legacy alternative: App password with username (Basic)
```
BITBUCKET_WORKSPACE=rushdigital
BITBUCKET_USERNAME=your-username
BITBUCKET_APP_PASSWORD=your-app-password
```

## Usage

Run the scanner:
```bash
npm start
```

Or directly with Node.js:
```bash
node index.js
```

## Configuration

### Environment Variables

- `BITBUCKET_WORKSPACE`: Your Bitbucket workspace name
- `BITBUCKET_OAUTH_TOKEN`: OAuth access token for Bitbucket API (preferred)
- `BITBUCKET_EMAIL`: Atlassian account email for API token auth (alternative)
- `BITBUCKET_API_TOKEN`: API token value for Basic auth (alternative)
- `BITBUCKET_USERNAME`: Bitbucket username for app password auth (legacy)
- `BITBUCKET_APP_PASSWORD`: Bitbucket app password (legacy)
- `START_TIME`: Start of time range in ISO 8601 format (optional)
- `END_TIME`: End of time range in ISO 8601 format (optional)

### Vulnerable Packages

The script checks for these specific package versions:
- backslash@0.2.1
- chalk-template@1.1.1
- supports-hyperlinks@4.1.1
- has-ansi@6.0.1
- simple-swizzle@0.2.3
- color-string@2.1.1
- error-ex@1.3.3
- color-name@2.0.1
- is-arrayish@0.3.3
- slice-ansi@7.1.1
- color-convert@3.1.1
- wrap-ansi@9.0.1
- ansi-regex@6.2.1
- supports-color@10.2.1
- strip-ansi@7.1.1
- chalk@5.6.1
- debug@4.4.2
- ansi-styles@6.2.2

## Output

The script provides:

1. **Console output**: Real-time progress and summary
2. **JSON report**: Detailed results saved to `vulnerability-report-{timestamp}.json`

### Report Format

```json
{
  "scanDate": "2025-01-XX...",
  "timeRange": {
    "start": "2025-09-06T23:00:00Z",
    "end": "2025-09-08T23:00:00Z"
  },
  "workspace": "rushdigital",
  "summary": {
    "totalRepositories": 50,
    "vulnerableRepositories": 3
  },
  "results": [
    {
      "repository": "workspace/repo-name",
      "repositoryUrl": "https://bitbucket.org/workspace/repo-name",
      "hasVulnerabilities": true,
      "vulnerabilityDetails": [
        {
          "pipelineUuid": "...",
          "buildNumber": 123,
          "stepUuid": "...",
          "vulnerablePackages": ["chalk@5.6.1", "debug@4.4.2"],
          "logUrl": "https://api.bitbucket.org/...",
          "createdOn": "2025-09-07T10:00:00Z",
          "completedOn": "2025-09-07T10:05:00Z"
        }
      ],
      "totalPipelines": 5
    }
  ]
}
```

## Caching

API responses are cached in the `cache/` directory to avoid duplicate requests. Delete this directory to force fresh API calls.

## Requirements

- Node.js 18.0.0 or higher
- Valid Bitbucket API credentials
- Network access to Bitbucket API

## Error Handling

The script handles:
- API rate limits and errors
- Missing or invalid credentials
- Network timeouts
- Malformed responses
- Individual repository failures (continues scanning)

## Caching & Privacy

- Responses are cached under `cache/` using hashed filenames derived from request URLs.
- Cached log files contain build output. Do not commit the `cache/` directory.
- The tool does not print your credentials or tokens.

## Troubleshooting

## License

Released under the MIT License. See `LICENSE` for details.

1. **Authentication errors**: Verify your Bitbucket username and app password
2. **Permission errors**: Ensure your account has access to the workspace
3. **Rate limiting**: The script includes basic error handling for rate limits
4. **Large workspaces**: Consider running during off-peak hours for better performance
