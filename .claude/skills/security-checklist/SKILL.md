---
name: security-checklist
description: Security checklist for this static browser app with Supabase. Use when changing sign-in, cloud sync, SQL or RLS policies, file import, HTML built from user or imported data, secrets, or dependencies.
metadata:
  origin: ECC
---

# Security Checklist

The app is static HTML, CSS and JavaScript. There is no server of ours, so the browser talks to Supabase directly and Row Level Security is the real access control.

### 1. Secrets Management

#### Verification Steps
- [ ] No passwords, tokens, or Supabase `service_role` / secret keys in any file: treat everything in the repository and the published app as readable by anyone
- [ ] The Supabase publishable (anon) key is public by design; it is safe only while RLS protects every table
- [ ] No secrets in git history

### 2. Input Validation

#### File Import Validation
Imported matches, backups, rosters and synced data are untrusted, even when the club made them. Check size, type and structure before using or saving them, and leave the stored data untouched when a file is rejected.

#### Verification Steps
- [ ] Imported and synced data validated before it is saved
- [ ] File imports restricted (size, type, extension)
- [ ] No direct use of user input in queries
- [ ] Whitelist validation (not blacklist)
- [ ] Error messages don't leak sensitive info

### 3. SQL Injection Prevention

#### FAIL: NEVER Concatenate SQL
```typescript
// DANGEROUS - SQL Injection vulnerability
const query = `SELECT * FROM users WHERE email = '${userEmail}'`
await db.query(query)
```

#### PASS: ALWAYS Use Parameterized Queries
```typescript
// Safe - parameterized query
const { data } = await supabase
  .from('users')
  .select('*')
  .eq('email', userEmail)
```

#### Verification Steps
- [ ] All database queries use parameterized queries
- [ ] No string concatenation in SQL
- [ ] No dynamic `execute` built from arguments in SQL functions

### 4. Authentication & Authorization

#### Row Level Security (Supabase)
```sql
alter table public.example enable row level security;
revoke all on public.example from public, anon, authenticated;
grant select, insert on public.example to authenticated;

create policy example_select on public.example for select to authenticated
  using (user_id = (select auth.uid()));
create policy example_insert on public.example for insert to authenticated
  with check (user_id = (select auth.uid()));
```

An update policy needs both `using` and `with check`. Functions set `search_path = ''`, and a `security definer` function checks `auth.uid()` itself because it bypasses RLS.

#### Verification Steps
- [ ] RLS enabled on every table in `public`, with policies per operation
- [ ] Only the needed grants, and none to `anon` without a reason
- [ ] Nothing relies on a hidden button or a client-side check for access control
- [ ] Session handling left to the Supabase client; tokens never logged or copied elsewhere

### 5. XSS Prevention

Session tokens live in the browser, so an XSS bug can expose the account.

```javascript
// WRONG: a player name can contain HTML
el.innerHTML = `<b>${player.name}</b>`

// CORRECT: plain text
el.textContent = player.name
```

Where a template builds HTML, pass every value from users, files or the cloud through the escape helper that file already uses, attributes included.

#### Verification Steps
- [ ] No unescaped data in `innerHTML`, `insertAdjacentHTML` or `document.write`
- [ ] No data inside inline handlers (`onclick="..."`), `eval` or `new Function`
- [ ] Links and media from data accept only expected protocols, never `javascript:`

### 6. Sensitive Data Exposure

#### Logging
```typescript
// FAIL: WRONG: Logging sensitive data
console.log('User login:', { email, password })

// PASS: CORRECT: Redact sensitive data
console.log('User login:', { email, userId })
```

#### Verification Steps
- [ ] No passwords, tokens, or secrets in logs
- [ ] Error messages generic for users
- [ ] No stack traces shown to users
- [ ] Diagnostics and exported reports contain no tokens or emails

### 7. Dependency Security

Run `npm audit` to look, and `npm ci` to install. Versions are pinned here: do not run `npm audit fix` or `npm update` as part of another task. Propose the upgrade as its own change.

#### Verification Steps
- [ ] No known vulnerability that affects the published app
- [ ] `package-lock.json` committed with any dependency change

## Reporting

Report only problems traced to a real path in this code: file and line, how it is reached, what it allows, and the fix. Say what was not checked, such as the live Supabase policies when only the repository is visible. Never probe the production account or database to prove a finding.

Add a test for each fixed problem that a test can reach.

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
