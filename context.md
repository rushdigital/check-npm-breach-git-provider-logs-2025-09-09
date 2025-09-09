# Bitbucket Scan

We need a script to scan all repositories in Bitbucket, look at the build logs done within specified time frame (from 2025-09-06T23:00:00Z to 2025-09-08T23:00:00Z) and detect if specific versions of npm packages.

Should output the list of repositories, and whether any vulnerable pakages were detected (with a link the build logs).


## Affected Packages:

"backslash@0.2.1" "chalk-template@1.1.1" "supports-hyperlinks@4.1.1" "has-ansi@6.0.1" "simple-swizzle@0.2.3" "color-string@2.1.1" "error-ex@1.3.3" "color-name@2.0.1" "is-arrayish@0.3.3" "slice-ansi@7.1.1" "color-convert@3.1.1" "wrap-ansi@9.0.1" "ansi-regex@6.2.1" "supports-color@10.2.1" "strip-ansi@7.1.1" "chalk@5.6.1" "debug@4.4.2" "ansi-styles@6.2.2"

## Bitbucket workspace:

https://bitbucket.org/rushdigital/

## Bitbucket authentication

Use API tokens (see https://developer.atlassian.com/cloud/bitbucket/rest/intro/#api-tokens)

API Tokens are personal access tokens that users can create to authenticate with Bitbucket's REST APIs or interact with Git. They are designed as a long term replacement for app passwords, while retaining a lot of the functionality you are already familiar with.

Some important points about API tokens:

- To authenticate with an API token, use Basic HTTP Authentication as per [RFC-2617](https://tools.ietf.org/html/rfc2617), where the username is your Atlassian email and password is the API token.
- You cannot view an API token or adjust permissions after you create the API token. They are designed to be disposable. If you need to change the scopes or you've lost the token, you should just create a new one.
- API token require an expiry date at creation, with a maximum duration of 1 year.
- You cannot use them to log into Bitbucket website.
- API tokens are tied to an individual account's credentials and should not be shared. If you're sharing your API token you're giving direct, authenticated access to everything that the token has been scoped to do with Bitbucket's APIs.
- You can set privilege scopes (specific access rights) for each API token.

For details on creating, managing, and using API tokens, visit [API tokens](https://support.atlassian.com/bitbucket-cloud/docs/api-tokens/).

## Bitbucket API Reference

https://developer.atlassian.com/cloud/bitbucket/rest/

### List repositories in a workspace

Returns a paginated list of all repositories owned by the specified workspace.

This endpoint also supports filtering and sorting of the results. See [filtering and sorting](https://developer.atlassian.com/cloud/bitbucket/rest/intro/#filtering) for more details.

Request:
```js
// This code sample uses the 'node-fetch' library:
// https://www.npmjs.com/package/node-fetch
const fetch = require('node-fetch');

fetch('https://api.bitbucket.org/2.0/repositories/{workspace}', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer <access_token>',
    'Accept': 'application/json'
  }
})
  .then(response => {
    console.log(
      `Response: ${response.status} ${response.statusText}`
    );
    return response.text();
  })
  .then(text => console.log(text))
  .catch(err => console.error(err));
```

Response:
```json
{"size":142,"page":102,"pagelen":159,"next":"<string>","previous":"<string>","values":[{"type":"<string>","links":{"self":{"href":"<string>","name":"<string>"},"html":{"href":"<string>","name":"<string>"},"avatar":{"href":"<string>","name":"<string>"},"pullrequests":{"href":"<string>","name":"<string>"},"commits":{"href":"<string>","name":"<string>"},"forks":{"href":"<string>","name":"<string>"},"watchers":{"href":"<string>","name":"<string>"},"downloads":{"href":"<string>","name":"<string>"},"clone":[{"href":"<string>","name":"<string>"}],"hooks":{"href":"<string>","name":"<string>"}},"uuid":"<string>","full_name":"<string>","is_private":true,"scm":"git","owner":{"type":"<string>"},"name":"<string>","description":"<string>","created_on":"<string>","updated_on":"<string>","size":2154,"language":"<string>","has_issues":true,"has_wiki":true,"fork_policy":"allow_forks","project":{"type":"<string>"},"mainbranch":{"type":"<string>"}}]}
```

### List pipelines

Find pipelines in a repository.

Note that unlike other endpoints in the Bitbucket API, this endpoint utilizes query parameters to allow filtering and sorting of returned results. See query parameters for specific details.

Request:
```js
// This code sample uses the 'node-fetch' library:
// https://www.npmjs.com/package/node-fetch
const fetch = require('node-fetch');

fetch('https://api.bitbucket.org/2.0/repositories/{workspace}/{repo_slug}/pipelines?sort=-created_on', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer <access_token>',
    'Accept': 'application/json'
  }
})
  .then(response => {
    console.log(
      `Response: ${response.status} ${response.statusText}`
    );
    return response.text();
  })
  .then(text => console.log(text))
  .catch(err => console.error(err));
```

Response:
```json
{"page":102,"values":[{"type":"<string>","uuid":"<string>","build_number":33,"creator":{"type":"<string>"},"repository":{"type":"<string>"},"target":{"type":"<string>"},"trigger":{"type":"<string>"},"state":{"type":"<string>"},"variables":[{"type":"<string>"}],"created_on":"<string>","completed_on":"<string>","build_seconds_used":50,"configuration_sources":[{"source":"<string>","uri":"<string>"}],"links":{"type":"<string>"}}],"size":142,"pagelen":159,"next":"<string>","previous":"<string>"}
```

### List steps for a pipeline

Find steps for the given pipeline.

Request:
```js
// This code sample uses the 'node-fetch' library:
// https://www.npmjs.com/package/node-fetch
const fetch = require('node-fetch');

fetch('https://api.bitbucket.org/2.0/repositories/{workspace}/{repo_slug}/pipelines/{pipeline_uuid}/steps', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer <access_token>',
    'Accept': 'application/json'
  }
})
  .then(response => {
    console.log(
      `Response: ${response.status} ${response.statusText}`
    );
    return response.text();
  })
  .then(text => console.log(text))
  .catch(err => console.error(err));
```

Response:
```json
{"page":102,"values":[{"type":"<string>","uuid":"<string>","started_on":"<string>","completed_on":"<string>","state":{"type":"<string>"},"image":{},"setup_commands":[{}],"script_commands":[{}]}],"size":142,"pagelen":159,"next":"<string>","previous":"<string>"}
```

### Get the logs for the build container or a service container for a given step of a pipeline.

Retrieve the log file for a build container or service container.

This endpoint supports (and encourages!) the use of [HTTP Range requests](https://datatracker.ietf.org/doc/html/rfc7233) to deal with potentially very large log files.

Request:
```js
// This code sample uses the 'node-fetch' library:
// https://www.npmjs.com/package/node-fetch
const fetch = require('node-fetch');

fetch('https://api.bitbucket.org/2.0/repositories/{workspace}/{repo_slug}/pipelines/{pipeline_uuid}/steps/{step_uuid}/logs/{log_uuid}', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer <access_token>'
  }
})
  .then(response => {
    console.log(
      `Response: ${response.status} ${response.statusText}`
    );
    return response.text();
  })
  .then(text => console.log(text))
  .catch(err => console.error(err));
```

### Pagination

Endpoints that return collections of objects should always apply pagination. Paginated collections are always wrapped in the following wrapper object:


```json
{
  "size": 5421,
  "page": 2,
  "pagelen": 10,
  "next": "https://api.bitbucket.org/2.0/repositories/pypy/pypy/commits?page=3",
  "previous": "https://api.bitbucket.org/2.0/repositories/pypy/pypy/commits?page=1",
  "values": [
    ...
  ]
}
```

Pagination is often page-bound, with a query parameter page indicating which page is to be returned.

However, clients are not expected to construct URLs themselves by manipulating the page number query parameter. Instead, the response contains a link to the next page. This link should be treated as an opaque location that is not to be constructed by clients or even assumed to be predictable. The only contract around the next link is that it will return the next chunk of results.

Lack of a next link in the response indicates the end of the collection.

The paginated response contains the following fields:

| Field      | Value                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`     | Total number of objects in the response. This is an optional element that is not provided in all responses, as it can be expensive to compute.                                                                                                                                                                                                                                                                    |
| `page`     | Page number of the current results. This is an optional element that is not provided in all responses.                                                                                                                                                                                                                                                                                                            |
| `pagelen`  | Current number of objects on the existing page. Globally, the minimum length is 10 and the maximum is 100. Some APIs may specify a different default.                                                                                                                                                                                                                                                             |
| `next`     | Link to the next page if it exists. The last page of a collection does not have this value. Use this link to navigate the result set and refrain from constructing your own URLs.                                                                                                                                                                                                                                 |
| `previous` | Link to previous page if it exists. A collections first page does not have this value. This is an optional element that is not provided in all responses. Some result sets strictly support forward navigation and never provide previous links. Clients must anticipate that backwards navigation is not always available. Use this link to navigate the result set and refrain from constructing your own URLs. |
| `values`   | The list of objects. This contains at most `pagelen` objects.                                                                                                                                                                                                                                                                                                                                                     |

The link to the next page is included such that you don't have to hardcode or construct any links. Only values and next are guaranteed (except the last page, which lacks next). This is because the previous and size values can be expensive for some data sets.

It is important to realize that Bitbucket support both list-based pagination and iterator-based pagination. List-based pagination assumes that the collection is a discrete, immutable, consistently ordered, finite array of objects with a fixed size. Clients navigate a list-based collection by requesting offset-based chunks. In Bitbucket Cloud, list-based responses include the optional size, page, and previous element. The the next and previous links typically resemble something like /foo/bar?page=4.

However, not all result sets can be treated as immutable and finite – much like how programming languages tend to distinguish between lists and arrays on one hand and iterators or stream on the other. Where an list-based pagination offers random access into any point in a collection, iterator-based pagination can only navigate forward one element at a time. In Bitbucket such iterator-based pagination contains the next link and pagelen elements, but not necessarily anything else. In these cases, the next link's value often contains an unpredictable hash instead of an explicit page number. The commits resource uses iterator-based pagination.

## Approach

- Use NodeJS (with ES imports)
- use .env file for bitbucket user and token
- cache responses to disk to avoid fetching the same data twice
- should get bitbucket pipelines is reverse chronological order (by adding `?sort=-created_on`), and check returned item's `created_on` to check if it falls within specified date range. It it's before the from range, then stop going through pipelines on this repository.