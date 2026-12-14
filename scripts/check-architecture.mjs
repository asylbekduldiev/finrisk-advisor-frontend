import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(process.cwd(), 'src');

function collectFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function extractImports(content) {
  const regex = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  const specs = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

function resolveSpec(filePath, spec) {
  let base;
  if (spec.startsWith('@app/')) {
    base = path.join(SRC_ROOT, 'app', spec.slice(5));
  } else if (spec === '@shared') {
    base = path.join(SRC_ROOT, 'shared', 'index.ts');
  } else if (spec.startsWith('@shared/')) {
    base = path.join(SRC_ROOT, 'shared', spec.slice(8));
  } else if (spec.startsWith('@features/')) {
    base = path.join(SRC_ROOT, 'features', spec.slice(10));
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(filePath), spec);
  } else {
    return null;
  }

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function getLayer(filePath) {
  const rel = path.relative(SRC_ROOT, filePath).replace(/\\/g, '/');
  const parts = rel.split('/');
  if (parts[0] === 'shared') return { layer: 'shared', feature: null, rel };
  if (parts[0] === 'app') return { layer: 'app', feature: null, rel };
  if (parts[0] === 'features') return { layer: 'feature', feature: parts[1], rel };
  return { layer: 'root', feature: null, rel };
}

const files = collectFiles(SRC_ROOT);
const graph = new Map();
const violations = [];

for (const file of files) {
  const sourceMeta = getLayer(file);
  const content = fs.readFileSync(file, 'utf8');
  const imports = extractImports(content);
  const resolvedDeps = [];

  for (const spec of imports) {
    const target = resolveSpec(file, spec);
    if (!target) continue;
    resolvedDeps.push(target);
    const targetMeta = getLayer(target);

    if (sourceMeta.layer === 'shared' && targetMeta.layer !== 'shared') {
      violations.push(
        `[LAYER] shared file "${sourceMeta.rel}" must not import "${targetMeta.rel}"`,
      );
    }

    if (sourceMeta.layer === 'feature') {
      if (targetMeta.layer === 'app') {
        violations.push(
          `[LAYER] feature "${sourceMeta.rel}" must not import app layer "${targetMeta.rel}"`,
        );
      }
      if (
        targetMeta.layer === 'feature' &&
        targetMeta.feature !== sourceMeta.feature
      ) {
        violations.push(
          `[ISOLATION] cross-feature import forbidden: "${sourceMeta.rel}" -> "${targetMeta.rel}"`,
        );
      }
    }

    if (
      sourceMeta.layer === 'app' &&
      targetMeta.layer === 'feature' &&
      !targetMeta.rel.endsWith('/index.ts') &&
      !targetMeta.rel.endsWith('/index.tsx')
    ) {
      violations.push(
        `[ENCAPSULATION] app file "${sourceMeta.rel}" must import "${targetMeta.feature}" via its barrel index.ts, not "${targetMeta.rel}"`,
      );
    }
  }

  graph.set(file, resolvedDeps);
}

// Detect cycles via DFS
const visited = new Set();
const stack = new Set();
const cycles = [];

function dfs(node, trail) {
  visited.add(node);
  stack.add(node);
  for (const dep of graph.get(node) ?? []) {
    if (!visited.has(dep)) {
      dfs(dep, [...trail, dep]);
    } else if (stack.has(dep)) {
      const startIdx = trail.indexOf(dep);
      const cycle = trail
        .slice(startIdx)
        .concat(dep)
        .map((f) => path.relative(SRC_ROOT, f));
      cycles.push(cycle.join(' -> '));
    }
  }
  stack.delete(node);
}

for (const file of files) {
  if (!visited.has(file)) {
    dfs(file, [file]);
  }
}

console.log(`Scanned ${files.length} TypeScript modules in src/`);
if (cycles.length > 0) {
  console.error('Circular dependencies detected:');
  for (const c of cycles) console.error(`  - ${c}`);
}
if (violations.length > 0) {
  console.error('Architecture boundary violations detected:');
  for (const v of violations) console.error(`  - ${v}`);
}

if (cycles.length > 0 || violations.length > 0) {
  process.exit(1);
}

console.log(
  'Architecture check PASSED: 0 circular dependencies, 0 layer violations, 0 cross-feature imports.',
);
