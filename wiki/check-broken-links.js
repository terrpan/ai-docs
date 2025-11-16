#!/usr/bin/env node
/**
 * Analyze broken links from Docusaurus build output
 * Helps prioritize which missing pages to create
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Checking for broken links...\n');

try {
  // Run build and capture output
  const output = execSync('pnpm build 2>&1', {
    encoding: 'utf-8',
    cwd: __dirname,
  });

  // Extract broken links section
  const brokenLinksMatch = output.match(/Exhaustive list of all broken links found:([\s\S]*?)(?:\[WARNING\]|\[SUCCESS\])/);

  if (!brokenLinksMatch) {
    console.log('✅ No broken links found!');
    process.exit(0);
  }

  const brokenLinksSection = brokenLinksMatch[1];

  // Parse broken links by source page
  const linksBySource = {};
  const lines = brokenLinksSection.split('\n');
  let currentSource = null;

  for (const line of lines) {
    const sourceMatch = line.match(/- Broken link on source page path = (.+):/);
    if (sourceMatch) {
      currentSource = sourceMatch[1];
      linksBySource[currentSource] = [];
      continue;
    }

    const linkMatch = line.match(/-> linking to (.+?) \(resolved as: (.+?)\)/);
    if (linkMatch && currentSource) {
      linksBySource[currentSource].push({
        original: linkMatch[1],
        resolved: linkMatch[2],
      });
    }
  }

  // Count missing pages
  const missingPages = new Set();
  Object.values(linksBySource).forEach(links => {
    links.forEach(link => missingPages.add(link.resolved));
  });

  console.log(`📊 Summary: ${missingPages.size} missing pages referenced from ${Object.keys(linksBySource).length} source pages\n`);

  // Group by category
  const byCategory = {};
  missingPages.forEach(page => {
    const category = page.split('/')[1] || 'root';
    if (!byCategory[category]) byCategory[category] = [];
    byCategory[category].push(page);
  });

  console.log('📁 Missing pages by category:\n');
  Object.entries(byCategory)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([category, pages]) => {
      console.log(`  ${category}/ (${pages.length} pages):`);
      pages.sort().forEach(page => {
        console.log(`    - ${page}`);
      });
      console.log();
    });

  console.log('\n📄 Detailed breakdown by source page:\n');
  Object.entries(linksBySource)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([source, links]) => {
      console.log(`  ${source}:`);
      links.forEach(link => {
        console.log(`    → ${link.resolved}`);
      });
      console.log();
    });

  console.log('\n💡 Tip: These are just warnings. The build succeeds with onBrokenLinks: "warn"');
  console.log('💡 Create the most referenced pages first to improve documentation completeness\n');

} catch (error) {
  if (error.stdout) {
    console.error(error.stdout);
  }
  console.error('❌ Error running build:', error.message);
  process.exit(1);
}
