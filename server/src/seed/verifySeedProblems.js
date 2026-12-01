const { execFileSync } = require('child_process');
const problems = require('./data/problems.json');

const REFERENCE_SOLUTIONS = {
  'two-sum-indices': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], target = d[1], nums = d.slice(2, 2 + n);
    const seen = new Map();
    for (let i = 0; i < n; i++) {
      const need = target - nums[i];
      if (seen.has(need)) { console.log(seen.get(need) + ' ' + i); break; }
      seen.set(nums[i], i);
    }
  `,
  'valid-palindrome-alphanumeric': `
    const fs = require('fs');
    const s = fs.readFileSync(0,'utf8').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    let l = 0, r = s.length - 1, ok = true;
    while (l < r) { if (s[l++] !== s[r--]) { ok = false; break; } }
    console.log(ok ? 'YES' : 'NO');
  `,
  'maximum-element-and-sum': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0];
    let mx = -Infinity, sum = 0;
    for (let i = 1; i <= n; i++) { if (d[i] > mx) mx = d[i]; sum += d[i]; }
    console.log(mx + ' ' + sum);
  `,
  'reverse-words-in-string': `
    const fs = require('fs');
    const words = fs.readFileSync(0,'utf8').trim().split(/\\s+/).filter(Boolean);
    console.log(words.reverse().join(' '));
  `,
  'valid-parentheses': `
    const fs = require('fs');
    const s = fs.readFileSync(0,'utf8').trim();
    const map = { ')': '(', ']': '[', '}': '{' }, st = [];
    let ok = true;
    for (const c of s) {
      if (c === '(' || c === '[' || c === '{') st.push(c);
      else if (st.pop() !== map[c]) { ok = false; break; }
    }
    console.log(ok && st.length === 0 ? 'true' : 'false');
  `,
  'binary-search-index': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], target = d[1], a = d.slice(2, 2 + n);
    let l = 0, r = n - 1, ans = -1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (a[m] === target) { ans = m; break; }
      if (a[m] < target) l = m + 1; else r = m - 1;
    }
    console.log(ans);
  `,
  'merge-two-sorted-arrays': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], m = d[1], a = d.slice(2, 2 + n), b = d.slice(2 + n, 2 + n + m);
    let i = 0, j = 0, res = [];
    while (i < n && j < m) res.push(a[i] <= b[j] ? a[i++] : b[j++]);
    while (i < n) res.push(a[i++]);
    while (j < m) res.push(b[j++]);
    console.log(res.join(' '));
  `,
  'climbing-stairs': `
    const fs = require('fs');
    const n = Number(fs.readFileSync(0,'utf8').trim());
    let a = 1, b = 1;
    for (let i = 2; i <= n; i++) { const c = a + b; a = b; b = c; }
    console.log(b);
  `,
  'best-time-buy-sell-stock': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0];
    let minP = Infinity, best = 0;
    for (let i = 1; i <= n; i++) { minP = Math.min(minP, d[i]); best = Math.max(best, d[i] - minP); }
    console.log(best);
  `,
  'valid-anagram': `
    const fs = require('fs');
    const [s, t] = fs.readFileSync(0,'utf8').trim().split(/\\s+/);
    if (s.length !== t.length) { console.log('false'); process.exit(0); }
    const cnt = new Array(26).fill(0);
    for (let i = 0; i < s.length; i++) { cnt[s.charCodeAt(i)-97]++; cnt[t.charCodeAt(i)-97]--; }
    console.log(cnt.every(x => x === 0) ? 'true' : 'false');
  `,
  'maximum-subarray-kadane': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0];
    let cur = d[1], best = d[1];
    for (let i = 2; i <= n; i++) { cur = Math.max(d[i], cur + d[i]); best = Math.max(best, cur); }
    console.log(best);
  `,
  'longest-substring-no-repeat': `
    const fs = require('fs');
    const s = fs.readFileSync(0,'utf8').trim();
    const last = new Map();
    let l = 0, best = 0;
    for (let r = 0; r < s.length; r++) {
      if (last.has(s[r]) && last.get(s[r]) >= l) l = last.get(s[r]) + 1;
      last.set(s[r], r);
      best = Math.max(best, r - l + 1);
    }
    console.log(best);
  `,
  'search-rotated-sorted-array': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], target = d[1], a = d.slice(2, 2 + n);
    let l = 0, r = n - 1, ans = -1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (a[m] === target) { ans = m; break; }
      if (a[l] <= a[m]) {
        if (target >= a[l] && target < a[m]) r = m - 1; else l = m + 1;
      } else {
        if (target > a[m] && target <= a[r]) l = m + 1; else r = m - 1;
      }
    }
    console.log(ans);
  `,
  'merge-intervals': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], arr = [];
    for (let i = 0; i < n; i++) arr.push([d[1 + 2*i], d[2 + 2*i]]);
    arr.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const out = [arr[0]];
    for (let i = 1; i < n; i++) {
      const last = out[out.length - 1];
      if (arr[i][0] <= last[1]) last[1] = Math.max(last[1], arr[i][1]);
      else out.push(arr[i]);
    }
    console.log(out.map(p => p[0] + ' ' + p[1]).join('\\n'));
  `,
  'product-except-self': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], a = d.slice(1, 1 + n), ans = new Array(n).fill(1);
    let pref = 1;
    for (let i = 0; i < n; i++) { ans[i] = pref; pref *= a[i]; }
    let suff = 1;
    for (let i = n - 1; i >= 0; i--) { ans[i] *= suff; suff *= a[i]; }
    console.log(ans.map(x => Object.is(x, -0) ? 0 : x).join(' '));
  `,
  'subarray-sum-equals-k': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], k = d[1], a = d.slice(2, 2 + n);
    const map = new Map([[0, 1]]);
    let sum = 0, ans = 0;
    for (const x of a) {
      sum += x;
      ans += map.get(sum - k) || 0;
      map.set(sum, (map.get(sum) || 0) + 1);
    }
    console.log(ans);
  `,
  'container-with-most-water': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], h = d.slice(1, 1 + n);
    let l = 0, r = n - 1, best = 0;
    while (l < r) {
      best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
      if (h[l] < h[r]) l++; else r--;
    }
    console.log(best);
  `,
  'daily-temperatures': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], t = d.slice(1, 1 + n), ans = new Array(n).fill(0), st = [];
    for (let i = 0; i < n; i++) {
      while (st.length && t[i] > t[st[st.length - 1]]) {
        const idx = st.pop();
        ans[idx] = i - idx;
      }
      st.push(i);
    }
    console.log(ans.join(' '));
  `,
  'kth-largest-element': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], k = d[1], a = d.slice(2, 2 + n).sort((x, y) => y - x);
    console.log(a[k - 1]);
  `,
  'coin-change-min-coins': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], amt = d[1], coins = d.slice(2, 2 + n);
    const dp = new Array(amt + 1).fill(Infinity);
    dp[0] = 0;
    for (let a = 1; a <= amt; a++) {
      for (const c of coins) if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
    }
    console.log(dp[amt] === Infinity ? -1 : dp[amt]);
  `,
  'house-robber': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], a = d.slice(1, 1 + n);
    let prev2 = 0, prev1 = 0;
    for (const v of a) { const cur = Math.max(prev1, prev2 + v); prev2 = prev1; prev1 = cur; }
    console.log(prev1);
  `,
  'number-of-islands': `
    const fs = require('fs');
    const t = fs.readFileSync(0,'utf8').trim().split(/\\s+/);
    const r = Number(t[0]), c = Number(t[1]);
    const g = t.slice(2, 2 + r).map(row => row.split(''));
    let cnt = 0;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) if (g[i][j] === '1') {
      cnt++;
      const q = [[i, j]]; g[i][j] = '0';
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of dirs) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < r && ny >= 0 && ny < c && g[nx][ny] === '1') {
            g[nx][ny] = '0'; q.push([nx, ny]);
          }
        }
      }
    }
    console.log(cnt);
  `,
  'trapping-rain-water': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], h = d.slice(1, 1 + n);
    let l = 0, r = n - 1, lMax = 0, rMax = 0, water = 0;
    while (l < r) {
      if (h[l] <= h[r]) { lMax = Math.max(lMax, h[l]); water += lMax - h[l]; l++; }
      else { rMax = Math.max(rMax, h[r]); water += rMax - h[r]; r--; }
    }
    console.log(water);
  `,
  'longest-increasing-subsequence': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], a = d.slice(1, 1 + n), tails = [];
    for (const x of a) {
      let l = 0, r = tails.length;
      while (l < r) { const m = (l + r) >> 1; if (tails[m] < x) l = m + 1; else r = m; }
      tails[l] = x;
    }
    console.log(tails.length);
  `,
  'edit-distance': `
    const fs = require('fs');
    const [a = '', b = ''] = fs.readFileSync(0,'utf8').split(/\\r?\\n/);
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
    console.log(dp[m][n]);
  `,
  'largest-rectangle-histogram': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], h = d.slice(1, 1 + n);
    h.push(0);
    const st = []; let best = 0;
    for (let i = 0; i < h.length; i++) {
      while (st.length && h[st[st.length - 1]] > h[i]) {
        const height = h[st.pop()];
        const width = st.length ? i - st[st.length - 1] - 1 : i;
        best = Math.max(best, height * width);
      }
      st.push(i);
    }
    console.log(best);
  `,
  'sliding-window-maximum': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], k = d[1], a = d.slice(2, 2 + n);
    const dq = [], out = [];
    for (let i = 0; i < n; i++) {
      while (dq.length && dq[0] <= i - k) dq.shift();
      while (dq.length && a[dq[dq.length - 1]] <= a[i]) dq.pop();
      dq.push(i);
      if (i >= k - 1) out.push(a[dq[0]]);
    }
    console.log(out.join(' '));
  `,
  'course-schedule-topological': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const V = d[0], E = d[1];
    const adj = Array.from({ length: V }, () => []), ind = new Array(V).fill(0);
    for (let i = 0; i < E; i++) {
      const u = d[2 + 2*i], v = d[3 + 2*i];
      adj[v].push(u); ind[u]++;
    }
    const q = []; let visited = 0;
    for (let i = 0; i < V; i++) if (ind[i] === 0) q.push(i);
    while (q.length) {
      const cur = q.shift(); visited++;
      for (const nxt of adj[cur]) if (--ind[nxt] === 0) q.push(nxt);
    }
    console.log(visited === V ? 'YES' : 'NO');
  `,
  'shortest-path-dijkstra': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], m = d[1];
    const adj = Array.from({ length: n + 1 }, () => []);
    for (let i = 0; i < m; i++) {
      adj[d[2 + 3*i]].push([d[3 + 3*i], d[4 + 3*i]]);
    }
    const dist = new Array(n + 1).fill(Infinity);
    dist[1] = 0;
    const pq = [[0, 1]];
    while (pq.length) {
      pq.sort((x, y) => x[0] - y[0]);
      const [du, u] = pq.shift();
      if (du > dist[u]) continue;
      for (const [v, w] of adj[u]) {
        if (du + w < dist[v]) { dist[v] = du + w; pq.push([dist[v], v]); }
      }
    }
    console.log(dist.slice(1).map(x => x === Infinity ? -1 : x).join(' '));
  `,
  'median-of-two-sorted-arrays': `
    const fs = require('fs');
    const d = fs.readFileSync(0,'utf8').trim().split(/\\s+/).map(Number);
    const n = d[0], m = d[1], a = d.slice(2, 2 + n), b = d.slice(2 + n, 2 + n + m);
    const merged = a.concat(b).sort((x, y) => x - y);
    const len = merged.length;
    const med = len % 2 === 1 ? merged[(len - 1) >> 1] : (merged[len/2 - 1] + merged[len/2]) / 2;
    console.log(Number.isInteger(med) ? String(med) : String(med));
  `,
};

function verifyAllProblems() {
  const counts = { Easy: 0, Medium: 0, Hard: 0 };
  let totalCases = 0;

  for (const p of problems) {
    counts[p.difficulty] = (counts[p.difficulty] || 0) + 1;
    const code = REFERENCE_SOLUTIONS[p.slug];
    if (!code) {
      throw new Error(`Missing reference solution for ${p.slug}`);
    }
    if ((p.sampleTestCases || []).length < 2) {
      throw new Error(`${p.slug} must have at least 2 sampleTestCases`);
    }
    if ((p.hiddenTestCases || []).length < 3) {
      throw new Error(`${p.slug} must have at least 3 hiddenTestCases`);
    }

    const allCases = [...p.sampleTestCases, ...p.hiddenTestCases];
    for (let i = 0; i < allCases.length; i += 1) {
      const tc = allCases[i];
      const out = execFileSync(process.execPath, ['-e', code], {
        input: tc.input,
        encoding: 'utf8',
      })
        .replace(/\r\n/g, '\n')
        .trimEnd();
      const expected = String(tc.expectedOutput).replace(/\r\n/g, '\n').trimEnd();
      if (out !== expected) {
        throw new Error(
          `Mismatch on ${p.slug} case #${i}: expected "${expected}", got "${out}"`
        );
      }
      totalCases += 1;
    }
  }

  return { totalProblems: problems.length, counts, totalCases };
}

if (require.main === module) {
  const summary = verifyAllProblems();
  console.log('[verify-seed] Verified all coding problems successfully:', summary);
}

module.exports = { REFERENCE_SOLUTIONS, verifyAllProblems };
