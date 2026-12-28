const API = process.env.GITHUB_API_URL || 'https://api.github.com';

async function request(method: string, path: string, token: string, body?: unknown): Promise<Response> {
  const response = await fetch(path.startsWith('http') ? path : API + path, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} to ${method} ${path}`);
  return response;
}

type Comment = { id: number; body: string; user: { login: string; type: string } | null };
type PullInfo = { title: string; body: string | null; base: { sha: string }; head: { sha: string } };

export class GitHub {
  repo: string;
  token: string;

  constructor(repo: string, token: string) {
    this.repo = repo;
    this.token = token;
  }

  async pull(number: number): Promise<PullInfo> {
    return (await request('GET', `/repos/${this.repo}/pulls/${number}`, this.token)).json() as Promise<PullInfo>;
  }

  // Reads every page. GitHub only sends 30 comments at a time unless you ask for more.
  async comments(number: number): Promise<Comment[]> {
    const all: Comment[] = [];
    let next: string | undefined = `/repos/${this.repo}/issues/${number}/comments?per_page=100`;
    while (next) {
      const response = await request('GET', next, this.token);
      all.push(...((await response.json()) as Comment[]));
      next = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
    }
    return all;
  }

  async save(number: number, body: string, id?: number): Promise<void> {
    if (id) await request('PATCH', `/repos/${this.repo}/issues/comments/${id}`, this.token, { body });
    else await request('POST', `/repos/${this.repo}/issues/${number}/comments`, this.token, { body });
  }

  async react(commentId: number): Promise<void> {
    await request('POST', `/repos/${this.repo}/issues/comments/${commentId}/reactions`, this.token, { content: 'eyes' });
  }
}
